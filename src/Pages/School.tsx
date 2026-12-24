import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import WebsiteForm, { PHONE } from "../components/WebsiteForm"
import type { Values } from "../components/WebsiteForm"
import { Btn, Crumbs, Eyebrow, Heading, Input, Notice, PageHero, Select, TextArea } from "../components/ui"
import type { Option } from "../components/ui"
import { HELP_LINES, intakeState, nextCohort, useCatalogue } from "../lib/catalogue"
import type { CatalogueCourse } from "../lib/catalogue"
import { cleanTitle, plain, slugify, useEntries } from "../lib/contentful"
import type { Titled } from "../lib/contentful"
import { countries } from "../lib/countries"
import { fmtDay, fmtUtcTime, two } from "../lib/format"
import type { Cohort } from "../lib/types"

export const HelpLines = ({ dark }: { dark?: boolean }) => (
  <dl className="space-y-4 text-sm">
    {HELP_LINES.map(([region, number]) => (
      <div key={region} className="grid grid-cols-[80px_1fr]">
        <dt className={dark ? "text-sky-soft" : "text-muted"}>{region}</dt>
        <dd className="font-medium"><a href={`tel:${number.replace(/[^+\d]/g, "")}`} className="hover:underline">{number}</a></dd>
      </div>
    ))}
  </dl>
)

/** Public address of each school, including the site's older links. */
const aliases: Record<string, string> = {
  "school-of-prophets": "prophetic-school", prophets: "prophetic-school", prophetic: "prophetic-school", "prophets-school": "prophetic-school",
  "strategic-planning": "school-of-strategic-planning", strategic: "school-of-strategic-planning", "school-strategic": "school-of-strategic-planning",
  "school-strategic-planning": "school-of-strategic-planning", "strategic-school": "school-of-strategic-planning",
  purpose: "school-of-purpose", "purpose-school": "school-of-purpose", deliverance: "school-of-deliverance", "deliverance-school": "school-of-deliverance",
}

export default function School() {
  const raw = (useParams().slug ?? "").replace(/\.$/, "")
  const slug = aliases[raw] ?? raw
  const catalogue = useCatalogue()
  const { items, error } = useEntries<Titled>("domInstitute")
  const course = catalogue?.find((c) => c.slug === slug)
  const cohort = nextCohort(course)
  const cms = items?.find((i) => slugify(i.fields.title) === slug)

  if (course && cohort) return <CourseDetail course={course} cohort={cohort} />
  if (!catalogue || (!items && !error)) return <div className="wrap py-24"><Notice>Loading this school…</Notice></div>
  const title = course?.title ?? (cms && cleanTitle(cms.fields.title))
  if (!title) return (
    <div className="wrap py-24 text-center"><h1 className="mb-6 font-display text-4xl">We couldn’t find that school.</h1><Btn to="/institute">See all schools</Btn></div>
  )
  return <RegisterInterest slug={slug} title={title} summary={course?.summary || plain(cms?.fields.description)} />
}

