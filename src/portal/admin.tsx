import { useState } from "react"
import type { FormEvent } from "react"
import { Link } from "react-router-dom"
import { Btn, Input, Notice, Select, TextArea } from "../components/ui"
import { slugify } from "../lib/contentful"
import { fmtDate, fmtDateTime, fmtDay, two } from "../lib/format"
import { adminAction, supabase, unwrap } from "../lib/supabase"
import type { Application, ApplicationStatus, CohortWithCourse, Course, Profile, Submission, Topic } from "../lib/types"
import { useProfile } from "./auth"
import { TopicChecklist } from "./common"
import { Badge, Bar, Card, CopyBox, Empty, PageTitle, Stat, State, applicationLabels, cohortLabel, formValues, loadCohorts, useAction, useLoad } from "./shared"
import { loadLearners } from "./teacher"
import type { Learner } from "./teacher"

const PAGE = 25
const applicationLink = (token: string) => `${location.origin}/application#${token}`

// ------------------------------------------------------------------ overview
const count = async (table: string, column?: string, values?: string[]) => {
  let q = supabase.from(table).select("id", { count: "exact", head: true })
  if (column) q = q.in(column, values!)
  const { count: n, error } = await q
  if (error) throw new Error(error.message)
  return n ?? 0
}
export function AdminOverview() {
  const me = useProfile()
  const { data, error } = useLoad(async () => {
    const [messages, review, accepted, enrolled, audit] = await Promise.all([
      count("form_submissions", "status", ["new"]), count("applications", "status", ["new", "in_review"]), count("applications", "status", ["accepted"]), count("enrollments", "status", ["active"]),
      supabase.from("audit_log").select("id, action, entity, detail, created_at").order("created_at", { ascending: false }).limit(12),
    ])
    return { messages, review, accepted, enrolled, audit: unwrap(audit) as { id: number; action: string; entity: string; detail: Record<string, [unknown, unknown]>; created_at: string }[] }
  })
  if (!data) return <State error={error} />
  return (
    <>
      <PageTitle eyebrow="Administrator overview" title={`Welcome, ${me.full_name.split(" ")[0]}.`} text="What needs your attention across the website and the institute." />
      <div className="mb-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {([["New website messages", data.messages, "messages"], ["Applications to review", data.review, "admissions"], ["Awaiting portal access", data.accepted, "people"], ["Enrolled students", data.enrolled, "graduation"]] as const).map(([label, value, to]) => (
          <Link key={to} to={`/portal/${to}`} className="rounded-lg hover:shadow-md"><Stat label={label} value={two(value)} /></Link>
        ))}
      </div>
      <Card title="Recent activity">
        {data.audit.length ? <ul className="divide-y divide-line">{data.audit.map((a) => (
          <li key={a.id} className="flex flex-wrap justify-between gap-3 py-3 text-sm first:pt-0">
            <span>{a.action.replaceAll("_", " ")}{a.entity !== "admin" && ` · ${a.entity}`}<span className="text-muted">{Object.entries(a.detail).map(([k, [from, to]]) => ` · ${k.replaceAll("_", " ")}: ${from ?? "none"} → ${to ?? "none"}`).join("")}</span></span>
            <span className="text-xs text-muted">{fmtDateTime(a.created_at)}</span>
          </li>
        ))}</ul> : <Empty>Account, application and course changes are recorded here.</Empty>}
      </Card>
    </>
  )
}

// ------------------------------------------------------------------ website messages
const formNames: Record<Submission["form_type"], string> = { contact: "Contact", membership: "Membership", institute_interest: "Institute interest", student_support: "Portal support" }

