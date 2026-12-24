import { useRef, useState } from "react"
import type { FormEvent } from "react"
import { Link, useParams } from "react-router-dom"
import { Btn, Input, Notice, Select, TextArea } from "../components/ui"
import { fmtDate, fmtDateTime, fmtDay, fmtSize, two } from "../lib/format"
import { supabase, unwrap } from "../lib/supabase"
import type { ClassSession, CohortWithCourse, Completion, Enrollment, Profile, Resource } from "../lib/types"
import { useProfile } from "./auth"
import { AnnouncementList, TopicChecklist, loadAnnouncements } from "./common"
import { Badge, Bar, Card, Empty, PageTitle, Stat, State, cohortLabel, formValues, loadCohorts, openResource, useAction, useLoad } from "./shared"

export type Learner = Enrollment & { profiles: Pick<Profile, "full_name" | "email">; topic_completions: Completion[] }
export const loadLearners = async (cohortIds: string[]) => cohortIds.length ? unwrap(await supabase.from("enrollments")
  .select("*, topic_completions(*), profiles!enrollments_student_id_fkey(full_name, email)").in("cohort_id", cohortIds).eq("status", "active").order("enrolled_at")) as Learner[] : []

const useMyCohorts = () => { const me = useProfile(); return useLoad(() => loadCohorts(me.id)) }

export function TeacherOverview() {
  const me = useProfile()
  const { data, error } = useLoad(async () => {
    const cohorts = await loadCohorts(me.id)
    const [learners, sessions] = await Promise.all([loadLearners(cohorts.map((c) => c.id)),
      supabase.from("class_sessions").select("*").gte("ends_at", new Date().toISOString()).order("starts_at").limit(1)])
    return { cohorts, learners, session: (unwrap(sessions) as ClassSession[])[0] }
  })
  if (!data) return <State error={error} />
  return (
    <>
      <PageTitle eyebrow="Teacher overview" title={`Welcome, ${me.full_name.split(" ")[0]}.`} text="Your assigned classes at a glance." />
      <div className="mb-6 grid gap-6 md:grid-cols-3">
        <Stat label="Assigned classes" value={two(data.cohorts.length)} />
        <Stat label="Enrolled learners" value={two(data.learners.length)} />
        <Stat label="Next live class" value={data.session ? fmtDate(data.session.starts_at) : "—"} note={data.session?.title ?? "None scheduled"} />
      </div>
      <Classes cohorts={data.cohorts} />
    </>
  )
}
const Classes = ({ cohorts }: { cohorts: CohortWithCourse[] }) => !cohorts.length ? <Empty>No classes are assigned to you yet. An administrator assigns teachers to cohorts.</Empty> : (
  <div className="grid gap-6 lg:grid-cols-2">{cohorts.map((c) => (
    <Card key={c.id} title={c.courses.title}><p className="mb-6 text-sm text-muted">{c.name} · Starts {fmtDay(c.starts_on)} · {c.delivery_format}</p><Btn to={`/portal/classes/${c.id}`} tone="action">Open class →</Btn></Card>
  ))}</div>
)
export function TeacherClasses() {
  const { data, error } = useMyCohorts()
  return <><PageTitle eyebrow="My assigned classes" title="Equip your learners." text="Choose a class to manage its resources and announcements." />{data ? <Classes cohorts={data} /> : <State error={error} />}</>
}

