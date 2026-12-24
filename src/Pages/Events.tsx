import { CallToAction, CmsState, Crumbs, Eyebrow, Heading, PageHero, Photo } from "../components/ui"
import { Link } from "react-router-dom"
import { clip, useEntries } from "../lib/contentful"
import type { CmsEntry, MinistryEvent } from "../lib/contentful"
import { fmtDay } from "../lib/format"

const Card = ({ event: { id, fields: f }, past }: { event: CmsEntry<MinistryEvent>; past?: boolean }) => (
  <Link to={`/events/${id}`} className="grid items-start gap-6 rounded-lg border border-line bg-white p-4 hover:shadow-md sm:grid-cols-[230px_1fr]">
    <Photo asset={f.image} width={600} alt="" maxHeight={420} />
    <span className="flex h-full flex-col py-2">
      <Eyebrow>{past ? "Past gathering" : "Upcoming"}</Eyebrow>
      <span className="mt-3 font-display text-[23px] leading-snug">{f.eventTitle}</span>
      {f.eventDate && <span className="mt-3 text-xs font-semibold uppercase text-royal">{fmtDay(f.eventDate)}</span>}
      {f.eventSummary && <span className="mt-4 text-sm leading-relaxed text-muted">{clip(f.eventSummary, 170)}</span>}
      <span className="mt-auto pt-5 text-xs font-semibold text-royal">View event details →</span>
    </span>
  </Link>
)

export default function Events() {
  const { items, error } = useEntries<MinistryEvent>("events")
  const today = new Date().setHours(0, 0, 0, 0)
  const time = (e: CmsEntry<MinistryEvent>) => (e.fields.eventDate ? Date.parse(e.fields.eventDate) : Infinity)
  const upcoming = items?.filter((e) => time(e) >= today).sort((a, b) => time(a) - time(b)) ?? []
  const past = items?.filter((e) => time(e) < today).sort((a, b) => time(b) - time(a)) ?? []
  return (
    <>
      <PageHero crumb={<Crumbs here="Events" />} eyebrow="Gather. Worship. Grow." title={<>Moments of faith.<br />A community united.</>} intro="Discover our gatherings, special events and ministry encounters." />
      <section className="bg-mist">
        <div className="wrap grid gap-8 py-12 lg:grid-cols-[1fr_2fr]">
          <div><Eyebrow>Upcoming events</Eyebrow><Heading className="mt-2">New dates,<br />shared here.</Heading></div>
          <div className="space-y-6">
            {!items ? <CmsState error={error} what="events" /> : upcoming.length ? upcoming.map((e) => <Card key={e.id} event={e} />) : (
              <div className="rounded-lg bg-white p-7">
                <h3 className="text-xl font-semibold">More moments to gather are ahead.</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">No upcoming events are currently announced. Check back for new dates, or connect with our team for the latest event information.</p>
              </div>
            )}
          </div>
        </div>
      </section>
      {past.length > 0 && (
        <section className="wrap py-12">
          <Eyebrow>From our calendar</Eyebrow>
          <Heading className="mt-2 mb-8">Recent gatherings</Heading>
          <div className="grid gap-6 lg:grid-cols-2">{past.map((e) => <Card key={e.id} event={e} past />)}</div>
          <p className="mt-6 text-xs text-muted">These gatherings have concluded. Event details are kept here as part of our ministry archive.</p>
        </section>
      )}
      <CallToAction eyebrow="Stay connected" title="Be part of what comes next." text="Ask our team about future events and ways to get involved." action="Ask about events" to="/contact" />
    </>
  )
}
