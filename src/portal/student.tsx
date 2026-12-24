import { useState } from "react"
import { ArrowDown, ArrowUpRight, Check, Play } from "lucide-react"
import { Link, useParams } from "react-router-dom"
import { Btn } from "../components/ui"
import { fmtDate, fmtDateTime, fmtDay, fmtSize, two } from "../lib/format"
import { supabase, unwrap } from "../lib/supabase"
import type { ApplicationStatus, ClassSession, CohortWithCourse, Completion, Enrollment, Resource, Topic } from "../lib/types"
import { useProfile } from "./auth"
import { AnnouncementList, loadAnnouncements } from "./common"
import { Badge, Bar, COHORT_COLUMNS, Card, Empty, PageTitle, Stat, State, applicationLabels, openResource, sortTopics, useAction, useLoad } from "./shared"

type Course = Enrollment & { cohorts: CohortWithCourse; topic_completions: Completion[] }
const loadCourses = async () => {
  const rows = unwrap(await supabase.from("enrollments").select(`*, topic_completions(*), cohorts(${COHORT_COLUMNS})`).order("enrolled_at", { ascending: false })) as Course[]
  rows.forEach((r) => sortTopics(r.cohorts))
  return rows
}
const isDone = (c: Course, t: Topic) => c.topic_completions.some((x) => x.topic_id === t.id)
const nextTopic = (c: Course) => c.cohorts.courses.course_topics.find((t) => !isDone(c, t))

const ResourceRow = ({ r, onOpen }: { r: Resource; onOpen: () => void }) => (
  <li className="border-b border-line last:border-0">
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-4 py-4 text-left hover:bg-mist">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-mist text-[9px] font-bold text-royal">{r.kind === "recording" ? "PLAY" : r.file_path?.endsWith(".docx") ? "DOCX" : "PDF"}</span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{r.title}</span>
        <span className="mt-1.5 block text-[11px] text-muted">{[r.kind === "recording" ? "Class recording" : "Lesson notes", fmtSize(r.file_size), r.published_at && `Added ${fmtDate(r.published_at)}`].filter(Boolean).join(" · ")}</span></span>
      {r.kind === "recording" ? <ArrowUpRight className="text-royal" aria-label="Opens in a new tab" /> : <ArrowDown className="text-royal" aria-label="Download" />}
    </button>
  </li>
)

export function StudentDashboard() {
  const me = useProfile()
  const { data, error } = useLoad(async () => {
    const [courses, sessions, resources] = await Promise.all([
      loadCourses(),
      supabase.from("class_sessions").select("*").gte("ends_at", new Date().toISOString()).order("starts_at").limit(1),
      supabase.from("resources").select("*").order("published_at", { ascending: false }).limit(3),
    ])
    return { courses, session: (unwrap(sessions) as ClassSession[])[0], resources: unwrap(resources) as Resource[] }
  })
  const { run, status } = useAction()
  if (!data) return <State error={error} />
  const { courses, session, resources } = data
  const main = courses.find((c) => !c.graduated_at) ?? courses[0]
  const topics = main?.cohorts.courses.course_topics ?? []
  const done = main ? topics.filter((t) => isDone(main, t)).length : 0
  const up = main && nextTopic(main)
  return (
    <>
      <PageTitle eyebrow={new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} title={`Welcome back, ${me.full_name.split(" ")[0]}.`} text="Make space for your growth. Here’s where you left off." />
      {status}
      {!main ? <Empty>You are not enrolled on a course yet. Admissions will add you once your place is confirmed.</Empty> : (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            <Stat label="Enrolled courses" value={two(courses.length)} />
            <Stat label="Topics completed" value={`${two(done)} / ${two(topics.length)}`} note={main.cohorts.courses.title} />
            <Stat label="Latest resources" value={two(resources.length)} note="Added by your teacher" />
          </div>
          <div className="grid gap-6 xl:grid-cols-[1.95fr_1fr]">
            <section className="rounded-[9px] bg-royal p-6 text-white">
              <span className="rounded bg-white px-2.5 py-1.5 text-[10px] font-semibold uppercase text-royal">{main.cohorts.name} · {main.graduated_at ? "Graduated" : "Enrolled"}</span>
              <h2 className="mt-7 font-display text-[33px] leading-snug">{main.cohorts.courses.title}</h2>
              <p className="mt-3 mb-8 text-[15px] text-sky-soft">{main.graduated_at ? `Graduated ${fmtDate(main.graduated_at)}. Congratulations!` : up ? `Up next: ${up.title}` : "Every topic is complete. Graduation approval comes next."}</p>
              <div className="flex flex-wrap items-center justify-between gap-6">
                <div className="min-w-48 flex-1"><Bar done={done} total={topics.length} dark /><p className="mt-3 text-[11px] text-sky-soft">{done} of {topics.length} topics complete</p></div>
                <Btn to={`/portal/courses/${main.cohort_id}`} tone="light">Continue learning →</Btn>
              </div>
            </section>
            <section className="card flex flex-col p-6">
              <span className="self-start rounded bg-warn-soft px-2.5 py-1.5 text-[10px] font-semibold text-warn">NEXT LIVE CLASS</span>
              {session ? <><h2 className="mt-5 text-2xl font-semibold leading-snug">{session.title}</h2><p className="mt-3 mb-6 text-[13px] text-muted">{fmtDateTime(session.starts_at)}</p>
                {session.join_url ? <Btn to={session.join_url} className="mt-auto">Join Zoom class ↗</Btn> : <p className="mt-auto text-xs text-muted">Your teacher will add the Zoom link here.</p>}</>
                : <p className="mt-6 text-sm text-muted">No class is scheduled yet. New dates will appear here.</p>}
            </section>
          </div>
          <Card title="Latest resources" action={<Link to={`/portal/courses/${main.cohort_id}`} className="text-xs font-semibold text-royal hover:underline">View all →</Link>}>
            {resources.length ? <ul>{resources.map((r) => <ResourceRow key={r.id} r={r} onOpen={() => void run(() => openResource(r))} />)}</ul> : <Empty>Notes and recordings will appear here when your teacher publishes them.</Empty>}
          </Card>
        </div>
      )}
      <p className="mt-9 text-xs text-muted">Learning is a journey. Need a hand? <Link to="/portal/support" className="text-royal underline underline-offset-2">Contact student support</Link></p>
    </>
  )
}