export function MessageInbox() {
  const [type, setType] = useState("")
  const [folder, setFolder] = useState<"inbox" | "archived">("inbox")
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState("")
  const { data, error, reload } = useLoad(async () => {
    let q = supabase.from("form_submissions").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1)
    q = folder === "inbox" ? q.neq("status", "archived") : q.eq("status", "archived")
    if (type) q = q.eq("form_type", type)
    const res = await q
    return { rows: unwrap(res) as Submission[], total: res.count ?? 0 }
  }, `${type}|${folder}|${page}`)
  const { busy, run, status } = useAction()
  const current = data?.rows.find((r) => r.id === selected)
  const update = (s: Submission, change: Partial<Submission>, note?: string) => run(async () => {
    unwrap(await supabase.from("form_submissions").update(change).eq("id", s.id))
    await reload()
    return note
  })
  const open = (s: Submission) => { setSelected(s.id); if (s.status === "new") void update(s, { status: "read" }) }
  const filter = (change: () => void) => { change(); setPage(0); setSelected("") }
  return (
    <>
      <PageTitle eyebrow="Website messages" title="Every form. One inbox." text="Contact, membership, institute interest and portal support messages arrive here." />
      <div className="grid items-start gap-6 xl:grid-cols-[1.1fr_1fr]">
        <Card title={folder === "inbox" ? "Inbox" : "Archived"} action={<button type="button" className="text-xs font-semibold text-royal hover:underline" onClick={() => filter(() => setFolder(folder === "inbox" ? "archived" : "inbox"))}>{folder === "inbox" ? "Show archived" : "Back to inbox"}</button>}>
          <Select label="Form" value={type} onChange={(e) => filter(() => setType(e.target.value))} placeholder="All forms" options={Object.entries(formNames)} className="mb-5" />
          {!data ? <State error={error} /> : !data.rows.length ? <Empty>No messages here.</Empty> : (
            <ul className="-mx-3">{data.rows.map((s) => (
              <li key={s.id}><button type="button" onClick={() => open(s)} aria-current={s.id === selected} className={`flex w-full items-start gap-3 rounded-md px-3 py-3.5 text-left ${s.id === selected ? "bg-ice" : "hover:bg-mist"}`}>
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${s.status === "new" ? "bg-action" : ""}`} aria-label={s.status === "new" ? "New" : undefined} />
                <span className="min-w-0 flex-1"><span className={`block text-sm ${s.status === "new" ? "font-semibold" : ""}`}>{s.full_name}</span><span className="mt-1 block truncate text-xs text-muted">{s.subject}{s.message && ` — ${s.message}`}</span></span>
                <span className="shrink-0 text-right"><Badge>{formNames[s.form_type]}</Badge><span className="mt-1.5 block text-[11px] text-muted">{fmtDate(s.created_at)}</span></span>
              </button></li>
            ))}</ul>
          )}
          {data && <Pager page={page} total={data.total} onPage={setPage} />}
        </Card>
        {current ? (
          <Card key={current.id}>
            <Badge>{formNames[current.form_type]}</Badge>
            <h2 className="mt-4 text-2xl font-semibold">{current.full_name}</h2>
            <p className="mt-2 text-xs text-muted">{current.subject} · {fmtDateTime(current.created_at)}</p>
            <Facts rows={[["Email address", current.email], ["Phone number", current.phone], ...Object.entries(current.data)]} />
            {current.message && <><h3 className="mb-2 text-xs font-semibold">{current.form_type === "membership" ? "Prayer request" : "Message"}</h3><p className="mb-6 text-sm leading-relaxed whitespace-pre-line text-muted">{current.message}</p></>}
            <NoteForm label="Private note" value={current.admin_note} busy={busy} onSave={(note) => update(current, { admin_note: note }, "Note saved.")} />
            <div className="mt-5 flex flex-wrap gap-3">
              <Btn tone="action" to={`mailto:${current.email}?subject=${encodeURIComponent(`Re: ${current.subject}`)}`}>Reply by email →</Btn>
              <Btn tone="soft" disabled={busy} onClick={() => void update(current, { status: current.status === "archived" ? "read" : "archived" })}>{current.status === "archived" ? "Move to inbox" : "Archive"}</Btn>
            </div>
            {status && <div className="mt-5">{status}</div>}
          </Card>
        ) : <Empty>Choose a message to read it.</Empty>}
      </div>
    </>
  )
}
const Facts = ({ rows }: { rows: [string, string | null][] }) => (
  <dl className="my-6 grid gap-5 border-t border-line pt-6 sm:grid-cols-2">{rows.filter(([, v]) => v).map(([k, v]) => (
    <div key={k} className="min-w-0"><dt className="text-[11px] text-muted">{k}</dt><dd className="mt-1.5 text-sm font-medium break-words whitespace-pre-line">{v}</dd></div>
  ))}</dl>
)
const NoteForm = ({ label, value, busy, onSave }: { label: string; value: string; busy: boolean; onSave: (note: string) => void }) => (
  <form onSubmit={(e) => onSave(formValues(e).note)} className="space-y-3"><TextArea label={label} name="note" rows={3} maxLength={4000} defaultValue={value} /><Btn type="submit" tone="soft" disabled={busy}>Save note</Btn></form>
)
const Pager = ({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) => total > PAGE ? (
  <div className="mt-5 flex items-center justify-between text-xs text-muted"><span>{page * PAGE + 1}–{Math.min(total, (page + 1) * PAGE)} of {total}</span>
    <span className="flex gap-2"><Btn tone="soft" disabled={page === 0} onClick={() => onPage(page - 1)}>←</Btn><Btn tone="soft" disabled={(page + 1) * PAGE >= total} onClick={() => onPage(page + 1)}>→</Btn></span></div>
) : null

// ------------------------------------------------------------------ admissions
const groups: Record<string, ApplicationStatus[]> = {
  "Needs review": ["new", "in_review", "info_requested"], Offers: ["offered", "accepted", "enrolled"], Declined: ["declined", "withdrawn"],
}
export function Admissions() {
  const cohorts = useLoad(() => loadCohorts())
  const [cohortId, setCohortId] = useState("")
  const [group, setGroup] = useState("Needs review")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState("")
  const { data, error, reload } = useLoad(async () => {
    const scope = cohortId ? { cohort_id: cohortId } : {}
    const tally = async (statuses?: ApplicationStatus[]) => {
      let q = supabase.from("applications").select("id", { count: "exact", head: true }).match(scope)
      if (statuses) q = q.in("status", statuses)
      return (await q).count ?? 0
    }
    let q = supabase.from("applications").select("*", { count: "exact" }).match(scope).in("status", groups[group])
      .order("submitted_at").range(page * PAGE, page * PAGE + PAGE - 1)
    // Only characters that are safe inside a PostgREST filter reach the query.
    const term = search.replace(/[^\p{L}\p{N}@.\-+ ]/gu, "").trim()
    if (term) q = q.or(["first_name", "last_name", "email", "application_no"].map((c) => `${c}.ilike."%${term}%"`).join(","))
    const [list, all, ...tallies] = await Promise.all([q, tally(), ...Object.values(groups).map(tally)])
    return { rows: unwrap(list) as Application[], total: list.count ?? 0, all, tallies }
  }, `${cohortId}|${group}|${search}|${page}`)
  const filter = (change: () => void) => { change(); setPage(0) }
  const current = data?.rows.find((r) => r.id === selected)
  return (
    <>
      <PageTitle eyebrow="Admissions / Application review" title="Every application. The full picture." text="Review course-form responses, request information and send an offer." />
      <div className="mb-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="All applications" value={two(data?.all ?? 0)} />
        {["Awaiting review", "Offers sent", "Declined"].map((label, i) => <Stat key={label} label={label} value={two(data?.tallies[i] ?? 0)} />)}
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[1.1fr_1fr]">
        <div className="min-w-0 space-y-6">
          <Card title="Applications">
            <div className="mb-5 grid gap-4 sm:grid-cols-2">
              <Select label="Course" value={cohortId} onChange={(e) => filter(() => setCohortId(e.target.value))} placeholder="All courses" options={(cohorts.data ?? []).map((c) => [c.id, cohortLabel(c)])} />
              <Input label="Search" type="search" placeholder="Name, email or application ID…" value={search} maxLength={80} onChange={(e) => filter(() => setSearch(e.target.value))} />
            </div>
            <div className="mb-3 flex flex-wrap gap-5">{Object.keys(groups).map((g, i) => (
              <button key={g} type="button" aria-pressed={g === group} onClick={() => filter(() => setGroup(g))} className={`border-b-2 pb-2 text-xs font-semibold text-royal ${g === group ? "border-gold" : "border-transparent"}`}>{g} ({data?.tallies[i] ?? 0})</button>
            ))}</div>
            {!data ? <State error={error} /> : !data.rows.length ? <Empty>No applications here.</Empty> : (
              <ul className="-mx-3 divide-y divide-line">{data.rows.map((a) => (
                <li key={a.id}><button type="button" onClick={() => setSelected(a.id)} aria-current={a.id === selected} className={`grid w-full grid-cols-[1fr_auto] items-center gap-4 px-3 py-4 text-left sm:grid-cols-[1.5fr_1fr_auto] ${a.id === selected ? "bg-ice" : "hover:bg-mist"}`}>
                  <span className="min-w-0"><span className="block text-sm font-semibold">{a.first_name} {a.last_name}</span><span className="mt-1.5 block text-[11px] text-muted">{a.application_no}</span></span>
                  <span className="hidden text-xs text-muted sm:block">{fmtDate(a.submitted_at)}</span>
                  <Badge tone={applicationLabels[a.status][1]}>{applicationLabels[a.status][0]}</Badge>
                </button></li>
              ))}</ul>
            )}
            {data && <Pager page={page} total={data.total} onPage={setPage} />}
          </Card>
          <section className="rounded-lg bg-navy p-6 text-white"><h2 className="mb-5 text-xl font-semibold">From application to student access</h2>
            <ol className="space-y-4 text-sm">{["Review the full application", "Send an offer by private link", "Student accepts the offer", "Admin issues a temporary password"].map((s, i) => <li key={s} className="flex gap-6"><span className="text-xs font-semibold text-gold">{two(i + 1)}</span>{s}</li>)}</ol>
          </section>
        </div>
        {current ? <Review key={current.id} app={current} cohort={cohorts.data?.find((c) => c.id === current.cohort_id)} onChanged={reload} onMoved={(s) => setGroup(Object.keys(groups).find((g) => groups[g].includes(s)) ?? group)} /> : <Empty>Choose an application to review it.</Empty>}
      </div>
    </>
  )
}

function Review({ app, cohort, onChanged, onMoved }: { app: Application; cohort?: CohortWithCourse; onChanged: () => Promise<void>; onMoved: (s: ApplicationStatus) => void }) {
  const { busy, run, status } = useAction()
  const [link, setLink] = useState("")
  const [asking, setAsking] = useState(false)
  const [question, setQuestion] = useState("")
  const [label, tone] = applicationLabels[app.status]
  const undecided = groups["Needs review"].includes(app.status)

  const act = (action: "review" | "request_info" | "offer" | "decline", next: ApplicationStatus, message?: string) => run(async () => {
    const { token } = unwrap(await supabase.rpc("review_application", { app: app.id, action, message: message ?? null })) as { token: string | null }
    let note = "Marked as in review."
    if (token) {
      setLink(applicationLink(token))
      const { emailed } = await adminAction<{ emailed: boolean }>("email_application", { application_id: app.id, token }).catch(() => ({ emailed: false }))
      note = emailed ? `Done. We emailed ${app.email}.` : `Done, but no email was sent. Copy the private link below and send it to ${app.email}.`
    }
    setAsking(false)
    onMoved(next)
    await onChanged()
    return note
  })
  return (
    <Card>
      <Badge tone={tone}>{label}</Badge>
      <h2 className="mt-4 text-[26px] font-semibold">{app.first_name} {app.last_name}</h2>
      <p className="mt-2 text-xs text-muted">{app.application_no} · Submitted {fmtDateTime(app.submitted_at)}</p>
      {cohort && <p className="mt-3 text-[13px] font-medium text-royal">{cohortLabel(cohort)}</p>}
      <Facts rows={[["First name", app.first_name], ["Last name", app.last_name], ["Email address", app.email], ["Phone number", app.phone], ["Country of residence", app.country], ["Time zone", app.time_zone], ["Church / ministry", app.church], ["Current ministry role", app.ministry_role]]} />
      <h3 className="text-xs font-semibold">Why would you like to join this course?</h3>
      <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-muted">{app.motivation}</p>
      {app.info_request && <div className="mt-5 rounded-md bg-ice p-4 text-sm"><p className="text-xs font-semibold text-royal">You asked</p><p className="mt-1 whitespace-pre-line">{app.info_request}</p><p className="mt-4 text-xs font-semibold text-royal">Applicant’s reply</p><p className="mt-1 whitespace-pre-line">{app.info_response ?? "No reply yet."}</p></div>}
      <p className="mt-5 mb-6 text-xs text-good">✓ Applicant confirmed their details and consent</p>
      <NoteForm label="Internal review note · Not shown to applicant" value={app.internal_note} busy={busy} onSave={(note) => void run(async () => { unwrap(await supabase.from("applications").update({ internal_note: note }).eq("id", app.id)); await onChanged(); return "Note saved." })} />
      <div className="mt-6 space-y-5 border-t border-line pt-6">
        {(undecided || app.status === "offered") && (
          <div className="flex flex-wrap gap-3">
            <Btn tone="danger" disabled={busy} onClick={() => confirm(`Decline ${app.first_name}’s application? This cannot be undone.`) && void act("decline", "declined")}>Decline</Btn>
            {undecided && <Btn tone="soft" disabled={busy} onClick={() => setAsking(!asking)}>Request info</Btn>}
            {app.status === "new" && <Btn tone="soft" disabled={busy} onClick={() => void act("review", "in_review")}>Start review</Btn>}
            <Btn tone="action" disabled={busy} onClick={() => void act("offer", "offered")}>{app.status === "offered" ? "Issue a fresh offer link →" : "Send offer →"}</Btn>
          </div>
        )}
        {asking && <div className="space-y-3"><TextArea label="What do you need to know?" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={2000} rows={3} /><Btn tone="action" disabled={busy || !question.trim()} onClick={() => void act("request_info", "info_requested", question)}>Send question →</Btn></div>}
        {app.status === "accepted" && <Btn tone="action" to="/portal/people">Issue portal access →</Btn>}
        {status}
        {link && <CopyBox label="Private application link · shown once" value={link} />}
        <p className="text-xs text-muted">Sending an offer does not issue a portal password.</p>
      </div>
    </Card>
  )
}

// ------------------------------------------------------------------ courses
type EditorCourse = Course & { course_topics: Topic[]; cohorts: CohortWithCourse[] }
const utcInput = (iso: string | null) => (iso ? iso.slice(0, 16) : "")

export function CourseEditor() {
  const { data, error, reload } = useLoad(async () => {
    const [courses, teachers] = await Promise.all([
      supabase.from("courses").select("*, course_topics(*), cohorts(*)").order("created_at"),
      supabase.from("profiles").select("*").eq("role", "teacher").eq("status", "active").order("full_name"),
    ])
    const rows = unwrap(courses) as EditorCourse[]
    rows.forEach((c) => { c.course_topics.sort((a, b) => a.position - b.position); c.cohorts.sort((a, b) => b.starts_on.localeCompare(a.starts_on)) })
    return { courses: rows, teachers: unwrap(teachers) as Profile[] }
  })
  const [selected, setSelected] = useState("")
  if (!data) return <State error={error} />
  const course = selected === "new" ? null : data.courses.find((c) => c.id === selected) ?? data.courses[0] ?? null
  return (
    <>
      <PageTitle eyebrow="Courses / Create & manage" title="Create. Equip. Launch." text="Build a course, set its intake, and publish its public application form." />
      <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
        <div key={course?.id ?? "new"} className="min-w-0 space-y-6">
          <CourseForm course={course} onSaved={async (id) => { await reload(); setSelected(id) }} />
          {course && <Topics course={course} onChanged={reload} />}
          {course && <Cohorts course={course} teachers={data.teachers} onChanged={reload} />}
        </div>
        <div className="space-y-6">
          <Card title="Course catalog">
            <Btn tone="action" className="w-full" onClick={() => setSelected("new")}>+ New course</Btn>
            <ul className="-mx-3 mt-4">{data.courses.map((c) => (
              <li key={c.id}><button type="button" aria-current={c === course} onClick={() => setSelected(c.id)} className={`w-full rounded-md px-3 py-3 text-left ${c === course ? "bg-ice" : "hover:bg-mist"}`}><span className="block text-sm font-semibold">{c.title}</span><span className="mt-1.5 block text-xs text-muted">{c.status === "published" ? "Published" : c.status === "draft" ? "Draft" : "Archived"} · {c.cohorts.length} cohort{c.cohorts.length === 1 ? "" : "s"}</span></button></li>
            ))}</ul>
          </Card>
          {course && <Checklist course={course} />}
          <section className="rounded-lg bg-navy p-6 text-white"><h2 className="mb-5 text-xl font-semibold">Completion &amp; graduation</h2><p className="text-xs text-sky-soft">Completion rule</p><p className="mt-1.5 mb-5 font-semibold">All course topics completed</p><p className="text-xs text-sky-soft">Graduation approval</p><p className="mt-1.5 font-semibold">Administrator review required</p></section>
        </div>
      </div>
    </>
  )
}
function Checklist({ course }: { course: EditorCourse }) {
  const live = course.cohorts.find((c) => c.status !== "archived")
  const items: [string, boolean][] = [["Course title and summary added", Boolean(course.title && course.summary)], ["Learning topics defined", course.course_topics.length > 0], ["Cohort added", Boolean(live)], ["Teacher assigned", Boolean(live?.teacher_id)],
    ["Application dates set", Boolean(live?.applications_open_at && live.applications_close_at)], ["Intake dates confirmed", Boolean(live?.dates_confirmed)], ["Course and cohort published", course.status === "published" && live?.status === "published"]]
  return (
    <Card title="Before publishing">
      <ul className="space-y-3.5 text-[13px] text-muted">{items.map(([t, ok]) => <li key={t} className="flex gap-4"><span className={`font-semibold ${ok ? "text-good" : "text-warn"}`} aria-label={ok ? "Done" : "To do"}>{ok ? "✓" : "!"}</span>{t}</li>)}</ul>
      {course.status === "published" && <Btn to={`/institute/${course.slug}`} tone="soft" className="mt-6">View public page →</Btn>}
    </Card>
  )
}

function CourseForm({ course, onSaved }: { course: EditorCourse | null; onSaved: (id: string) => Promise<void> }) {
  const { busy, run, status } = useAction()
  const save = (e: FormEvent<HTMLFormElement>) => {
    const v = formValues(e)
    void run(async () => {
      const row = { title: v.title, summary: v.summary, status: v.status }
      if (!course && !slugify(v.title)) throw new Error("Use letters or numbers in the title.")
      const res = course ? await supabase.from("courses").update(row).eq("id", course.id).select("id").single() : await supabase.from("courses").insert({ ...row, slug: slugify(v.title) }).select("id").single()
      if (res.error?.code === "23505") throw new Error("A course with this title already exists.")
      await onSaved((unwrap(res) as { id: string }).id)
      return "Course saved."
    })
  }
  return (
    <Card title={course ? `Editing · ${course.title}` : "New course"}>
      <form onSubmit={save} className="space-y-6">
        <Input label="Course title" name="title" defaultValue={course?.title} maxLength={160} required />
        <TextArea label="Course summary" name="summary" defaultValue={course?.summary} maxLength={2000} rows={3} required />
        <Select label="Visibility" name="status" defaultValue={course?.status ?? "draft"} options={[["draft", "Draft · hidden from the website"], ["published", "Published"], ["archived", "Archived"]]} hint="Applications open only when both the course and a cohort are published." />
        {status}
        <Btn type="submit" tone="action" disabled={busy}>Save course →</Btn>
      </form>
    </Card>
  )
}

function Topics({ course, onChanged }: { course: EditorCourse; onChanged: () => Promise<void> }) {
  const topics = course.course_topics
  const [editing, setEditing] = useState("")
  const { busy, run, status } = useAction()
  const save = (topic: Topic | null) => (e: FormEvent<HTMLFormElement>) => {
    const v = formValues(e)
    void run(async () => {
      unwrap(topic ? await supabase.from("course_topics").update({ title: v.title, description: v.description }).eq("id", topic.id)
        : await supabase.from("course_topics").insert({ course_id: course.id, position: (topics.at(-1)?.position ?? 0) + 1, title: v.title, description: v.description }))
      await onChanged()
      setEditing("")
    })
  }
  const remove = (t: Topic) => confirm(`Delete “${t.title}”? Any student progress recorded for it is deleted too.`) && run(async () => { unwrap(await supabase.from("course_topics").delete().eq("id", t.id)); await onChanged(); setEditing("") })
  const form = (topic: Topic | null) => (
    <form onSubmit={save(topic)} className="my-3 space-y-4 rounded-lg bg-mist p-5">
      <Input label="Topic title" name="title" defaultValue={topic?.title} maxLength={200} required autoFocus />
      <TextArea label="Lesson introduction (optional)" name="description" defaultValue={topic?.description} maxLength={4000} rows={3} />
      <div className="flex flex-wrap gap-3"><Btn type="submit" tone="action" disabled={busy}>Save topic</Btn><Btn tone="light" onClick={() => setEditing("")}>Cancel</Btn>{topic && <Btn tone="danger" disabled={busy} onClick={() => void remove(topic)}>Delete</Btn>}</div>
    </form>
  )
  return (
    <Card title={`Curriculum · ${topics.length} topic${topics.length === 1 ? "" : "s"}`}>
      <p className="mb-4 text-xs text-muted">Topics become the learning milestones used in student progress.</p>
      <ol className="divide-y divide-line">{topics.map((t, i) => (
        <li key={t.id}>{editing === t.id ? form(t) : <div className="flex items-center gap-6 py-3.5 text-sm"><span className="text-xs font-semibold text-royal">{two(i + 1)}</span><span className="flex-1">{t.title}</span><button type="button" onClick={() => setEditing(t.id)} className="text-xs font-semibold text-royal hover:underline" aria-label={`Edit ${t.title}`}>Edit</button></div>}</li>
      ))}</ol>
      {status}
      {editing === "new" ? form(null) : <Btn tone="soft" className="mt-4 w-full" onClick={() => setEditing("new")}>+ Add topic</Btn>}
    </Card>
  )
}

function Cohorts({ course, teachers, onChanged }: { course: EditorCourse; teachers: Profile[]; onChanged: () => Promise<void> }) {
  const [selected, setSelected] = useState(course.cohorts[0]?.id ?? "new")
  const cohort = course.cohorts.find((c) => c.id === selected)
  const { busy, run, status } = useAction()
  const save = (e: FormEvent<HTMLFormElement>) => {
    const v = formValues(e)
    void run(async () => {
      const utc = (value: string) => (value ? `${value}:00Z` : null)
      const open = utc(v.open), close = utc(v.close)
      if (v.status === "published" && !(open && close)) throw new Error("Set both application dates before publishing.")
      if (open && close && close <= open) throw new Error("Applications must close after they open.")
      if (close && close.slice(0, 10) >= v.starts_on) throw new Error("Applications must close before the course starts.")
      const row = { course_id: course.id, name: v.name, delivery_format: v.delivery_format, starts_on: v.starts_on, teacher_id: v.teacher_id || null, applications_open_at: open, applications_close_at: close, dates_confirmed: v.dates_confirmed === "on", status: v.status }
      const res = cohort ? await supabase.from("cohorts").update(row).eq("id", cohort.id).select("id").single() : await supabase.from("cohorts").insert(row).select("id").single()
      if (res.error?.code === "23505") throw new Error("This course already has a cohort with that name.")
      const { id } = unwrap(res) as { id: string }
      await onChanged()
      setSelected(id)
      return "Cohort saved."
    })
  }
  return (
    <Card title="Cohort, teaching & application window">
      <Select label="Cohort to edit" value={selected} onChange={(e) => setSelected(e.target.value)} options={[...course.cohorts.map((c): [string, string] => [c.id, `${c.name} · starts ${fmtDay(c.starts_on)}`]), ["new", "+ New cohort"]]} className="mb-6" />
      <form key={selected} onSubmit={save} className="grid gap-6 sm:grid-cols-2">
        <Input label="Cohort name" name="name" defaultValue={cohort?.name} maxLength={120} required />
        <Input label="Delivery format" name="delivery_format" defaultValue={cohort?.delivery_format ?? "Live online via Zoom"} maxLength={120} required />
        <Input label="Course starts" name="starts_on" type="date" defaultValue={cohort?.starts_on} required />
        <Select label="Assigned teacher" name="teacher_id" defaultValue={cohort?.teacher_id ?? ""} placeholder="Not assigned yet" options={teachers.map((t) => [t.id, t.full_name])} hint={teachers.length ? undefined : "Create a teacher account in People & access first."} />
        <Input label="Applications open (GMT)" name="open" type="datetime-local" defaultValue={utcInput(cohort?.applications_open_at ?? null)} />
        <Input label="Applications close (GMT)" name="close" type="datetime-local" defaultValue={utcInput(cohort?.applications_close_at ?? null)} />
        <Select label="Visibility" name="status" defaultValue={cohort?.status ?? "draft"} options={[["draft", "Draft"], ["published", "Published"], ["archived", "Archived"]]} className="sm:col-span-2" />
        <label className="flex items-start gap-3 rounded-md bg-ice p-4 text-sm sm:col-span-2"><input type="checkbox" name="dates_confirmed" defaultChecked={cohort?.dates_confirmed} className="mt-0.5 h-4 w-4" /><span><span className="font-semibold text-royal">These dates are confirmed</span><span className="mt-1 block text-xs text-muted">Until you tick this, the website calls them “proposed”. The form closes by itself at the deadline.</span></span></label>
        <div className="space-y-4 sm:col-span-2">{status}<Btn type="submit" tone="action" disabled={busy}>Save cohort →</Btn></div>
      </form>
    </Card>
  )
}

// ------------------------------------------------------------------ people
type Waiting = Application & { cohorts: { name: string; courses: { title: string } } }
interface Issued { password: string | null; emailed?: boolean; existing?: boolean }
const issuedNote = (done: string, email: string) => ({ emailed, existing }: Issued) =>
  existing ? `${done} They already had an account, so they keep their current password. ${emailed ? `We emailed ${email} to let them know.` : `No email was sent, so please let ${email} know.`}`
    : emailed ? `${done} We emailed the sign-in details to ${email}.`
      : `${done} No email was sent, so copy the temporary password below and pass it on to ${email}.`

export function People() {
  const me = useProfile()
  const [filter, setFilter] = useState("")
  const [search, setSearch] = useState("")
  const [secret, setSecret] = useState<{ email: string; password: string }>()
  const { busy, run, status } = useAction()
  const { data, error, reload } = useLoad(async () => {
    const [people, waiting] = await Promise.all([supabase.from("profiles").select("*").order("full_name"), supabase.from("applications").select("*, cohorts(name, courses(title))").eq("status", "accepted").order("responded_at")])
    return { people: unwrap(people) as Profile[], waiting: unwrap(waiting) as Waiting[] }
  })
  /** Students are emailed their password. It comes back here only for staff, or when that email could not be sent, and is never shown again. */
  const issue = (email: string, action: string, payload: object, note: (issued: Issued) => string) => run(async () => {
    setSecret(undefined)
    const issued = await adminAction<Issued>(action, payload)
    if (issued.password) setSecret({ email, password: issued.password })
    await reload()
    return note(issued)
  })
  const simple = (action: string, payload: object, done: string) => run(async () => { await adminAction(action, payload); await reload(); return done })
  const createStaff = (e: FormEvent<HTMLFormElement>) => {
    const v = formValues(e)
    const form = e.currentTarget
    void issue(v.email, "create_staff", v, () => "Staff account created.").then((ok) => ok && form.reset())
  }
  if (!data) return <State error={error} />
  const people = data.people.filter((p) => (!filter || p.role === filter) && `${p.full_name} ${p.email}`.toLowerCase().includes(search.toLowerCase()))
  return (
    <>
      <PageTitle eyebrow="People & access / Admin-issued accounts" title="Welcome accepted students securely." text="Once an offer is accepted, issue access here and we email the student their sign-in details." />
      <div className="space-y-6">
        {status}
        {secret && (
          <Card title={`Sign-in details for ${secret.email}`} action={<button type="button" onClick={() => setSecret(undefined)} className="text-xs font-semibold text-royal hover:underline">I’ve passed it on — hide</button>}>
            <CopyBox label="Temporary password · shown once" value={secret.password} /><p className="mt-4 text-sm leading-relaxed text-muted">It expires in 24 hours and must be changed at first sign-in at {location.host}/portal. Pass it on privately, ideally by phone or a direct message, not in the same email as the username.</p>
          </Card>
        )}
        <Card title="Issue student portal access">
          {!data.waiting.length ? <Empty>No accepted offers are waiting for access.</Empty> : <ul className="divide-y divide-line">{data.waiting.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
              <div className="min-w-0"><p className="font-semibold">{a.first_name} {a.last_name}</p><p className="mt-1 text-xs break-all text-muted">{a.email}</p><p className="mt-2 text-xs text-good">✓ Offer accepted {a.responded_at && fmtDate(a.responded_at)} · {a.application_no} · {a.cohorts.courses.title} / {a.cohorts.name}</p></div>
              <Btn tone="action" disabled={busy} onClick={() => void issue(a.email, "issue_student", { application_id: a.id }, issuedNote("Portal access issued.", a.email))}>Issue access and email details →</Btn>
            </li>
          ))}</ul>}
        </Card>
        <Card title="Students & staff">
          <div className="mb-5 grid gap-4 sm:grid-cols-2"><Select label="Role" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Everyone" options={[["student", "Students"], ["teacher", "Teachers"], ["admin", "Administrators"]]} /><Input label="Search" type="search" placeholder="Name or email…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <ul className="divide-y divide-line">{people.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="min-w-0"><p className="text-sm font-semibold">{p.full_name}{p.id === me.id && " (you)"}</p><p className="mt-1 text-xs break-all text-muted">{p.email}</p></div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{p.role === "admin" ? "Administrator" : p.role === "teacher" ? "Teacher" : "Student"}</Badge>
                {p.status === "suspended" ? <Badge tone="red">Suspended</Badge> : p.must_change_password ? <Badge tone="gold">{p.temp_password_expires_at && Date.parse(p.temp_password_expires_at) < Date.now() ? "Password expired" : "First sign-in pending"}</Badge> : <Badge tone="green">Active</Badge>}
                {p.id !== me.id && <details className="relative"><summary className="cursor-pointer rounded-md px-3 py-2 text-xs font-semibold text-royal hover:bg-mist">Manage</summary>
                  <div className="absolute right-0 z-10 mt-1 grid w-60 gap-1 rounded-lg border border-line bg-white p-2 shadow-xl">
                    <Btn tone="light" disabled={busy} onClick={() => confirm(`Issue a new temporary password for ${p.full_name}? Their current password stops working.${p.role === "student" ? ` We will email the new one to ${p.email}.` : ""}`) && void issue(p.email, "reset_password", { user_id: p.id }, p.role === "student" ? issuedNote("New temporary password issued.", p.email) : () => "New temporary password issued.")}>New temporary password</Btn>
                    <Btn tone="light" disabled={busy} onClick={() => confirm(`Reset two-step verification for ${p.full_name}? Confirm who they are first.`) && void simple("reset_two_step", { user_id: p.id }, "Two-step verification reset.")}>Reset two-step</Btn>
                    <Btn tone="danger" disabled={busy} onClick={() => confirm(p.status === "active" ? `Suspend ${p.full_name}? They lose access straight away.` : `Restore access for ${p.full_name}?`) && void simple("set_status", { user_id: p.id, status: p.status === "active" ? "suspended" : "active" }, p.status === "active" ? "Access suspended." : "Access restored.")}>{p.status === "active" ? "Suspend access" : "Restore access"}</Btn>
                  </div></details>}
              </div>
            </li>
          ))}</ul>
        </Card>
        <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
          <Card title="Add a teacher or administrator">
            <form onSubmit={createStaff} className="grid gap-5 sm:grid-cols-2">
              <Input label="Full name" name="full_name" maxLength={160} required /><Input label="Email address" name="email" type="email" maxLength={254} autoComplete="off" required />
              <Select label="Role" name="role" options={[["teacher", "Teacher"], ["admin", "Administrator"]]} hint="Administrators can see every record and issue accounts." className="sm:col-span-2" />
              <div className="sm:col-span-2"><Btn type="submit" tone="action" disabled={busy}>Create staff account →</Btn></div>
            </form>
          </Card>
          <section className="rounded-lg bg-navy p-6 text-white"><h2 className="mb-6 text-xl font-semibold">Controlled by admissions.</h2>
            {[["Eligibility first", "Only accepted offers can receive student portal credentials."], ["No self-registration", "The public application creates no account or role."], ["Administrator protection", "Staff must use two-step verification to see any record."], ["Everything is recorded", "Account and application changes appear in recent activity."]].map(([t, d]) => <div key={t} className="mb-5"><p className="text-[13px] font-semibold text-gold">{t}</p><p className="mt-1.5 text-[13px] leading-relaxed text-sky-soft">{d}</p></div>)}
          </section>
        </div>
        <Card title="Role permissions"><div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-[13px]">
          <thead><tr className="text-[11px] text-muted">{["Permission", "Student", "Teacher", "Administrator"].map((h) => <th key={h} className="pb-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{[["View course notes, recordings and progress", "Own cohort", "Assigned", "All"], ["Upload class resources, record progress", "—", "Assigned", "All"], ["Read website messages and applications", "—", "—", "All"], ["Create courses, issue credentials, approve graduation", "—", "—", "All"]].map((r) => <tr key={r[0]} className="border-t border-line">{r.map((c, i) => <td key={i} className={`py-3.5 pr-4 ${i ? "font-semibold text-royal" : ""}`}>{c}</td>)}</tr>)}</tbody>
        </table></div></Card>
      </div>
    </>
  )
}

// ------------------------------------------------------------------ progress and graduation
type Stage = "Learning" | "Ready for approval" | "Graduated"
export function Graduation() {
  const cohorts = useLoad(() => loadCohorts())
  const [cohortId, setCohortId] = useState("")
  const [stage, setStage] = useState("")
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState("")
  const cohort = cohorts.data?.find((c) => c.id === cohortId) ?? cohorts.data?.[0]
  const learners = useLoad(async () => loadLearners(cohort ? [cohort.id] : []), cohort?.id)
  const { busy, run, status } = useAction()
  if (!cohorts.data) return <State error={cohorts.error} />
  const topics = cohort?.courses.course_topics ?? []
  const all = learners.data ?? []
  const done = (l: Learner) => l.topic_completions.length
  const complete = (l: Learner) => topics.length > 0 && done(l) >= topics.length
  const stageOf = (l: Learner): Stage => (l.graduated_at ? "Graduated" : complete(l) ? "Ready for approval" : "Learning")
  const shown = all.filter((l) => (!stage || stageOf(l) === stage) && `${l.profiles.full_name} ${l.profiles.email}`.toLowerCase().includes(search.toLowerCase()))
  const current = all.find((l) => l.id === selected)

  const email = async (l: Learner) => (await adminAction<{ emailed: boolean }>("email_graduation", { enrollment_id: l.id }).catch(() => ({ emailed: false }))).emailed
  const approve = (l: Learner) => confirm(`Approve ${l.profiles.full_name}’s graduation? This locks their progress record.`) && run(async () => {
    unwrap(await supabase.rpc("approve_graduation", { target: l.id }))
    const sent = await email(l)
    await learners.reload()
    return sent ? "Graduation approved and email sent." : "Graduation approved. No email was sent, so please tell the student yourself."
  })
  const resend = (l: Learner) => run(async () => {
    if (!(await email(l))) throw new Error("No email was sent. Email delivery is not set up yet.")
    await learners.reload()
    return "Graduation email sent."
  })
  const exportCsv = () => {
    // A leading quote stops spreadsheets from running a name as a formula.
    const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`
    const rows = [["Student", "Email", "Topics completed", "Topics", "Status"], ...shown.map((l) => [l.profiles.full_name, l.profiles.email, done(l), topics.length, stageOf(l)])]
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }))
    Object.assign(document.createElement("a"), { href: url, download: "cohort-progress.csv" }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <>
      <PageTitle eyebrow="Student progress" title="Recognize growth. Celebrate completion." text="Review learning progress and approve graduation for eligible students." />
      <div className="mb-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Enrolled students" value={two(all.length)} /><Stat label="Topics completed in full" value={two(all.filter(complete).length)} />
        <Stat label="Ready for approval" value={two(all.filter((l) => stageOf(l) === "Ready for approval").length)} /><Stat label="Graduated" value={two(all.filter((l) => l.graduated_at).length)} />
      </div>
      <Card className="mb-6"><div className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_auto]">
        <Select label="Cohort" value={cohort?.id ?? ""} onChange={(e) => { setCohortId(e.target.value); setSelected("") }} options={cohorts.data.map((c) => [c.id, cohortLabel(c)])} />
        <Select label="Progress" value={stage} onChange={(e) => setStage(e.target.value)} placeholder="All progress" options={["Learning", "Ready for approval", "Graduated"]} />
        <Input label="Search" type="search" placeholder="Search student…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Btn tone="soft" disabled={!shown.length} onClick={exportCsv}>Export ↓</Btn>
      </div></Card>
      {learners.error && <Notice bad>{learners.error}</Notice>}
      <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="min-w-0 space-y-6">
          <Card title="Cohort progress">
            {!shown.length ? <Empty>{learners.data ? "No students match." : "Loading…"}</Empty> : <ul className="-mx-3 divide-y divide-line">{shown.map((l) => (
              <li key={l.id}><button type="button" aria-current={l.id === selected} onClick={() => setSelected(l.id)} className={`grid w-full grid-cols-[1fr_auto] items-center gap-4 px-3 py-4 text-left sm:grid-cols-[1.4fr_60px_1fr_auto] ${l.id === selected ? "bg-ice" : "hover:bg-mist"}`}>
                <span className="min-w-0"><span className="block text-sm font-semibold">{l.profiles.full_name}</span><span className="mt-1 block truncate text-[11px] text-muted">{l.profiles.email}</span></span>
                <span className="hidden text-sm sm:block">{done(l)} / {topics.length}</span><span className="hidden sm:block"><Bar done={done(l)} total={topics.length} /></span>
                <Badge tone={{ Learning: "blue", "Ready for approval": "gold", Graduated: "green" }[stageOf(l)] as "blue"}>{stageOf(l)}</Badge>
              </button></li>
            ))}</ul>}
          </Card>
          {current && <Card title={`${current.profiles.full_name} · Completion audit`}><TopicChecklist enrollmentId={current.id} topics={topics} completions={current.topic_completions} locked={Boolean(current.graduated_at)} onChanged={learners.reload} /></Card>}
        </div>
        <Card title="Graduation">
          {!current ? <Empty>Choose a student to review.</Empty> : (
            <div className="space-y-5 text-sm">
              <Badge tone={current.graduated_at ? "green" : complete(current) ? "gold" : "blue"}>{current.graduated_at ? "Approved" : complete(current) ? "Ready for admin review" : "Still learning"}</Badge>
              <p><span className="block text-xs text-muted">To</span><span className="mt-1 block font-medium break-all">{current.profiles.email}</span></p>
              <div className="rounded-md bg-mist p-4 leading-relaxed text-muted"><p>Dear {current.profiles.full_name},</p><p className="mt-3">Congratulations on your graduation from {cohort!.courses.title}, {cohort!.name}.</p><p className="mt-3">You have completed every course topic. May you continue to grow and serve with purpose.</p><p className="mt-3">DOM Institute</p></div>
              <p className={complete(current) ? "text-good" : "text-muted"}>{done(current)} / {topics.length} topics completed</p>
              {current.graduated_at && <p className="text-xs text-muted">Approved {fmtDateTime(current.graduated_at)} · {current.graduation_email_sent_at ? `Email sent ${fmtDateTime(current.graduation_email_sent_at)}` : "Email not sent"}</p>}
              {!current.graduated_at ? <Btn tone="action" className="w-full" disabled={busy || !complete(current)} onClick={() => void approve(current)}>Approve graduation →</Btn>
                : !current.graduation_email_sent_at && <Btn tone="soft" className="w-full" disabled={busy} onClick={() => void resend(current)}>Send graduation email</Btn>}
              {status}
            </div>
          )}
        </Card>
      </div>
    </>
  )
}