export function TeacherClass() {
  const { cohortId = "" } = useParams()
  const me = useProfile()
  const { data, error, reload } = useLoad(async () => {
    const cohort = (await loadCohorts(me.id)).find((c) => c.id === cohortId)
    if (!cohort) return null
    const [learners, sessions, resources, announcements] = await Promise.all([loadLearners([cohortId]),
      supabase.from("class_sessions").select("*").eq("cohort_id", cohortId).gte("ends_at", new Date().toISOString()).order("starts_at").limit(1),
      supabase.from("resources").select("*").eq("cohort_id", cohortId).eq("status", "published").order("published_at", { ascending: false }).limit(4), loadAnnouncements(cohortId)])
    return { cohort, learners, session: (unwrap(sessions) as ClassSession[])[0], recent: unwrap(resources) as Resource[], announcements }
  }, cohortId)
  if (data === undefined) return <State error={error} />
  if (!data) return <Empty>This class is not assigned to you.</Empty>
  const { cohort, learners, session, recent, announcements } = data
  return (
    <>
      <PageTitle eyebrow="My assigned classes" title="Equip your learners." text="Manage teaching resources and announcements for your class." />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-5 rounded-lg bg-navy p-6 text-white">
        <div><h2 className="text-2xl font-semibold">{cohort.courses.title}</h2><p className="mt-3 text-[13px] text-sky-soft">{cohort.name} · Starts {fmtDay(cohort.starts_on)} · {cohort.delivery_format}</p></div>
        <Link to="/portal/students" className="pr-10 hover:underline"><span className="block text-3xl font-semibold">{learners.length}</span><span className="mt-1 block text-xs text-sky-soft">Enrolled learners</span></Link>
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="min-w-0 space-y-6">
          <ResourceForm cohort={cohort} onSaved={reload} />
          <Announce cohort={cohort} onSent={reload} />
          <Card title="Class announcements"><AnnouncementList items={announcements} /></Card>
        </div>
        <div className="space-y-6">
          <Card title="Next live class">
            {session ? <><p className="text-2xl font-semibold leading-snug">{session.title}</p><p className="mt-4 mb-6 text-[13px] text-muted">{fmtDateTime(session.starts_at)}</p></> : <p className="mb-6 text-sm text-muted">Nothing is scheduled yet.</p>}
            <Btn to="/portal/schedule" className="w-full">Manage Zoom session →</Btn>
          </Card>
          <Card title="Recently published" action={<Link to="/portal/resources" className="text-xs font-semibold text-royal hover:underline">All →</Link>}>
            {recent.length ? <ul className="space-y-6">{recent.map((r) => <li key={r.id}><p className="text-sm font-medium">{r.title}</p><p className="mt-1.5 text-xs text-muted">{r.kind === "notes" ? "Lesson notes" : "Recording link"} · {fmtDate(r.published_at!)}</p></li>)}</ul> : <Empty>Nothing published yet.</Empty>}
          </Card>
          <div className="rounded-lg bg-ice p-5"><p className="text-[13px] font-semibold text-royal">Your workspace, protected</p><p className="mt-3 text-[13px] leading-relaxed text-muted">You can manage content for assigned classes only. Admissions and role changes stay with the institute administrator.</p></div>
        </div>
      </div>
    </>
  )
}

const TYPES: Record<string, string> = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }
const MAX = 20 * 1024 * 1024

