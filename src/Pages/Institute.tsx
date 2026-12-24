import { Link } from "react-router-dom"
import { Accent, Btn, CallToAction, CmsState, Crumbs, Eyebrow, Heading, PageHero, Photo } from "../components/ui"
import { nextCohort, useCatalogue } from "../lib/catalogue"
import { cleanTitle, plain, slugify, useEntries } from "../lib/contentful"
import type { Titled } from "../lib/contentful"
import { fmtDay, fmtWeekday, two } from "../lib/format"

export default function Institute() {
  const { items, error } = useEntries<Titled>("domInstitute")
  const study = useEntries<Titled>("department").items?.find((d) => /Bible Study/.test(d.fields.title))
  const catalogue = useCatalogue() ?? []
  const cms = (items ?? []).map((s) => ({ slug: slugify(s.fields.title), title: cleanTitle(s.fields.title), summary: plain(s.fields.description) }))
  // Courses created in the admin portal appear even before they have a Contentful entry.
  const schools = [...cms, ...catalogue.filter((c) => !cms.some((s) => s.slug === c.slug))]
    .map((s) => { const course = catalogue.find((c) => c.slug === s.slug); return { ...s, title: course?.title ?? s.title, cohort: nextCohort(course) } })
    .sort((a, b) => Number(Boolean(b.cohort)) - Number(Boolean(a.cohort)))
  const featured = schools.find((s) => s.cohort)
  const cohortName = featured?.cohort?.name

  return (
    <>
      <PageHero crumb={<Crumbs here="DOM Institute" />} eyebrow="Grow in knowledge. Walk in purpose." title={<>Be equipped.<br />Live your calling.</>}
        intro="Biblical learning and practical leadership development to equip you for your spiritual journey."
        aside={study && (
          <figure>
            <Photo asset={study.fields.image} width={900} alt="Believers studying the Bible together" eager />
            <figcaption className="rounded-md bg-white px-5 py-3 text-sm font-semibold text-navy">Faith is the foundation. Growth is the journey.</figcaption>
          </figure>
        )}>
        <Btn to="#schools" tone="gold">Explore our schools ↓</Btn>
      </PageHero>
      <section id="schools" className="wrap scroll-mt-24 py-12">
        <Eyebrow>Our educational programs</Eyebrow>
        <Heading className="mt-2 mb-8">Space to discover your calling.</Heading>
        {!items && <CmsState error={error} what="our schools" />}
        <div className="grid gap-6 lg:grid-cols-2">
          {schools.map((s, i) => (
            <Link key={s.slug} to={`/institute/${s.slug}`} className={`flex flex-col rounded-lg border p-6 ${s.cohort ? "border-royal bg-royal text-white hover:bg-navy" : "border-line hover:shadow-md"}`}>
              <span className={`text-xs font-semibold ${s.cohort ? "text-gold" : "text-royal"}`}>{two(i + 1)}</span>
              <span className="mt-4 font-display text-[28px]">{s.title}</span>
              <span className={`mt-3 mb-6 max-w-lg text-sm leading-relaxed ${s.cohort ? "text-sky-soft" : "text-muted"}`}>{s.summary}</span>
              <span className={`mt-auto text-xs ${s.cohort ? "text-gold" : "text-muted"}`}>{s.cohort ? `${s.cohort.name} · Starts ${fmtDay(s.cohort.starts_on)}` : "New intake dates to be announced"}</span>
              <span className={`mt-4 self-start rounded-md px-5 py-3 text-sm font-semibold ${s.cohort ? "bg-gold text-navy" : "bg-action text-white"}`}>{s.cohort ? "View course & apply →" : "Register your interest →"}</span>
            </Link>
          ))}
        </div>
        <p className="mt-6 text-xs text-muted">Course-specific application periods are shown on each intake page. Unannounced intakes accept interest only.</p>
      </section>
      <section className="bg-mist">
        <div className="wrap py-12">
          <Eyebrow>The {cohortName ?? "Institute"} experience</Eyebrow>
          <Heading className="mt-2 mb-8">Learning that stays with you.</Heading>
          <div className="grid gap-8 md:grid-cols-3">
            {[["Live online teaching", "Join classes through Zoom, wherever you are."], ["Your own student portal", "Find your enrolled courses and learning resources in one place."], ["Resources for reflection", "Revisit teacher notes and recording links as your learning continues."]].map(([t, d]) => (
              <div key={t}><Accent /><h3 className="text-lg font-semibold">{t}</h3><p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">{d}</p></div>
            ))}
          </div>
        </div>
      </section>
      <section className="wrap py-12">
        <Eyebrow>Your path to enrollment</Eyebrow>
        <Heading className="mt-2 mb-8">A clear next step, at every stage.</Heading>
        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {[["Find your course", "Explore the curriculum and intake dates."], ["Apply without an account", "Use your email; no portal login needed."], ["Review & accept your offer", "Respond through your private application link."], ["Receive portal credentials", "Issued by admissions after offer acceptance."]].map(([t, d], i) => (
            <li key={t}><span className="text-xs font-semibold text-royal">{two(i + 1)}</span><h3 className="mt-3 text-lg font-semibold">{t}</h3><p className="mt-2 text-sm text-muted">{d}</p></li>
          ))}
        </ol>
      </section>
      <section className="bg-mist">
        <div className="wrap grid gap-10 py-12 lg:grid-cols-[1fr_1.7fr]">
          <div><Heading>Before you begin</Heading><p className="mt-4 text-muted">A few helpful things to know.<br />For anything else, <Link to="/contact" className="text-royal underline underline-offset-2">our team is here</Link>.</p></div>
          <dl className="divide-y divide-line">
            {[["When can I apply?", "Check the intake page for opening and closing dates. Some schools are taking interest only."], ["How do I access my classes?", "Sign in with the credentials issued by admissions after your offer is accepted."], ["Is membership the same as course enrollment?", "No. Joining the ministry and applying for an institute course are separate journeys."]].map(([q, a]) => (
              <div key={q} className="py-5 first:pt-0"><dt className="font-semibold">{q}</dt><dd className="mt-2 text-sm text-muted">{a}</dd></div>
            ))}
          </dl>
        </div>
      </section>
      {featured?.cohort && <CallToAction eyebrow={`Start with ${featured.title}`} title="Take your next step in faith." text={`${cohortName} begins ${fmtWeekday(featured.cohort.starts_on)}.`} action={`Explore ${cohortName}`} to={`/institute/${featured.slug}`} />}
    </>
  )
}
