import { useState } from "react"
import type { FormEvent } from "react"
import { CheckCircle2 } from "lucide-react"
import { Link, useParams } from "react-router-dom"
import { Btn, Eyebrow, Input, Notice, Select, TextArea } from "../components/ui"
import { PHONE } from "../components/WebsiteForm"
import { intakeState, nextCohort, useCatalogue } from "../lib/catalogue"
import { countries } from "../lib/countries"
import { fmtDay, fmtUtcTime, fmtWeekday } from "../lib/format"
import { supabase, unwrap } from "../lib/supabase"

const zones = Intl.supportedValuesOf("timeZone")
const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone

export default function Apply() {
  const { slug } = useParams()
  const catalogue = useCatalogue()
  const course = catalogue?.find((c) => c.slug === slug)
  const cohort = nextCohort(course)
  const [length, setLength] = useState(0)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")
  const [receipt, setReceipt] = useState<{ application_no: string; token: string }>()
  const [copied, setCopied] = useState(false)
  const [emailed, setEmailed] = useState(false)

  if (!catalogue) return <div className="wrap py-24"><Notice>Loading the application form…</Notice></div>
  if (!course || !cohort || intakeState(cohort) !== "open") return (
    <div className="wrap py-24 text-center">
      <h1 className="font-display text-4xl">This course is not open for applications.</h1>
      <p className="my-5 text-muted">See the course page for its dates, or register your interest.</p>
      <Btn to={slug ? `/institute/${slug}` : "/institute"}>Go to the course</Btn>
    </div>
  )

  if (receipt) {
    const link = `${location.origin}/application#${receipt.token}`
    return (
      <section className="bg-mist">
        <div className="wrap max-w-3xl! py-16">
          <div role="status" className="card border-t-4 border-gold p-8 sm:p-12">
            <CheckCircle2 className="h-10 w-10 text-good" aria-hidden="true" />
            <h1 className="mt-5 font-display text-4xl">Your application is in.</h1>
            <p className="mt-4 text-muted">Application <strong className="text-navy">{receipt.application_no}</strong> · {course.title}, {cohort.name}</p>
            <div className="mt-7 rounded-lg bg-warn-soft p-5">
              <h2 className="font-semibold text-warn">Save your private link now</h2>
              <p className="mt-2 text-sm text-warn">This is how you follow your application and accept your offer. Anyone with the link can respond for you, and we cannot show it again. It expires in 90 days, or when admissions send you a newer link.{emailed && " We have emailed you a copy too."}</p>
              <p className="mt-4 rounded bg-white p-3 text-xs break-all">{link}</p>
            </div>
            <div className="mt-6 flex flex-wrap gap-4">
              <Btn tone="action" onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true), () => setError("Copy the link above by hand."))}>{copied ? "Copied ✓" : "Copy private link"}</Btn>
              <Btn tone="soft" to={`/application#${receipt.token}`}>Open my application →</Btn>
            </div>
            {error && <div className="mt-4"><Notice bad>{error}</Notice></div>}
          </div>
        </div>
      </section>
    )
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { website, ...p } = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    if (website) return
    setSending(true)
    setError("")
    try {
      const res = unwrap(await supabase.rpc("submit_application", { p: { ...p, cohort_id: cohort.id, consent: true } }))
      const receipt = res as { application_no: string; token: string }
      setReceipt(receipt)
      // A bonus copy of the link: the application is already safe if this fails.
      void supabase.functions.invoke("apply", { body: { token: receipt.token } }).then(({ data }) => setEmailed(data?.emailed === true))
      window.scrollTo(0, 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your application was not sent. Please try again.")
    } finally { setSending(false) }
  }

  return (
    <section className="bg-mist">
      <div className="wrap py-9">
        <Link to={`/institute/${course.slug}`} className="text-[13px] font-medium text-royal hover:underline">← Back to {course.title}</Link>
        <div className="mt-5 mb-8 flex flex-wrap items-center justify-between gap-6">
          <div>
            <h1 className="font-display text-[34px] sm:text-[44px]">Your calling. Your next step.</h1>
            <p className="mt-2 text-muted">Apply to {course.title} · {cohort.name}</p>
          </div>
          <div className="card px-5 py-4"><Eyebrow>Public application · No account needed</Eyebrow><p className="mt-2 text-xs text-muted">You’ll follow progress through a private link.</p></div>
        </div>
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_370px]">
          <form onSubmit={onSubmit}>
            <div className="card divide-y divide-line px-6 sm:px-7">
              <fieldset className="grid gap-6 py-7 sm:grid-cols-2">
                <legend className="float-left text-xl font-semibold sm:col-span-2">01&ensp;Personal details<span className="mt-2 block text-xs font-normal text-muted">Fields marked * are required.</span></legend>
                <Input label="First name" name="first_name" autoComplete="given-name" placeholder="Enter your first name" maxLength={80} required />
                <Input label="Last name" name="last_name" autoComplete="family-name" placeholder="Enter your last name" maxLength={80} required />
                <Input label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={254} required />
                <Input label="Phone number" name="phone" placeholder="Include your country code" required {...PHONE} />
                <Select label="Country of residence" name="country" options={countries.map(([n]) => n)} placeholder="Select your country" autoComplete="country-name" required />
                <Select label="Time zone" name="time_zone" options={zones.includes(localZone) ? zones : [localZone, ...zones]} defaultValue={localZone} required />
              </fieldset>
              <fieldset className="grid gap-6 py-7 sm:grid-cols-2">
                <legend className="float-left text-xl font-semibold sm:col-span-2">02&ensp;Ministry &amp; motivation</legend>
                <Input label="Church / ministry (optional)" name="church" placeholder="Your church or ministry" maxLength={160} />
                <Select label="Current ministry role (optional)" name="ministry_role" placeholder="Select a role" options={["Member", "Volunteer", "Worker / department leader", "Teacher", "Evangelist", "Pastor", "Prophet", "Apostle", "Other"]} />
                <TextArea label="Why would you like to join this course?" name="motivation" placeholder="Tell us about your expectations and what you hope to learn…" maxLength={1000} required
                  hint={`${length} / 1,000`} onChange={(e) => setLength(e.target.value.length)} className="sm:col-span-2" />
              </fieldset>
              <fieldset className="py-7">
                <legend className="float-left mb-4 w-full text-xl font-semibold">03&ensp;Review &amp; consent</legend>
                <label className="clear-both flex items-start gap-3 text-sm text-muted">
                  <input type="checkbox" required className="mt-1 h-4 w-4 shrink-0" />
                  <span>I confirm my details are accurate. I agree that DOM may use them, including the faith information I share, to consider my application and send me updates about it. I have read the <Link to="/privacy" target="_blank" className="text-royal underline underline-offset-2">privacy notice</Link> and accept the <Link to="/terms" target="_blank" className="text-royal underline underline-offset-2">terms</Link>. If I am under 18, my parent or guardian agrees. *</span>
                </label>
              </fieldset>
            </div>
            <div className="absolute -left-[9999px]" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            {error && <div className="mt-5"><Notice bad>{error}</Notice></div>}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-muted">No portal account needed.</p>
              <Btn type="submit" tone="action" disabled={sending} className="w-full sm:w-auto sm:min-w-56">{sending ? "Submitting…" : "Submit application →"}</Btn>
            </div>
          </form>
          <aside className="card border-t-4 border-gold px-6 py-8">
            <Eyebrow>Your chosen course</Eyebrow>
            <p className="mt-4 font-display text-[32px] leading-snug">{course.title}</p>
            <p className="mt-3 text-sm text-muted">{cohort.name} · {cohort.delivery_format}</p>
            <hr className="my-6 border-line" />
            <p className="text-xs text-muted">Course begins</p>
            <p className="mt-2 font-semibold">{fmtWeekday(cohort.starts_on)}</p>
            <p className="mt-6 text-[11px] font-semibold uppercase text-royal">{cohort.dates_confirmed ? "" : "Proposed "}application period</p>
            <p className="mt-2 text-sm leading-relaxed">Opens {fmtDay(cohort.applications_open_at!)}<br />Closes {fmtDay(cohort.applications_close_at!)}, {fmtUtcTime(cohort.applications_close_at!)}</p>
            {!cohort.dates_confirmed && <p className="mt-3 text-xs text-muted">Dates subject to institute confirmation.</p>}
            <hr className="my-6 border-line" />
            <h2 className="mb-5 text-lg font-semibold">What happens next?</h2>
            <ol className="space-y-6">
              {[["Submit your application", "Save the private link you are given."], ["Admissions review", "Your link shows every update."], ["Receive & accept your offer", "Respond through the same link."]].map(([t, d], i) => (
                <li key={t} className="flex gap-4"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mist text-xs font-semibold text-royal">{i + 1}</span><span><span className="block text-sm font-semibold">{t}</span><span className="mt-1.5 block text-xs text-muted">{d}</span></span></li>
              ))}
            </ol>
            <p className="mt-7 text-xs font-semibold leading-relaxed text-royal">After acceptance, admissions issues your student login and temporary password.</p>
          </aside>
        </div>
      </div>
    </section>
  )
}
