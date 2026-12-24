import { Link } from "react-router-dom"
import { CallToAction, CmsState, Crumbs, Eyebrow, Heading, PageHero, Photo } from "../components/ui"
import { cleanTitle, clip, plain, useEntries } from "../lib/contentful"
import type { Titled } from "../lib/contentful"
import { two } from "../lib/format"

const featuredNames = ["DOM Care", "DOM Bible Study Fellowship", "DOM Future Generation"]

export default function Departments() {
  const { items, error } = useEntries<Titled>("department")
  const featured = featuredNames.flatMap((n) => items?.filter((d) => cleanTitle(d.fields.title) === n) ?? [])
  const rest = items?.filter((d) => !featured.includes(d)) ?? []
  return (
    <>
      <PageHero crumb={<Crumbs here="Departments" />} eyebrow="Our ministries" title={<>Many gifts.<br />One purpose.</>} intro="Discover a place to use your gifts and make a difference."
        aside={items && (
          <div className="border-l-4 border-gold pl-10">
            <p className="font-display text-7xl">{two(items.length)}</p>
            <p className="mt-4 text-[11px] font-semibold uppercase text-gold">Ministries. One shared calling.</p>
            <p className="mt-3 text-sm text-sky-soft">Growing in faith. Serving our world.</p>
          </div>
        )} />
      {!items ? <div className="wrap py-14"><CmsState error={error} what="our ministries" /></div> : (
        <>
          <section className="wrap py-12">
            <Eyebrow>Faith made visible</Eyebrow>
            <Heading className="mt-2 mb-8">Community is where purpose comes to life.</Heading>
            <div className="grid gap-6 md:grid-cols-3">
              {featured.map((d) => (
                <Link key={d.id} to={`/departments/${d.id}`} className="flex flex-col overflow-hidden rounded-lg border border-line hover:shadow-md">
                  <Photo asset={d.fields.image} width={900} alt="" className="rounded-none [&>img]:max-w-none! [&>img]:rounded-none" />
                  <span className="flex flex-1 flex-col p-5">
                    <span className="text-lg font-semibold">{cleanTitle(d.fields.title)}</span>
                    <span className="mt-3 text-sm leading-relaxed text-muted">{clip(plain(d.fields.description), 140)}</span>
                    <span className="mt-auto pt-5 text-xs font-semibold text-royal">Explore ministry →</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
          <section className="bg-mist">
            <div className="wrap py-12">
              <Eyebrow>A place for your gifts</Eyebrow>
              <Heading className="mt-2 mb-8">More ways to make a difference.</Heading>
              <div className="grid gap-6 lg:grid-cols-2">
                {rest.map((d, i) => (
                  <Link key={d.id} to={`/departments/${d.id}`} className="grid gap-5 rounded-lg bg-white p-6 hover:shadow-md sm:grid-cols-[170px_1fr]">
                    <Photo asset={d.fields.image} width={400} alt="" className="max-w-60 self-start" />
                    <span>
                      <span className="flex justify-between gap-3 text-lg font-semibold">
                        <span><span className="mr-3 text-sm text-royal">{two(i + featured.length + 1)}</span>{cleanTitle(d.fields.title)}</span><span aria-hidden="true" className="text-royal">↗</span>
                      </span>
                      <span className="mt-3 block text-sm leading-relaxed text-muted">{clip(plain(d.fields.description), 130)}</span>
                    </span>
                  </Link>
                ))}
                <Link to="/contact" className="rounded-lg bg-royal p-7 text-white hover:bg-navy">
                  <span className="block text-xl font-semibold">Not sure where you fit?</span>
                  <span className="mt-3 block text-sm text-sky-soft">Tell us what you’re passionate about. We’ll help you connect.</span>
                  <span className="mt-6 block text-xs font-semibold text-gold">Talk to our team →</span>
                </Link>
              </div>
            </div>
          </section>
        </>
      )}
      <CallToAction blue={false} eyebrow="Take your next step" title="Your gifts can make a lasting difference." text="Connect with our team to learn more about serving with DOM." action="Get involved" to="/membership" />
    </>
  )
}
