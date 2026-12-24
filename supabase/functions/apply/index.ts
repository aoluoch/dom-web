// Emails an applicant their private link, once, straight after they apply.
// The caller must hold that link's secret, and the address comes from the
// stored application, so this cannot be used to email anyone else.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { sendEmail } from "../_shared/email.ts";

const service = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (emailed: boolean, status = 200) => new Response(JSON.stringify({ emailed }), { status, headers });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return reply(false, 405);
  const { token } = await req.json().catch(() => ({}));
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return reply(false, 400);

  const { data: app, error } = await service.rpc("claim_application_confirmation", { token });
  if (error) { console.error(error); return reply(false, 500); }
  if (!app) return reply(false);
  const release = () => service.from("applications").update({ confirmation_sent_at: null }).eq("id", app.id);
  try {
    const emailed = await sendEmail({
      to: app.email, subject: `We received your application · ${app.course}`, eyebrow: `Application ${app.application_no}`, heading: "Your application is in.",
      paragraphs: [`Dear ${app.first_name},`, `Thank you for applying to ${app.course}, ${app.cohort}. Admissions will review your application.`, "Use your private link to follow its progress and to respond when an offer is made."],
      button: { label: "Open my application", path: `/application#${token}` },
      note: "This link expires in 90 days, or sooner if admissions send you a newer one. Keep this email private: anyone with the link can respond for you. If you did not apply, you can ignore this email.",
    });
    if (!emailed) await release();
    return reply(emailed);
  } catch (e) {
    console.error(e);
    await release();
    return reply(false);
  }
});
