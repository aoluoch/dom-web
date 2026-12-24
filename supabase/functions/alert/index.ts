// Tells administrators that a website message or course application has arrived.
// Called by a database trigger. It needs no secret: a record can be claimed only
// once, and the email only ever goes to active administrators.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { sendEmail } from "../_shared/email.ts";

const service = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const reply = (sent: number, status = 200) =>
  new Response(JSON.stringify({ sent }), { status, headers: { "Content-Type": "application/json" } });

const LABELS: Record<string, string> = {
  contact: "contact message", membership: "membership registration", institute_interest: "school registration",
  student_support: "portal support message", application: "course application",
};

Deno.serve(async (req) => {
  if (req.method !== "POST") return reply(0, 405);
  const { source, id } = await req.json().catch(() => ({}));
  if (!["form_submissions", "applications"].includes(source) || !/^[0-9a-f-]{36}$/.test(String(id))) return reply(0, 400);

  const { data: item, error } = await service.rpc("claim_alert", { source, record: id });
  if (error) { console.error(error); return reply(0, 500); }
  if (!item) return reply(0);

  const label = LABELS[item.kind] ?? "message";
  // Names the sender and topic only: prayer requests and personal details stay in the portal.
  const results = await Promise.allSettled((item.admins as string[]).map((to) => sendEmail({
    to, subject: `New ${label} from ${item.name}`, eyebrow: "Website alert", heading: `New ${label}.`,
    paragraphs: [`${item.name} has sent a ${label}: ${item.subject}.`, "Sign in to the portal to read it in full and reply."],
    button: { label: "Open the portal", path: source === "applications" ? "/portal/admissions" : "/portal/messages" },
    note: "You receive this because you are a DOM administrator.",
  })));
  for (const r of results) if (r.status === "rejected") console.error(r.reason);
  const sent = results.filter((r) => r.status === "fulfilled" && r.value).length;
  if (!sent) await service.from(source).update({ alerted_at: null }).eq("id", id);
  return reply(sent);
});
