import { useCallback, useEffect, useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { Btn, Notice } from "../components/ui"
import { supabase, unwrap } from "../lib/supabase"
import type { ApplicationStatus, CohortWithCourse, Resource } from "../lib/types"

/** Loads on mount and whenever `key` changes. */
export function useLoad<T>(load: () => Promise<T>, key = "") {
  const [data, setData] = useState<T>()
  const [error, setError] = useState("")
  const latest = useRef(load)
  latest.current = load
  const run = useRef(0)
  const reload = useCallback(async () => {
    const mine = ++run.current
    try {
      const result = await latest.current()
      if (mine === run.current) { setData(result); setError("") }
    } catch (e) { if (mine === run.current) setError((e as Error).message) }
  }, [])
  useEffect(() => { void reload() }, [reload, key])
  return { data, error, reload }
}

/** Runs one action at a time and keeps its outcome for display. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null)
  const run = async (action: () => Promise<string | void>) => {
    if (busy) return false
    setBusy(true)
    setMessage(null)
    try {
      const text = await action()
      if (text) setMessage({ text, bad: false })
      return true
    } catch (e) { setMessage({ text: (e as Error).message, bad: true }); return false }
    finally { setBusy(false) }
  }
  return { busy, run, setMessage, status: message && <Notice bad={message.bad}>{message.text}</Notice> }
}

export const formValues = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  return Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])) as Record<string, string>
}

export const PageTitle = ({ eyebrow, title, text, children }: { eyebrow: string; title: string; text: string; children?: ReactNode }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div>
      <p className="text-[10px] font-semibold uppercase text-royal">{eyebrow}</p>
      <h1 className="mt-2 text-[26px] font-semibold leading-tight sm:text-[34px]">{title}</h1>
      <p className="mt-2 text-sm text-muted">{text}</p>
    </div>
    {children}
  </div>
)
export const Card = ({ title, action, children, className = "" }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`card min-w-0 p-5 sm:p-6 ${className}`}>
    {(title || action) && <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">{title}</h2>{action}</div>}
    {children}
  </section>
)
export const Stat = ({ label, value, note }: { label: string; value: ReactNode; note?: string }) => (
  <div className="card p-5"><p className="text-xs text-muted">{label}</p><p className="mt-2 flex flex-wrap items-baseline gap-x-4"><span className="text-[29px] font-semibold">{value}</span>{note && <span className="text-[11px] text-muted">{note}</span>}</p></div>
)
export const Empty = ({ children }: { children: ReactNode }) => <p className="rounded-md bg-mist px-4 py-6 text-center text-sm text-muted">{children}</p>
export const State = ({ error }: { error: string }) => <Notice bad={Boolean(error)}>{error || "Loading…"}</Notice>

type BadgeTone = "blue" | "gold" | "green" | "red"
const badge: Record<BadgeTone, string> = { blue: "bg-ice text-royal", gold: "bg-warn-soft text-warn", green: "bg-good-soft text-good", red: "bg-bad-soft text-bad" }
export const Badge = ({ tone = "blue", children }: { tone?: BadgeTone; children: ReactNode }) => (
  <span className={`inline-block rounded px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${badge[tone]}`}>{children}</span>
)
export const applicationLabels: Record<ApplicationStatus, [string, BadgeTone]> = {
  new: ["New", "blue"], in_review: ["In review", "gold"], info_requested: ["Info requested", "gold"], offered: ["Offer sent", "blue"],
  accepted: ["Offer accepted", "green"], enrolled: ["Enrolled", "green"], declined: ["Declined", "red"], withdrawn: ["Offer declined", "red"],
}
export const Bar = ({ done, total, dark }: { done: number; total: number; dark?: boolean }) => (
  <div role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total} aria-label="Topics completed" className={`h-1.5 overflow-hidden rounded-full ${dark ? "bg-white/25" : "bg-line"}`}>
    <div className={`h-full rounded-full ${dark ? "bg-gold" : total > 0 && done === total ? "bg-good" : "bg-action"}`} style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
  </div>
)

export const COHORT_COLUMNS = "*, courses(*, course_topics(*))"
export function sortTopics<T extends CohortWithCourse>(cohort: T): T {
  cohort.courses.course_topics.sort((a, b) => a.position - b.position)
  return cohort
}
/** Every cohort the signed-in member may work with; row level security decides which. */
export const loadCohorts = async (teacherId?: string) => {
  let query = supabase.from("cohorts").select(COHORT_COLUMNS).order("starts_on", { ascending: false })
  if (teacherId) query = query.eq("teacher_id", teacherId)
  return (unwrap(await query) as CohortWithCourse[]).map(sortTopics)
}
export const cohortLabel = (c: CohortWithCourse) => `${c.courses.title} · ${c.name}`

/** Notes live in a private bucket: each download uses a link that expires after a minute. */
export async function openResource(r: Resource) {
  if (r.url) { window.open(r.url, "_blank", "noopener,noreferrer"); return }
  const name = `${r.title.replace(/[^\w\- ]+/g, "").trim() || "lesson-notes"}.${r.file_path!.split(".").pop()}`
  const { signedUrl } = unwrap(await supabase.storage.from("course-resources").createSignedUrl(r.file_path!, 60, { download: name }))!
  window.location.assign(signedUrl)
}

/** Copy box for one-time secrets and private links. */
export function CopyBox({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="rounded-md bg-mist p-4">
      <p className="text-xs font-semibold">{label}</p>
      <p className="my-3 font-mono text-sm break-all select-all">{value}</p>
      <Btn tone="light" onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true), () => setCopied(false))}>{copied ? "Copied ✓" : "Copy"}</Btn>
    </div>
  )
}