export function ResourceForm({ cohort, onSaved }: { cohort: CohortWithCourse; onSaved: () => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null)
  const [over, setOver] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const { busy, run, setMessage, status } = useAction()
  const extension = (f: File) => f.name.split(".").pop()?.toLowerCase() ?? ""

  const choose = (f: File | undefined) => {
    if (!f) return
    const problem = !(extension(f) in TYPES) ? "Lesson notes must be a PDF or DOCX file." : f.size > MAX ? "That file is larger than 20 MB." : ""
    setMessage(problem ? { text: problem, bad: true } : null)
    if (!problem) setFile(f)
  }
  const save = (e: FormEvent<HTMLFormElement>) => {
    const v = formValues(e)
    const form = e.currentTarget
    const publish = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("data-intent") === "publish"
    void run(async () => {
      if (!file && !v.url) throw new Error("Add lesson notes, a recording link, or both.")
      const topic = cohort.courses.course_topics.find((t) => t.id === v.topic_id)
      const base = { cohort_id: cohort.id, topic_id: topic?.id ?? null, status: publish ? "published" : "draft" }
      const title = v.title || (topic ? `Lesson ${two(topic.position)} · ${topic.title}` : cohort.courses.title)
      const rows: object[] = []
      let path = ""
      if (file) {
        path = `${cohort.id}/${crypto.randomUUID()}.${extension(file)}`
        unwrap(await supabase.storage.from("course-resources").upload(path, file, { contentType: TYPES[extension(file)] }))
        rows.push({ ...base, kind: "notes", title, file_path: path, file_size: file.size, url: null })
      }
      if (v.url) rows.push({ ...base, kind: "recording", title: file ? `${title} (recording)` : title, file_path: null, file_size: null, url: v.url })
      const { error } = await supabase.from("resources").insert(rows)
      if (error) {
        if (path) await supabase.storage.from("course-resources").remove([path])
        throw new Error(error.message)
      }
      form.reset()
      setFile(null)
      await onSaved()
      return publish ? "Published. Enrolled students can see it now." : "Saved as a draft. Students cannot see it yet."
    })
  }
  return (
    <Card title="Add a class resource">
      <form onSubmit={save} className="space-y-6">
        <Select label="Course topic" name="topic_id" placeholder="Whole course" options={cohort.courses.course_topics.map((t) => [t.id, `${two(t.position)} · ${t.title}`])} />
        <Input label="Title (optional)" name="title" maxLength={180} placeholder="Uses the topic name if left empty" />
        <div>
          <p className="mb-2 text-[13px] font-semibold">Lesson notes</p>
          <button type="button" onClick={() => picker.current?.click()} onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); choose(e.dataTransfer.files[0]) }} className={`w-full rounded-md border border-dashed border-royal/40 p-5 text-left ${over ? "bg-ice" : "bg-mist hover:bg-ice"}`}>
            <span className="block text-sm font-semibold text-royal">↑ Upload lesson notes</span><span className="mt-3 block text-[11px] text-muted">Drop a file here or browse · PDF, DOCX · Up to 20 MB</span>
          </button>
          <input ref={picker} type="file" accept=".pdf,.docx" className="hidden" aria-label="Lesson notes file" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = "" }} />
          {file && <div className="mt-3 flex items-center justify-between gap-4 rounded-md border border-line px-4 py-3 text-xs"><span className="min-w-0"><span className="block font-semibold break-all">{file.name}</span><span className="text-muted">{fmtSize(file.size)}</span></span><button type="button" className="font-semibold text-bad" onClick={() => setFile(null)}>Remove</button></div>}
        </div>
        <Input label="Zoom recording link (optional)" name="url" type="url" pattern="https://.*" maxLength={1000} placeholder="Paste the secure Zoom recording URL" hint="Use an authenticated recording link; never include the meeting password." />
        <p className="text-xs text-muted">Visible to: <strong className="font-semibold text-navy">enrolled students in {cohort.name} only</strong></p>
        {status}
        <div className="flex flex-wrap justify-between gap-4 border-t border-line pt-5">
          <button type="submit" data-intent="draft" disabled={busy} className="min-h-12 rounded-md bg-mist px-5 text-sm font-semibold hover:bg-ice">Save draft</button>
          <button type="submit" data-intent="publish" disabled={busy} className="min-h-12 rounded-md bg-action px-5 text-sm font-semibold text-white hover:bg-royal">{busy ? "Saving…" : "Publish resource →"}</button>
        </div>
      </form>
    </Card>
  )
}

function Announce({ cohort, onSent }: { cohort: CohortWithCourse; onSent: () => Promise<void> }) {
  const { busy, run, status } = useAction()
  const send = (e: FormEvent<HTMLFormElement>) => {
    const v = formValues(e)
    const form = e.currentTarget
    void run(async () => {
      unwrap(await supabase.from("announcements").insert({ cohort_id: cohort.id, title: v.title, body: v.body }))
      form.reset()
      await onSent()
      return "Posted to your class."
    })
  }
  return (
    <Card title="Post an announcement"><form onSubmit={send} className="space-y-5">
      <Input label="Title" name="title" maxLength={200} required /><TextArea label="Message" name="body" maxLength={4000} rows={4} required />{status}
      <Btn type="submit" tone="action" disabled={busy}>Post to class →</Btn>
    </form></Card>
  )
}