export function StudentCourses() {
  const { data, error } = useLoad(loadCourses)
  return (
    <>
      <PageTitle eyebrow="My courses" title="Your learning journey." text="Every course you are enrolled on." />
      {!data ? <State error={error} /> : !data.length ? <Empty>You are not enrolled on a course yet.</Empty> : (
        <div className="grid gap-6 lg:grid-cols-2">{data.map((c) => {
          const topics = c.cohorts.courses.course_topics, done = topics.filter((t) => isDone(c, t)).length
          return (
            <Card key={c.id} title={c.cohorts.courses.title} action={c.graduated_at ? <Badge tone="green">Graduated</Badge> : <Badge>In progress</Badge>}>
              <p className="mb-6 text-sm text-muted">{[c.cohorts.name, c.cohorts.teacher_name, `Starts ${fmtDay(c.cohorts.starts_on)}`].filter(Boolean).join(" · ")}</p>
              <Bar done={done} total={topics.length} /><p className="mt-3 mb-6 text-xs text-muted">{done} of {topics.length} topics complete</p>
              <Btn to={`/portal/courses/${c.cohort_id}`} tone="action">Open classroom →</Btn>
            </Card>
          )
        })}</div>
      )}
    </>
  )
}

export function Classroom() {
  const { cohortId = "" } = useParams()
  const { data, error } = useLoad(async () => {
    const [courses, resources, sessions, announcements] = await Promise.all([
      loadCourses(),
      supabase.from("resources").select("*").eq("cohort_id", cohortId).order("published_at", { ascending: false }),
      supabase.from("class_sessions").select("*").eq("cohort_id", cohortId).order("starts_at"),
      loadAnnouncements(cohortId),
    ])
    return { course: courses.find((c) => c.cohort_id === cohortId), resources: unwrap(resources) as Resource[], sessions: unwrap(sessions) as ClassSession[], announcements }
  }, cohortId)
  const [chosen, setChosen] = useState("")
  const [tab, setTab] = useState<"resources" | "announcements">("resources")
  const { run, status } = useAction()
  if (!data) return <State error={error} />
  const { course, resources, sessions, announcements } = data
  if (!course) return <Empty>This classroom is only open to its enrolled students.</Empty>
  const topics = course.cohorts.courses.course_topics
  const topic = topics.find((t) => t.id === chosen) ?? nextTopic(course) ?? topics[topics.length - 1]
  if (!topic) return <Empty>Topics for this course have not been added yet.</Empty>
  const done = topics.filter((t) => isDone(course, t)).length
  const mine = resources.filter((r) => r.topic_id === topic.id || r.topic_id === null)
  const recording = mine.find((r) => r.kind === "recording" && r.topic_id === topic.id)
  const session = sessions.filter((s) => s.topic_id === topic.id).at(-1)
  const next = topics[topics.indexOf(topic) + 1]
  const open = (r: Resource) => void run(() => openResource(r))
  return (
    <>
      <Link to="/portal/courses" className="text-[13px] font-medium text-royal hover:underline">← All my courses</Link>
      <h1 className="mt-4 text-[26px] font-semibold sm:text-[32px]">{course.cohorts.courses.title}</h1>
      <p className="mt-2 mb-8 text-sm text-muted">{[course.cohorts.name, course.cohorts.teacher_name, "Enrolled student"].filter(Boolean).join(" · ")}</p>
      <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="min-w-0">
          <section className="overflow-hidden rounded-[9px] bg-navy text-white">
            <div className="flex items-center justify-between gap-6 p-7">
              <div>
                <p className="text-[10px] font-semibold text-gold">DOM INSTITUTE / LESSON {two(topic.position)}</p>
                <p className="mt-9 font-display text-[32px] leading-snug sm:text-[40px]">{topic.title}</p>
                <p className="mt-9 text-[13px] text-sky-soft">{session ? `Class · ${fmtDateTime(session.starts_at)}` : "Class date to be announced"}</p>
              </div>
              {recording && <button type="button" onClick={() => open(recording)} aria-label="Open the class recording" className="flex h-[70px] w-[70px] shrink-0 items-center justify-center rounded-full bg-white text-royal hover:bg-ice"><Play className="ml-1 fill-current" /></button>}
            </div>
            <p className="bg-navy-soft px-7 py-2.5 text-[11px]">{recording ? "Recording opens in a secure external player ↗" : "A recording will appear here if your teacher adds one."}</p>
          </section>
          <h2 className="mt-7 text-[23px] font-semibold">{topic.title}</h2>
          <p className={`mt-2 text-xs font-medium ${isDone(course, topic) ? "text-good" : "text-muted"}`}>Lesson {two(topic.position)} · {isDone(course, topic) ? "Completed ✓" : "Not completed yet"}</p>
          {topic.description && <p className="mt-5 leading-relaxed whitespace-pre-line text-muted">{topic.description}</p>}
          <div role="tablist" className="mt-8 mb-6 flex gap-8 border-b border-line">
            {([["resources", "Lesson resources"], ["announcements", "Class announcements"]] as const).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`-mb-px border-b-2 pb-4 text-[13px] ${tab === id ? "border-action font-semibold text-royal" : "border-transparent text-muted"}`}>{label}</button>
            ))}
          </div>
          <div className="card px-5 py-2">
            {tab === "announcements" ? <div className="py-3"><AnnouncementList items={announcements} /></div>
              : mine.length ? <ul>{mine.map((r) => <ResourceRow key={r.id} r={r} onOpen={() => open(r)} />)}</ul> : <div className="py-3"><Empty>Nothing has been published for this lesson yet.</Empty></div>}
          </div>
          {status}
          <div className="mt-6 flex flex-wrap justify-between gap-4">
            {session?.join_url && Date.parse(session.ends_at) > Date.now() ? <Btn to={session.join_url} tone="action">Join Zoom class ↗</Btn> : <span />}
            {next && <Btn tone="light" onClick={() => setChosen(next.id)}>Next topic →</Btn>}
          </div>
          <p className="mt-8 text-xs text-muted">Resources are available only to students enrolled in this cohort.</p>
        </div>
        <Card title="Your course journey">
          <p className="mb-4 text-xs text-muted">{done} of {topics.length} topics complete</p>
          <Bar done={done} total={topics.length} />
          <ol className="mt-5 -mx-3">
            {topics.map((t) => {
              const finished = isDone(course, t), when = sessions.find((s) => s.topic_id === t.id && Date.parse(s.ends_at) > Date.now())
              return (
                <li key={t.id}><button type="button" onClick={() => setChosen(t.id)} aria-current={t === topic ? "step" : undefined} className={`flex w-full gap-4 rounded-md px-3 py-3.5 text-left ${t === topic ? "bg-ice font-semibold text-royal" : "hover:bg-mist"}`}>
                  <span className="w-5 shrink-0 text-xs font-semibold text-muted">{finished ? <Check size={15} className="text-good" aria-label="Completed" /> : two(t.position)}</span>
                  <span className="text-[13px] leading-snug">{t.title}<span className="mt-2 block text-[11px] font-normal text-muted">{finished ? "Completed" : when ? `Live ${fmtDateTime(when.starts_at)}` : "Upcoming topic"}</span></span>
                </button></li>
              )
            })}
          </ol>
        </Card>
      </div>
    </>
  )
}

