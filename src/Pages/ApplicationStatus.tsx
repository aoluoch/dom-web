import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import { Check } from "lucide-react"
import { Link, useLocation } from "react-router-dom"
import { Btn, Eyebrow, Notice, TextArea } from "../components/ui"
import { fmtDate, fmtDay } from "../lib/format"
import { supabase, unwrap } from "../lib/supabase"
import type { ApplicationStatus as Status } from "../lib/types"
import { HelpLines } from "./School"

interface View {
  application_no: string; first_name: string; status: Status; submitted_at: string; reviewed_at: string | null
  offered_at: string | null; responded_at: string | null; info_request: string | null; info_response: string | null
  course_title: string; cohort_name: string; starts_on: string; delivery_format: string
}

const copy: Record<Status, [heading: string, body: (v: View) => string]> = {
  new: ["Your application is with us.", () => "Admissions will review it soon. Come back to this link for updates."],
  in_review: ["Your application is being reviewed.", () => "There is nothing you need to do right now. Come back to this link for updates."],
  info_requested: ["We need a little more from you.", () => "Please answer the question below so admissions can continue."],
  offered: ["Your next chapter is ready.", (v) => `You’ve been offered a place in ${v.course_title}, ${v.cohort_name}. Accept your offer below so admissions can arrange your student access.`],
  accepted: ["Your place is confirmed.", () => "Admissions has been notified and will issue your student login and temporary password."],
  enrolled: ["Welcome to DOM Institute.", () => "Your student access has been issued. Sign in to the portal with the details admissions gave you."],
  declined: ["Thank you for applying.", (v) => `We are not able to offer you a place in ${v.course_title}, ${v.cohort_name}. Please contact our registration team if you have questions.`],
  withdrawn: ["You have declined this offer.", () => "Thank you for letting us know. You are welcome to apply for a future intake."],
}

export default function ApplicationStatus() {
  // The secret stays in the part of the address that browsers never send to a server.
  const token = useLocation().hash.slice(1)
  const [view, setView] = useState<View | null>()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    setError("")
    setView(undefined)
    if (!token) { setView(null); return }
    supabase.rpc("get_application", { token }).then((res) => {
      if (!live) return
      try { setView(unwrap(res) as View | null) } catch (e) { setError((e as Error).message) }
    })
    return () => { live = false }
  }, [token])

  const respond = async (action: "accept" | "decline" | "reply", message?: string) => {
    setBusy(true)
    setError("")
    try { setView(unwrap(await supabase.rpc("respond_to_application", { token, action, message: message ?? null })) as View) }
    catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  const onAccept = (e: FormEvent) => { e.preventDefault(); void respond("accept") }
  const onReply = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); void respond("reply", String(new FormData(e.currentTarget).get("reply"))) }

  if (!view) return (
    <section className="bg-mist"><div className="wrap py-24 text-center">
      {error ? <Notice bad>{error}</Notice> : view === undefined ? <Notice>Opening your application…</Notice> : (
        <><h1 className="font-display text-4xl">This private link isn’t valid.</h1><p className="mx-auto my-5 max-w-lg text-muted">Check that you copied the whole link. If it has expired, contact our registration team for a fresh one.</p><Btn to="/contact">Contact us</Btn></>
      )}
    </div></section>
  )

  const [heading, body] = copy[view.status]
  const steps: [string, string | null, string][] = [
    ["Application submitted", view.submitted_at, ""], ["Admissions review", view.reviewed_at, "Not started yet"],
    ["Offer received", view.offered_at, "Pending"], ["Accept your offer", ["accepted", "enrolled"].includes(view.status) ? view.responded_at : null, "Then admissions issues your credentials"],
  ]
  return (
    <section className="bg-mist">
      <div className="wrap py-10">
        <Eyebrow>Your application / {view.application_no}</Eyebrow>
        <h1 className="mt-2 text-[28px] font-semibold sm:text-[34px]">{heading}</h1>
        <p className="mt-2 text-sm text-muted">Accessed through your private link. No portal account is needed to respond.</p>
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_425px]">
          <div className="space-y-6">
            <div className="card border-t-4 border-gold p-6 sm:p-8">
              <Eyebrow>{view.first_name} · {view.course_title}</Eyebrow>
              {view.status === "offered" && <p className="mt-6 font-display text-[34px] leading-snug sm:text-[38px]">A place to grow.<br />A calling to pursue.</p>}
              <p className="mt-5 leading-relaxed text-muted">{body(view)}</p>
              <dl className="my-7 grid gap-6 border-t border-line pt-6 sm:grid-cols-3">
                {[["Course starts", fmtDay(view.starts_on)], ["Format", view.delivery_format], ["Application ID", view.application_no]].map(([k, v]) => (
                  <div key={k}><dt className="text-[10px] font-semibold uppercase text-muted">{k}</dt><dd className="mt-2 text-sm font-semibold">{v}</dd></div>
                ))}
              </dl>
              {view.status === "offered" && (
                <form onSubmit={onAccept}>
                  <label className="flex items-start gap-3 text-sm text-muted"><input type="checkbox" required className="mt-1 h-4 w-4" /><span>I accept this offer of a place on the course and agree to the <Link to="/terms" target="_blank" className="text-royal underline underline-offset-2">terms</Link>.</span></label>
                  <div className="mt-7 flex flex-wrap gap-4">
                    <Btn type="submit" tone="action" disabled={busy}>Accept offer &amp; notify admissions →</Btn>
                    <Btn tone="soft" onClick={() => window.print()}>Print or save offer ↓</Btn>
                  </div>
                  <button type="button" disabled={busy} className="mt-6 text-xs text-muted underline underline-offset-2"
                    onClick={() => confirm("Decline this offer? This cannot be undone.") && respond("decline")}>Unable to join? Decline this offer</button>
                </form>
              )}
              {view.status === "info_requested" && (
                <form onSubmit={onReply} className="space-y-5">
                  <p className="rounded-md bg-ice p-4 text-sm whitespace-pre-line">{view.info_request}</p>
                  <TextArea label="Your reply" name="reply" maxLength={2000} required />
                  <Btn type="submit" tone="action" disabled={busy}>Send reply →</Btn>
                </form>
              )}
              {view.status === "enrolled" && <Btn to="/portal" tone="action">Go to the student portal →</Btn>}
              {error && <div className="mt-5"><Notice bad>{error}</Notice></div>}
            </div>
            <div className="rounded-lg bg-ice p-6">
              <h2 className="text-lg font-semibold text-royal">Your login is issued by admissions — not created here.</h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">After your offer is accepted, an administrator issues your student username and temporary password. You’ll choose a new password at first sign-in.</p>
            </div>
          </div>
          <div className="space-y-6">
            <div className="card p-6">
              <h2 className="mb-6 text-xl font-semibold">Your application journey</h2>
              <ol className="space-y-7">
                {steps.map(([label, at, waiting], i) => (
                  <li key={label} className="flex gap-4">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${at ? "bg-good-soft text-good" : "bg-ice text-royal"}`}>{at ? <Check size={14} aria-label="Done" /> : i + 1}</span>
                    <span><span className="block text-sm font-semibold">{label}</span><span className="mt-1.5 block text-xs text-muted">{at ? fmtDate(at) : waiting}</span></span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-lg bg-navy p-6 text-white">
              <h2 className="text-2xl font-semibold">Here to help you.</h2>
              <p className="mt-4 mb-7 text-sm leading-relaxed text-sky-soft">This private link is for your application only. For a fresh link or questions, contact our registration team.</p>
              <HelpLines dark />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
