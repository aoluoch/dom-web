import { useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { CheckCircle2 } from "lucide-react"
import { Link } from "react-router-dom"
import { LEGAL_DATE } from "../lib/legal"
import { submitForm } from "../lib/supabase"
import type { FormSubmission } from "../lib/supabase"
import { Btn, Notice } from "./ui"

export type Values = Record<string, string>
export const PHONE = { type: "tel", autoComplete: "tel", maxLength: 40, pattern: "[0-9+\\(\\)\\s\\-]{6,40}", title: "Enter a phone number with its country code" } as const

/** Sends any website form to the administrator inbox and reports honestly whether it arrived. */
export default function WebsiteForm({ build, submitLabel, done, children, className = "" }: {
  build: (v: Values) => FormSubmission; submitLabel: string; done: string; children: ReactNode; className?: string
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle")
  const [error, setError] = useState("")

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { website, ...values } = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()])) as Values
    setError("")
    setState("sending")
    try {
      // Hidden from people; only automated senders fill it in.
      if (!website) {
        delete values.consent
        const form = build(values)
        await submitForm({ ...form, data: { ...form.data, "Privacy consent": `Agreed to the notice and terms dated ${LEGAL_DATE}` } })
      }
      setState("sent")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your message was not sent. Please try again.")
      setState("idle")
    }
  }

  if (state === "sent") {
    return (
      <div role="status" className={`rounded-lg bg-good-soft p-8 text-center ${className}`}>
        <CheckCircle2 className="mx-auto mb-4 h-10 w-10 text-good" aria-hidden="true" />
        <p className="text-lg font-semibold text-good">Received. Thank you.</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-good">{done}</p>
        <Btn tone="light" className="mt-6" onClick={() => setState("idle")}>Send another</Btn>
      </div>
    )
  }
  return (
    <form onSubmit={onSubmit} className={`grid gap-6 sm:grid-cols-2 ${className}`}>
      {children}
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <label className="flex items-start gap-3 text-sm leading-relaxed text-muted sm:col-span-2">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 shrink-0" />
        <span>I agree that DOM may use these details, including any faith, health or prayer information I share, to respond to me. I have read the <Link to="/privacy" target="_blank" className="text-royal underline underline-offset-2">privacy notice</Link> and accept the <Link to="/terms" target="_blank" className="text-royal underline underline-offset-2">terms</Link>. If I am under 18, my parent or guardian agrees. *</span>
      </label>
      {error && <div className="sm:col-span-2"><Notice bad>{error}</Notice></div>}
      <div className="sm:col-span-2">
        <Btn type="submit" tone="action" disabled={state === "sending"} className="w-full sm:w-auto sm:min-w-60">
          {state === "sending" ? "Sending…" : `${submitLabel} →`}
        </Btn>
      </div>
    </form>
  )
}
