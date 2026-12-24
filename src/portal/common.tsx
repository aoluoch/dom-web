import { useState } from "react"
import type { FormEvent } from "react"
import { Btn, Input, Select, TextArea } from "../components/ui"
import { fmtDateTime, toLocalInput } from "../lib/format"
import { submitForm, supabase, unwrap } from "../lib/supabase"
import type { Announcement, ClassSession, CohortWithCourse, Completion, Topic } from "../lib/types"
import { useProfile } from "./auth"
import { AuthenticatorSetup, PasswordForm } from "./gate"
import { Card, Empty, PageTitle, State, cohortLabel, formValues, loadCohorts, useAction, useLoad } from "./shared"

type SessionRow = ClassSession & { cohorts: { name: string; courses: { title: string } } }

/** Everyone sees their own classes; staff can also schedule them. */
export function Schedule() {
  const me = useProfile()
  const staff = me.role !== "student"
  const sessions = useLoad(async () => unwrap(await supabase.from("class_sessions").select("*, cohorts(name, courses(title))").order("starts_at")) as SessionRow[])
  const cohorts = useLoad(async () => (staff ? loadCohorts(me.role === "teacher" ? me.id : undefined) : []))
  const [editing, setEditing] = useState<ClassSession | "new" | null>(null)
  const { busy, run, status } = useAction()
  const now = Date.now()
  const upcoming = sessions.data?.filter((s) => Date.parse(s.ends_at) >= now) ?? []
  const past = sessions.data?.filter((s) => Date.parse(s.ends_at) < now).reverse() ?? []

  const remove = (s: SessionRow) => confirm(`Delete “${s.title}”?`) && run(async () => {
    unwrap(await supabase.from("class_sessions").delete().eq("id", s.id))
    await sessions.reload()
    return "Class deleted."
  })
  const Row = ({ s, live }: { s: SessionRow; live?: boolean }) => (
    <li className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-5 last:border-0">
      <div><p className="font-semibold">{s.title}</p><p className="mt-1.5 text-xs text-muted">{s.cohorts.courses.title} · {s.cohorts.name}</p><p className="mt-1.5 text-sm text-royal">{fmtDateTime(s.starts_at)}</p></div>
      <div className="flex flex-wrap gap-2">
        {live && s.join_url && <Btn to={s.join_url}>Join Zoom class ↗</Btn>}
        {staff && <><Btn tone="soft" onClick={() => setEditing(s)}>Edit</Btn><Btn tone="danger" disabled={busy} onClick={() => remove(s)}>Delete</Btn></>}
      </div>
    </li>
  )
  return (
    <>
      <PageTitle eyebrow="Class schedule" title="Your live classes." text="Times are shown in your own time zone.">
        {staff && <Btn tone="action" onClick={() => setEditing("new")}>+ Schedule a class</Btn>}
      </PageTitle>
      <div className="space-y-6">
        {status}
        {editing && cohorts.data && <SessionForm key={editing === "new" ? "new" : editing.id} session={editing === "new" ? null : editing} cohorts={cohorts.data} onClose={() => setEditing(null)} onSaved={sessions.reload} />}
        {!sessions.data ? <State error={sessions.error} /> : (
          <>
            <Card title="Coming up">{upcoming.length ? <ul>{upcoming.map((s) => <Row key={s.id} s={s} live />)}</ul> : <Empty>No classes are scheduled yet.</Empty>}</Card>
            {past.length > 0 && <Card title="Past classes"><ul>{past.map((s) => <Row key={s.id} s={s} />)}</ul></Card>}
          </>
        )}
      </div>
    </>
  )
}

function SessionForm({ session, cohorts, onClose, onSaved }: { session: ClassSession | null; cohorts: CohortWithCourse[]; onClose: () => void; onSaved: () => Promise<void> }) {
  const [cohortId, setCohortId] = useState(session?.cohort_id ?? cohorts[0]?.id ?? "")
  const topics = cohorts.find((c) => c.id === cohortId)?.courses.course_topics ?? []
  const { busy, run, status } = useAction()
  const save = (e: FormEvent<HTMLFormElement>) => {
    const v = formValues(e)
    void run(async () => {
      const topic = topics.find((t) => t.id === v.topic_id)
      const starts = new Date(v.starts_at), ends = new Date(v.ends_at)
      if (ends <= starts) throw new Error("The class must end after it starts.")
      const row = { cohort_id: cohortId, topic_id: topic?.id ?? null, title: v.title || topic?.title, starts_at: starts.toISOString(), ends_at: ends.toISOString(), join_url: v.join_url || null }
      if (!row.title) throw new Error("Choose a topic or give the class a title.")
      unwrap(await (session ? supabase.from("class_sessions").update(row).eq("id", session.id) : supabase.from("class_sessions").insert(row)))
      await onSaved()
      onClose()
    })
  }
  if (!cohorts.length) return <Empty>You have no classes to schedule yet.</Empty>
  return (
    <Card title={session ? "Edit class" : "Schedule a class"}>
      <form onSubmit={save} className="grid gap-5 sm:grid-cols-2">
        <Select label="Class" name="cohort" value={cohortId} onChange={(e) => setCohortId(e.target.value)} options={cohorts.map((c) => [c.id, cohortLabel(c)])} required />
        <Select label="Course topic" name="topic_id" defaultValue={session?.topic_id ?? ""} placeholder="No specific topic" options={topics.map((t) => [t.id, `${t.position} · ${t.title}`])} />
        <Input label="Title" name="title" defaultValue={session?.title} maxLength={200} hint="Leave empty to use the topic name." className="sm:col-span-2" />
        <Input label="Starts" name="starts_at" type="datetime-local" defaultValue={session ? toLocalInput(session.starts_at) : ""} required />
        <Input label="Ends" name="ends_at" type="datetime-local" defaultValue={session ? toLocalInput(session.ends_at) : ""} required />
        <Input label="Zoom link" name="join_url" type="url" pattern="https://.*" maxLength={1000} defaultValue={session?.join_url ?? ""} placeholder="https://" hint="Only students enrolled in this class can see it." className="sm:col-span-2" />
        <div className="space-y-4 sm:col-span-2">{status}<div className="flex gap-3"><Btn type="submit" tone="action" disabled={busy}>Save class</Btn><Btn tone="soft" onClick={onClose}>Cancel</Btn></div></div>
      </form>
    </Card>
  )
}

