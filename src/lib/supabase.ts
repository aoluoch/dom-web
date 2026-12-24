import { createClient } from "@supabase/supabase-js"

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
export const isConfigured = Boolean(url && key)
if (!isConfigured) console.error("VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are not set: forms and the portal are unavailable.")

// Read before the client consumes the address: the portal loads later than this module.
const landing = new URLSearchParams(window.location.hash.slice(1))
export const arrivedFromResetLink = landing.get("type") === "recovery" && landing.has("access_token")
/** Our own reset email carries a token that is only used when the person presses a button, so mail scanners cannot spend it. */
export const resetToken = landing.get("type") === "recovery" ? landing.get("token_hash") : null
export const resetLinkFailed = landing.has("error_code")

const REMEMBER = "dom-remember"
/** Without "Keep me signed in", the session lives only until the tab closes. */
export const setRemember = (remember: boolean) =>
  remember ? localStorage.setItem(REMEMBER, "1") : localStorage.removeItem(REMEMBER)

const storage = {
  getItem: (k: string) => sessionStorage.getItem(k) ?? localStorage.getItem(k),
  setItem: (k: string, v: string) => {
    const [keep, drop] = localStorage.getItem(REMEMBER) ? [localStorage, sessionStorage] : [sessionStorage, localStorage]
    keep.setItem(k, v)
    drop.removeItem(k)
  },
  removeItem: (k: string) => { sessionStorage.removeItem(k); localStorage.removeItem(k) },
}

// The public website must keep working if the portal's settings are missing.
export const supabase = createClient(url || "https://unconfigured.invalid", key || "unconfigured", { auth: { storage } })

/** Returns data or throws an Error with a readable message. */
export function unwrap<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(friendly(res.error.message))
  return res.data
}

const friendly = (m: string) =>
  /fetch|network|load failed/i.test(m) ? "We could not reach the server. Check your connection and try again."
  : /row-level security|permission denied/i.test(m) ? "You do not have permission to do that."
  : m

/** Runs a privileged action on the server, which re-checks that the caller is an administrator. */
export async function adminAction<T = Record<string, unknown>>(action: string, payload: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke("admin", { body: { action, ...payload } })
  if (error) {
    const body = await (error as { context?: Response }).context?.json?.().catch(() => null)
    throw new Error(body?.error ?? friendly(error.message))
  }
  return data as T
}

export type FormType = "contact" | "membership" | "institute_interest" | "student_support"
export interface FormSubmission {
  form_type: FormType
  full_name: string
  email: string
  phone?: string
  subject: string
  message?: string
  data?: Record<string, string>
}

/** Every website form lands in the administrator inbox. */
export async function submitForm(form: FormSubmission) {
  if (!isConfigured) throw new Error("This form is temporarily unavailable. Please email or call us instead.")
  unwrap(await supabase.from("form_submissions").insert(form))
}