function CourseDetail({ course, cohort }: { course: CatalogueCourse; cohort: Cohort }) {
  const state = intakeState(cohort)
  const topics = course.course_topics
  const apply = `/institute/${course.slug}/apply`
  const applyButton = (className: string) =>
    state === "open" ? <Btn to={apply} tone="action" className={className}>Start your application →</Btn>
      : <Notice>{state === "closed" ? "Applications for this cohort have closed." : "Applications have not opened yet."}</Notice>
  return (
    <>
      <PageHero crumb={<Crumbs parent={["DOM Institute", "/institute"]} here={course.title} />} eyebrow={`${cohort.name} · Upcoming`} title={course.title}
        intro={<>{course.summary}<span className="mt-5 block text-sm font-medium text-white">{topics.length} teaching topics / {cohort.delivery_format}</span></>}
        aside={(
          <div className="rounded-lg bg-white p-7 text-navy">
            <Eyebrow>{state === "open" ? "Applications open" : "Application window"}</Eyebrow>
            <p className="mt-4 text-2xl font-semibold leading-snug">Your next chapter starts<br />{fmtDay(cohort.starts_on)}</p>
            {cohort.applications_open_at && cohort.applications_close_at && (
              <>
                <p className="mt-6 text-[10px] font-semibold uppercase text-muted">{cohort.dates_confirmed ? "" : "Proposed "}Application window</p>
                <p className="mt-1.5 font-semibold">{fmtDay(cohort.applications_open_at)} – {fmtDay(cohort.applications_close_at)}</p>
                <p className="mt-1.5 text-xs text-muted">Closes at {fmtUtcTime(cohort.applications_close_at)}{cohort.dates_confirmed ? "" : " · Dates to be confirmed"}</p>
              </>
            )}
            <div className="mt-6">{applyButton("w-full")}</div>
            <p className="mt-4 text-xs text-muted">No account required. Apply using your email.</p>
          </div>
        )} />
      <section className="wrap grid items-start gap-12 py-12 lg:grid-cols-[1fr_370px] lg:gap-20">
        <div>
          <Eyebrow>A strong foundation</Eyebrow>
          <Heading className="mt-2">What you’ll learn</Heading>
          <p className="mt-2 mb-5 text-sm text-muted">Explore the topics in the {cohort.name} curriculum.</p>
          <ol className="divide-y divide-line border-b border-line">
            {topics.map((t) => <li key={t.id} className="flex gap-8 py-5"><span className="text-sm font-semibold text-royal">{two(t.position)}</span><span className="font-medium">{t.title}</span></li>)}
          </ol>
        </div>
        <div className="space-y-7">
          <div className="rounded-lg bg-mist p-7">
            <h2 className="mb-6 text-xl font-semibold">Built around your growth</h2>
            {[["Live teaching", "Join your class through Zoom."], ["Learning resources", "Access teacher notes and recordings."], ["A connected cohort", "Learn alongside fellow believers."]].map(([t, d]) => (
              <div key={t} className="mb-5"><h3 className="text-sm font-semibold">{t}</h3><p className="mt-1.5 text-xs text-muted">{d}</p></div>
            ))}
          </div>
          <div className="rounded-lg border border-line p-7">
            <h2 className="text-xl font-semibold">A question before you apply?</h2>
            <p className="mt-4 mb-5 text-xs text-muted">Speak to our regional registration team.</p>
            <HelpLines />
          </div>
        </div>
      </section>
      <section className="bg-mist">
        <div className="wrap flex flex-wrap items-center justify-between gap-6 py-10">
          <div><Heading>Ready to take the next step?</Heading><p className="mt-2 text-sm text-muted">Apply online and follow your application through a private link.</p></div>
          {applyButton("")}
        </div>
      </section>
    </>
  )
}

type Question = { name: string; label: string; options?: Option[]; required?: boolean; long?: boolean; if?: [string, string] }
const yesNo: Option[] = ["Yes", "No"]
const areas: Option[] = ["Administration Team", "Praise & Worship Team", "Counselling Team", "Men's", "Women's", "Protocol", "Ushering", "Technical, Information Technology & Media Team", "Youth", "Other"]
const offices: Option[] = ["Apostle", "Prophet", "Pastor", "Teacher", "Evangelist", "Other"]
const office: Question[] = [
  { name: "Fivefold office", label: "Which of the Fivefold Office do you operate/desire to operate in?", options: offices },
  { name: "Fivefold office (other)", label: "Please specify ministry", if: ["Fivefold office", "Other"], required: true },
]
const planning: Question[] = [
  { name: "Works with a financial plan or budget", label: "Do you work with a financial plan or budget?", options: yesNo },
  { name: "How often finances are tracked", label: "How often do you track your finances?", options: ["Daily", "Weekly", "Monthly", "Quarterly", "Annually"], if: ["Works with a financial plan or budget", "Yes"] },
  { name: "Has a documented strategic plan", label: "Do you have a documented strategic plan?", options: yesNo },
  { name: "Strategic plan period", label: "What period does it cover?", options: ["1 – 2 Years", "3 – 5 Years", "6 – 10 Years", "10 and Above"], if: ["Has a documented strategic plan", "Yes"] },
  { name: "How often the plan is reviewed", label: "How often do you review it?", options: ["Monthly", "Quarterly", "Half Yearly", "Annually"], if: ["Has a documented strategic plan", "Yes"] },
  { name: "Current occupation", label: "What is your current occupation?", options: ["Student", "Employed", "Entrepreneur", "Other"] },
  { name: "What they would like to achieve", label: "What would you like to achieve?", long: true },
]
const forms: Record<string, { topics: string[]; questions: Question[] }> = {
  "prophetic-school": {
    topics: ["Fundamentals of Prophetic Ministry", "Guidelines into the Prophetic Ministry", "Sharpening your Prophetic gift", "Do's and Don'ts in the Prophetic Ministry", "Developing Higher Spiritual discernment"],
    questions: [
      { name: "Level", label: "Which level are you registering for?", options: ["Level 1", "Level 2", "Level 3"], required: true },
      { name: "Church / ministry", label: "Name of Church/Ministry you attend/support", required: true },
      { name: "Department served in", label: "In which department do you serve?", options: areas },
      { name: "Department (other)", label: "Please specify ministry area", if: ["Department served in", "Other"], required: true },
      ...office,
    ],
  },
  "school-of-strategic-planning": {
    topics: ["Planning your finances", "Linking your purpose to your strategic plan", "Planning your life for maximum results", "Being effective and efficient", "Working hard vs Working smart"],
    questions: planning,
  },
  "school-of-purpose": {
    topics: ["How do I know the purpose of God for my life?", "What was I born to do?", "How can I live a purposeful life?", "How to unleash your gifts and potentials", "How to set aligned and successful goals", "How to keep the flame of your vision alive"],
    questions: planning,
  },
  "school-of-deliverance": {
    topics: ["Understanding demonology", "Overcoming the work of demons and evil spirits", "How to be delivered from demonic oppression", "Permanently breaking the hold of witchcraft", "Maintaining your deliverance"],
    questions: [
      { name: "Heard about the course through", label: "How did you hear about this course?", options: ["Facebook", "Instagram", "WhatsApp", "Friend/Family", "Other"] },
      { name: "Church / ministry", label: "Name of Church/Ministry you attend/support", required: true },
      { name: "Serves in church", label: "Do you currently serve in your church?", options: yesNo, required: true },
      { name: "Department served in", label: "In which department do you serve?", options: areas, if: ["Serves in church", "Yes"], required: true },
      ...office,
      { name: "Expectations", label: "What is your expectation as you join the School of Deliverance?", long: true },
      { name: "Special needs", label: "Do you have any special needs that you would want addressed during the School?", long: true },
    ],
  },
}

