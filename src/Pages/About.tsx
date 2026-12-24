import { Accent, CallToAction, CmsState, Crumbs, Eyebrow, Heading, PageHero, Photo, RichText } from "../components/ui"
import { cleanTitle, plain, useEntries } from "../lib/contentful"
import type { Named, Titled } from "../lib/contentful"
import { two } from "../lib/format"

export default function About() {
  const about = useEntries<Named>("about")
  const mission = useEntries<Titled>("mission").items?.[0]?.fields
  const { items: values } = useEntries<Titled>("values")
  const founder = about.items?.[0]?.fields
  const aims = mission?.description?.content.map((node) => plain({ ...mission.description!, content: [node] })).filter(Boolean) ?? []
  return (
    <>
      <PageHero crumb={<Crumbs here="About DOM" />} eyebrow="Who we are" title={<>Rooted in faith.<br />Committed to people.</>} intro="An international, interdenominational ministry with a heart to build, equip and serve." />
      <section className="wrap py-14">
        {!founder ? <CmsState error={about.error} what="our story" /> : (
          <div className="grid items-start gap-10 lg:grid-cols-[420px_1fr] lg:gap-16">
            <Photo asset={founder.image} width={900} alt={cleanTitle(founder.name)} className="bg-mist" />
            <div className="lg:border-l-[3px] lg:border-gold lg:pl-14">
              <Eyebrow>Meet our founder</Eyebrow>
              <Heading className="mt-2 mb-5">{cleanTitle(founder.name)}</Heading>
              <RichText doc={founder.description} />
            </div>
          </div>
        )}
      </section>
      {mission && (
        <section className="bg-royal text-white">
          <div className="wrap grid gap-10 py-14 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
            <div>
              <Eyebrow gold>{cleanTitle(mission.title)}</Eyebrow>
              <Heading className="mt-3 mb-7">Faith that moves<br />beyond the walls.</Heading>
              <Photo asset={mission.image} width={900} alt="DOM mission outreach" />
            </div>
            <ol className="divide-y divide-white/20">
              {aims.map((aim, i) => (
                <li key={aim} className="flex gap-6 py-5 first:pt-0"><span className="text-sm font-semibold text-gold">{two(i + 1)}</span><p className="leading-relaxed">{aim}</p></li>
              ))}
            </ol>
          </div>
        </section>
      )}
      {values && (
        <section className="wrap py-14">
          <Eyebrow>The values that guide us</Eyebrow>
          <Heading className="mt-2 mb-8">Our foundation, in everything we do.</Heading>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {["Integrity", "Trust", "Excellence", "Prayer"].flatMap((n) => values.filter((v) => v.fields.title === n))
              .concat(values.filter((v) => !["Integrity", "Trust", "Excellence", "Prayer"].includes(v.fields.title))).map((v) => (
              <div key={v.id}><Accent /><h3 className="text-xl font-semibold">{v.fields.title}</h3><p className="mt-3 text-sm leading-relaxed text-muted">{plain(v.fields.description)}</p></div>
            ))}
          </div>
        </section>
      )}
      <CallToAction blue={false} eyebrow="There is a place for you" title="Become part of the story." text="Connect with the ministry and discover your next step." action="Join DOM" to="/membership" />
    </>
  )
}