export const loadAnnouncements = async (cohortId?: string) => {
  let q = supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(50)
  if (cohortId) q = q.eq("cohort_id", cohortId)
  return unwrap(await q) as Announcement[]
}
export const AnnouncementList = ({ items }: { items: Announcement[] }) => items.length ? (
  <ul className="divide-y divide-line">{items.map((a) => (
    <li key={a.id} className="py-4 first:pt-0"><p className="font-semibold">{a.title}</p><p className="mt-1 text-xs text-muted">{fmtDateTime(a.created_at)}</p><p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-muted">{a.body}</p></li>
  ))}</ul>
) : <Empty>No announcements yet.</Empty>

/** Tick topics off for one student. The database refuses changes from anyone but their teacher or an administrator. */
export function TopicChecklist({ enrollmentId, topics, completions, locked, onChanged }: {
  enrollmentId: string; topics: Topic[]; completions: Completion[]; locked: boolean; onChanged: () => Promise<void>
}) {
  const { busy, run, status } = useAction()
  const toggle = (topic: Topic, done: boolean) => run(async () => {
    unwrap(done
      ? await supabase.from("topic_completions").delete().eq("enrollment_id", enrollmentId).eq("topic_id", topic.id)
      : await supabase.from("topic_completions").insert({ enrollment_id: enrollmentId, topic_id: topic.id }))
    await onChanged()
  })
  return (
    <div className="space-y-4">
      <ul className="grid gap-x-8 gap-y-5 md:grid-cols-2">
        {topics.map((t) => {
          const at = completions.find((c) => c.enrollment_id === enrollmentId && c.topic_id === t.id)?.completed_at
          return (
            <li key={t.id}><label className="flex items-start gap-3 text-sm">
              <input type="checkbox" checked={Boolean(at)} disabled={busy || locked} onChange={() => toggle(t, Boolean(at))} className="mt-0.5 h-4 w-4 shrink-0 accent-good" />
              <span>{t.title}<span className="mt-1 block text-[11px] text-muted">{at ? `Completed ${fmtDateTime(at)}` : "Not completed"}</span></span>
            </label></li>
          )
        })}
      </ul>
      {locked && <p className="text-xs text-muted">Graduation is approved, so this record is final.</p>}
      {status}
    </div>
  )
}

export function Support() {
  const me = useProfile()
  const { busy, run, status } = useAction()
  const send = (e: FormEvent<HTMLFormElement>) => {
    const v = formValues(e)
    const form = e.currentTarget
    void run(async () => {
      await submitForm({ form_type: "student_support", full_name: me.full_name, email: me.email, subject: v.subject, message: v.message, data: { Role: me.role } })
      form.reset()
      return "Sent. The institute team will reply by email."
    })
  }
  return (
    <>
      <PageTitle eyebrow="Help & support" title="How can we help?" text="Your message goes to the institute’s administrators." />
      <Card className="max-w-2xl"><form onSubmit={send} className="space-y-5">
        <Input label="Subject" name="subject" maxLength={200} required />
        <TextArea label="Message" name="message" maxLength={5000} required />
        {status}
        <Btn type="submit" tone="action" disabled={busy}>Send message →</Btn>
      </form></Card>
    </>
  )
}

export function Account() {
  const me = useProfile()
  const factors = useLoad(async () => {
    const { data, error } = await supabase.auth.mfa.listFactors()
    if (error) throw new Error(error.message)
    return data.totp
  })
  return (
    <>
      <PageTitle eyebrow="Account & security" title="Keep your account yours." text={`${me.full_name} · ${me.email}`} />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Card title="Change your password"><PasswordForm onDone={() => undefined} /></Card>
        <div className="space-y-6">
          <Card title="Two-step verification">
            {!factors.data ? <State error={factors.error} /> : factors.data.length
              ? <p className="rounded-md bg-good-soft p-4 text-sm text-good">✓ On. You’ll be asked for a code when you sign in. An administrator can reset it if you lose your device.</p>
              : <><p className="mb-5 text-sm leading-relaxed text-muted">Add a code from your phone at sign-in, so a stolen password is not enough.</p><AuthenticatorSetup onDone={factors.reload} /></>}
          </Card>
          <Card title="Signed in somewhere else?">
            <p className="mb-5 text-sm leading-relaxed text-muted">This signs you out on every device, including this one.</p>
            <Btn tone="danger" onClick={() => void supabase.auth.signOut({ scope: "global" })}>Sign out everywhere</Btn>
          </Card>
        </div>
      </div>
    </>
  )
}