function RegisterInterest({ slug, title, summary }: { slug: string; title: string; summary: string }) {
  const { topics, questions } = forms[slug] ?? { topics: [], questions: [{ name: "What they would like to achieve", label: "What would you like to achieve?", long: true }] }
  const [answers, setAnswers] = useState<Values>({})
  const build = ({ first_name, last_name, email, phone, ...data }: Values) => ({
    form_type: "institute_interest" as const, full_name: `${first_name} ${last_name}`, email, phone, subject: title, data,
  })
  return (
    <>
      <PageHero crumb={<Crumbs parent={["DOM Institute", "/institute"]} here={title} />} eyebrow="Register your interest" title={title} intro={summary} />
      <section className="bg-mist">
        <div className="wrap grid items-start gap-8 py-12 lg:grid-cols-[1fr_360px]">
          <div className="card p-6 sm:p-9">
            <h2 className="mb-1 text-2xl font-semibold">Your details</h2>
            <p className="mb-7 text-xs text-muted">Fields marked * are required.</p>
            <WebsiteForm build={build} submitLabel="Register your interest" done="Our institute team has your registration and will contact you with intake details.">
              <Select label="Title" name="Title" options={["Dr.", "Rev.", "Mr.", "Ms."]} placeholder="Select title" required />
              <Select label="Gender" name="Gender" options={["Female", "Male"]} placeholder="Select gender" required />
              <Input label="First name" name="first_name" autoComplete="given-name" maxLength={80} required />
              <Input label="Surname" name="last_name" autoComplete="family-name" maxLength={79} required />
              <Input label="Email address" name="email" type="email" autoComplete="email" maxLength={254} required />
              <Input label="Phone number" name="phone" placeholder="Include your country code" required {...PHONE} />
              <Input label="Date of birth" name="Date of birth" type="date" max={new Date().toISOString().slice(0, 10)} required />
              <Select label="Country" name="Country" options={countries.map(([n]) => n)} placeholder="Select your country" required />
              <Input label="Location (town)" name="Town" maxLength={120} required className="sm:col-span-2" />
              {questions.filter((q) => !q.if || answers[q.if[0]] === q.if[1]).map((q) => {
                const props = { key: q.name, label: q.label, name: q.name, required: q.required, className: q.long ? "sm:col-span-2" : "" }
                const { key, ...rest } = props
                return q.options ? <Select key={key} {...rest} options={q.options} placeholder="Please select one" onChange={(e) => setAnswers((a) => ({ ...a, [q.name]: e.target.value }))} />
                  : q.long ? <TextArea key={key} {...rest} maxLength={3000} /> : <Input key={key} {...rest} maxLength={200} />
              })}
            </WebsiteForm>
          </div>
          <aside className="space-y-6">
            {topics.length > 0 && (
              <div className="card border-t-4 border-gold p-7">
                <h2 className="mb-5 text-xl font-semibold">Topics include</h2>
                <ul className="space-y-3 text-sm text-muted">{topics.map((t) => <li key={t} className="flex gap-3"><span className="text-gold" aria-hidden="true">—</span>{t}</li>)}</ul>
              </div>
            )}
            <div className="rounded-lg bg-navy p-7 text-white"><h2 className="mb-5 text-xl font-semibold">To register, contact</h2><HelpLines dark /></div>
            <Link to="/institute" className="block text-sm font-semibold text-royal hover:underline">← All schools</Link>
          </aside>
        </div>
      </section>
    </>
  )
}
