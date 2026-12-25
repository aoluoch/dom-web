// Privileged account and email actions for administrators.
// The caller's own token is checked by the database (am_i_admin: active admin
// account + two-step verification in this session) before anything happens.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { sendEmail } from "../_shared/email.ts";
import type { Email } from "../_shared/email.ts";

const url = Deno.env.get("SUPABASE_URL")!;
const service = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

class UserError extends Error {}
const must = <T>({ data, error }: { data: T; error: { message: string } | null }): NonNullable<T> => {
  if (error) throw new Error(error.message);
  if (data === null || data === undefined) throw new UserError("Record not found.");
  return data as NonNullable<T>;
};

const TEMP_PASSWORD_HOURS = 24;
const expiry = () => new Date(Date.now() + TEMP_PASSWORD_HOURS * 3600_000).toISOString();

/** 20 characters from an unambiguous alphabet, always including each character class. */
function temporaryPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789-_";
  const limit = 256 - (256 % alphabet.length);
  for (;;) {
    let out = "";
    while (out.length < 20) {
      for (const b of crypto.getRandomValues(new Uint8Array(32))) {
        if (b < limit && out.length < 20) out += alphabet[b % alphabet.length];
      }
    }
    if (/[A-Z]/.test(out) && /[a-z]/.test(out) && /[0-9]/.test(out) && /[-_]/.test(out)) return out;
  }
}

async function createAccount(email: string, fullName: string, role: string) {
  const password = temporaryPassword();
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw new UserError(`Could not create the account: ${error.message}`);
  const id = data.user.id;
  const { error: profileError } = await service.from("profiles").insert({
    id, email, full_name: fullName, role, must_change_password: true, temp_password_expires_at: expiry(),
  });
  if (profileError) {
    await service.auth.admin.deleteUser(id);
    throw new Error(profileError.message);
  }
  return { id, password };
}

async function deliver(mail: Email) {
  try { return await sendEmail(mail); } catch (e) {
    console.error(e);
    throw new UserError("The email provider refused the message. Check the Resend settings.");
  }
}

/** For emails that follow a change already made: a failed email must not look like a failed change. */
async function tryDeliver(mail: Email) {
  try { return await sendEmail(mail); } catch (e) {
    console.error(e);
    return false;
  }
}

const signInDetails = (email: string, password: string): Pick<Email, "details" | "button" | "note"> => ({
  details: [["Email address", email], ["Temporary password", password]],
  button: { label: "Sign in to the portal", path: "/portal" },
  note: `This password expires in ${TEMP_PASSWORD_HOURS} hours, and you will choose your own when you first sign in. If it expires, ask admissions for a new one. Keep this email private.`,
});

const str = (v: unknown, max: number, label: string) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s || s.length > max) throw new UserError(`${label} is missing or too long.`);
  return s;
};

type Body = Record<string, unknown>;