export function TeacherResources() {
  const { data, error, reload } = useLoad(async () => unwrap(await supabase.from("resources").select("*, cohorts(name, courses(title))").order("created_at", { ascending: false })) as (Resource & { cohorts: { name: string; courses: { title: string } } })[])
  const { busy, run, status } = useAction()
  const toggle = (r: Resource) => run(async () => { unwrap(await supabase.from("resources").update({ status: r.status === "draft" ? "published" : "draft" }).eq("id", r.id)); await reload() })
  const remove = (r: Resource) => confirm(`Delete “${r.title}”? Students will lose access and the file cannot be recovered.`) && run(async () => {
    unwrap(await supabase.from("resources").delete().eq("id", r.id))
    if (r.file_path) unwrap(await supabase.storage.from("course-resources").remove([r.file_path]))
    await reload()
    return "Resource deleted."
  })
  return (
    <>
      <PageTitle eyebrow="Learning resources" title="Notes and recordings." text="Everything you have added for your classes."><Btn to="/portal/classes" tone="action">+ Add a resource</Btn></PageTitle>
      {status && <div className="mb-5">{status}</div>}
      {!data ? <State error={error} /> : !data.length ? <Empty>You have not added any resources yet.</Empty> : (
        <Card><ul className="divide-y divide-line">{data.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
            <div className="min-w-0"><p className="text-sm font-semibold">{r.title}</p><p className="mt-1.5 text-xs text-muted">{[r.kind === "notes" ? "Lesson notes" : "Recording", fmtSize(r.file_size), r.cohorts.courses.title, r.cohorts.name].filter(Boolean).join(" · ")}</p></div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={r.status === "published" ? "green" : "gold"}>{r.status === "published" ? "Published" : "Draft"}</Badge>
              <Btn tone="soft" onClick={() => void run(() => openResource(r))}>Open</Btn>
              <Btn tone="soft" disabled={busy} onClick={() => void toggle(r)}>{r.status === "draft" ? "Publish" : "Unpublish"}</Btn>
              <Btn tone="danger" disabled={busy} onClick={() => void remove(r)}>Delete</Btn>
            </div>
          </li>
        ))}</ul></Card>
      )}
    </>
  )
}

export function TeacherStudents() {
  const cohorts = useMyCohorts()
  const [picked, setPicked] = useState("")
  const [open, setOpen] = useState("")
  const cohort = cohorts.data?.find((c) => c.id === picked) ?? cohorts.data?.[0]
  const learners = useLoad(async () => loadLearners(cohort ? [cohort.id] : []), cohort?.id)
  if (!cohorts.data) return <State error={cohorts.error} />
  const topics = cohort?.courses.course_topics ?? []
  return (
    <>
      <PageTitle eyebrow="Students" title="Guide every learner." text="Open a student to record the topics they have completed." />
      {!cohort ? <Empty>No classes are assigned to you yet.</Empty> : (
        <div className="space-y-6">
          {cohorts.data.length > 1 && <Select label="Class" value={cohort.id} onChange={(e) => setPicked(e.target.value)} options={cohorts.data.map((c) => [c.id, cohortLabel(c)])} className="max-w-md" />}
          {learners.error && <Notice bad>{learners.error}</Notice>}
          <Card title={cohortLabel(cohort)}>
            {!learners.data?.length ? <Empty>{learners.data ? "No students are enrolled yet." : "Loading…"}</Empty> : <ul className="divide-y divide-line">{learners.data.map((l) => (
              <li key={l.id} className="py-4 first:pt-0">
                <button type="button" aria-expanded={open === l.id} onClick={() => setOpen(open === l.id ? "" : l.id)} className="grid w-full items-center gap-4 text-left sm:grid-cols-[1.4fr_1fr_100px]">
                  <span className="min-w-0"><span className="block text-sm font-semibold">{l.profiles.full_name}</span><span className="mt-1 block text-xs break-all text-muted">{l.profiles.email}</span></span>
                  <span><Bar done={l.topic_completions.length} total={topics.length} /><span className="mt-2 block text-xs text-muted">{l.topic_completions.length} / {topics.length} topics</span></span>
                  <span className="text-xs font-semibold text-royal">{l.graduated_at ? "Graduated" : open === l.id ? "Close" : "Mark progress"}</span>
                </button>
                {open === l.id && <div className="mt-5 rounded-lg bg-mist p-5"><TopicChecklist enrollmentId={l.id} topics={topics} completions={l.topic_completions} locked={Boolean(l.graduated_at)} onChanged={learners.reload} /></div>}
              </li>
            ))}</ul>}
          </Card>
        </div>
      )}
    </>
  )
}