interface MyApplication { application_no: string; status: ApplicationStatus; course_title: string; cohort_name: string; submitted_at: string; responded_at: string | null; enrolled_at: string }
export function MyApplications() {
  const { data, error } = useLoad(async () => unwrap(await supabase.rpc("my_applications")) as MyApplication[])
  return (
    <>
      <PageTitle eyebrow="My applications" title="How you got here." text="The applications behind your enrolments." />
      {!data ? <State error={error} /> : !data.length ? <Empty>There are no applications linked to your account.</Empty> : (
        <div className="grid gap-6 lg:grid-cols-2">{data.map((a) => (
          <Card key={a.application_no} title={a.course_title} action={<Badge tone={applicationLabels[a.status][1]}>{applicationLabels[a.status][0]}</Badge>}>
            <p className="text-xs text-muted">{a.cohort_name} · Application {a.application_no}</p>
            <ul className="mt-5 space-y-2 text-sm text-muted"><li>Submitted {fmtDate(a.submitted_at)}</li>{a.responded_at && <li>Offer accepted {fmtDate(a.responded_at)}</li>}<li>Portal access issued {fmtDate(a.enrolled_at)}</li></ul>
          </Card>
        ))}</div>
      )}
    </>
  )
}

export function StudentMessages() {
  const { data, error } = useLoad(() => loadAnnouncements())
  return (
    <>
      <PageTitle eyebrow="Messages" title="From your teachers." text="Announcements for the classes you are enrolled on." />
      {!data ? <State error={error} /> : <Card><AnnouncementList items={data} /></Card>}
    </>
  )
}