const actions: Record<string, (body: Body, adminId: string) => Promise<Body>> = {
  async create_staff(b) {
    const role = b.role === "admin" || b.role === "teacher" ? b.role : null;
    if (!role) throw new UserError("Choose teacher or administrator.");
    const email = str(b.email, 254, "Email").toLowerCase();
    const account = await createAccount(email, str(b.full_name, 160, "Full name"), role);
    return { entity_id: account.id, password: account.password };
  },

  async issue_student(b) {
    const app = must(await service.from("applications").select("*, cohorts(name, courses(title))")
      .eq("id", str(b.application_id, 40, "Application")).maybeSingle()) as any;
    if (app.status !== "accepted") throw new UserError("Only accepted offers can receive portal access.");
    const existing = (await service.from("profiles").select("id, role, status").eq("email", app.email).maybeSingle()).data;
    if (existing && existing.role !== "student") throw new UserError("This email already belongs to a staff account.");
    const account = existing
      ? { id: existing.id, password: null }
      : await createAccount(app.email, `${app.first_name} ${app.last_name}`, "student");
    const { error } = await service.from("enrollments")
      .insert({ cohort_id: app.cohort_id, student_id: account.id, application_id: app.id });
    if (error) {
      if (!existing) await service.auth.admin.deleteUser(account.id);
      throw new Error(error.message);
    }
    const { error: statusError } = await service.from("applications").update({ status: "enrolled" }).eq("id", app.id);
    if (statusError) throw new Error(statusError.message);

    const course = app.cohorts.courses.title, cohort = app.cohorts.name;
    const mail = { to: app.email, eyebrow: `${course} · ${cohort}` };
    const emailed = await tryDeliver(account.password
      ? {
        ...mail, subject: `Your student portal sign-in details · ${course}`, heading: "Welcome to DOM Institute.",
        paragraphs: [`Dear ${app.first_name},`, `Your place in ${course}, ${cohort} is confirmed and your student portal account is ready. Use the details below to sign in.`],
        ...signInDetails(app.email, account.password),
      }
      : {
        ...mail, subject: `You have been added to ${course}`, heading: "Your new course is ready.",
        paragraphs: [`Dear ${app.first_name},`, `Your place in ${course}, ${cohort} is confirmed and the course is now in your student portal. Sign in with your usual email and password.`],
        button: { label: "Open the portal", path: "/portal" },
        note: "Forgotten your password? Choose \"Forgot password?\" on the sign-in page.",
      });
    // Once emailed, the password has no reason to reach the administrator's screen.
    return { entity_id: account.id, emailed, existing: !!existing, password: emailed ? null : account.password };
  },

  async reset_password(b, adminId) {
    const id = notSelf(b.user_id, adminId);
    const person = must(await service.from("profiles").select("email, full_name, role").eq("id", id).maybeSingle());
    const password = temporaryPassword();
    const { error } = await service.auth.admin.updateUserById(id, { password });
    if (error) throw new UserError(error.message);
    // Lock data access again until the person picks their own password.
    const { error: lockError } = await service.from("profiles")
      .update({ must_change_password: true, temp_password_expires_at: expiry() }).eq("id", id);
    if (lockError) throw new Error(lockError.message);
    // Staff passwords are still passed on by hand.
    const emailed = person.role === "student" && await tryDeliver({
      to: person.email, subject: "Your new temporary password · DOM Institute", eyebrow: "Your student portal", heading: "A new temporary password.",
      paragraphs: [`Dear ${person.full_name},`, "Admissions have issued a new temporary password for your student portal account. Your previous password no longer works."],
      ...signInDetails(person.email, password),
    });
    return { entity_id: id, emailed, password: emailed ? null : password };
  },

  async reset_two_step(b, adminId) {
    const id = notSelf(b.user_id, adminId);
    const { data, error } = await service.auth.admin.mfa.listFactors({ userId: id });
    if (error) throw new UserError(error.message);
    for (const f of data.factors) {
      const { error: e } = await service.auth.admin.mfa.deleteFactor({ id: f.id, userId: id });
      if (e) throw new UserError(e.message);
    }
    return { entity_id: id };
  },

  async set_status(b, adminId) {
    const id = notSelf(b.user_id, adminId);
    const status = b.status === "suspended" ? "suspended" : "active";
    // The profile status is what row level security checks, so access stops immediately.
    const { error } = await service.from("profiles").update({ status }).eq("id", id);
    if (error) throw new Error(error.message);
    const { error: banError } = await service.auth.admin
      .updateUserById(id, { ban_duration: status === "suspended" ? "876000h" : "none" });
    if (banError) throw new UserError(banError.message);
    return { entity_id: id };
  },

  async email_application(b) {
    const token = str(b.token, 64, "Link");
    if (!/^[0-9a-f]{64}$/.test(token)) throw new UserError("That link is not valid.");
    const app = must(await service.from("applications")
      .select("id, email, first_name, status, cohorts(name, courses(title))")
      .eq("id", str(b.application_id, 40, "Application")).maybeSingle()) as any;
    const course = app.cohorts.courses.title, cohort = app.cohorts.name;
    const text: Record<string, [subject: string, heading: string, line: string]> = {
      offered: [`Your offer · ${course}`, "A place to grow. A calling to pursue.", `We're pleased to offer you a place in ${course}, ${cohort}. View your offer and respond using your private application link.`],
      info_requested: [`More information needed · ${course}`, "We need a little more from you.", `Admissions need a little more information about your application to ${course}, ${cohort}. Please reply using your private application link.`],
      declined: [`Your application · ${course}`, "There is an update on your application.", `Admissions have reviewed your application to ${course}, ${cohort}. You can read the update using your private application link.`],
    };
    const [subject, heading, line] = text[app.status] ?? [];
    if (!subject) throw new UserError("There is nothing to email for this application.");
    const emailed = await deliver({
      to: app.email, subject, heading: heading!, eyebrow: "Your application", paragraphs: [`Dear ${app.first_name},`, line!],
      button: { label: "Open my application", path: `/application#${token}` },
      note: "This link expires in 14 days and replaces any earlier link. Keep this email private: anyone with the link can respond for you.",
    });
    return { entity_id: app.id, emailed };
  },

  async email_graduation(b) {
    const e = must(await service.from("enrollments")
      .select("id, graduated_at, graduation_email_sent_at, profiles!enrollments_student_id_fkey(email, full_name), cohorts(name, courses(title))")
      .eq("id", str(b.enrollment_id, 40, "Enrolment")).maybeSingle()) as any;
    if (!e.graduated_at) throw new UserError("Approve the graduation first.");
    if (e.graduation_email_sent_at) throw new UserError("The graduation email was already sent.");
    const course = e.cohorts.courses.title;
    const emailed = await deliver({
      to: e.profiles.email, subject: `Your graduation · ${course}`, eyebrow: `${course} · ${e.cohorts.name}`, heading: "Congratulations, graduate.",
      paragraphs: [
        `Dear ${e.profiles.full_name},`,
        `Congratulations on your graduation from ${course}, ${e.cohorts.name}.`,
        "You have completed every course topic. May you continue to grow and serve with purpose.",
      ],
    });
    if (emailed) {
      await service.from("enrollments").update({ graduation_email_sent_at: new Date().toISOString() }).eq("id", e.id);
    }
    return { entity_id: e.id, emailed };
  },
};

function notSelf(id: unknown, adminId: string) {
  const target = str(id, 40, "Account");
  if (target === adminId) throw new UserError("You cannot change your own account here.");
  return target;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);
  const authorization = req.headers.get("Authorization") ?? "";
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: user } = await caller.auth.getUser(authorization.replace(/^Bearer /i, ""));
  if (!user?.user) return reply({ error: "Please sign in." }, 401);
  const { data: isAdmin } = await caller.rpc("am_i_admin");
  if (isAdmin !== true) return reply({ error: "Administrator access is required." }, 403);

  try {
    const body = await req.json() as Body;
    const name = String(body.action);
    if (!Object.hasOwn(actions, name)) return reply({ error: "Unknown action." }, 400);
    const { entity_id, ...result } = await actions[name](body, user.user.id);
    await service.from("audit_log").insert({ actor_id: user.user.id, action: name, entity: "admin", entity_id });
    return reply(result);
  } catch (e) {
    if (e instanceof UserError) return reply({ error: e.message }, 400);
    console.error(e);
    return reply({ error: "Something went wrong. Nothing was shared." }, 500);
  }
});
