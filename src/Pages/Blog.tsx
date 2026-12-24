import { Link } from "react-router-dom"
import { Btn, CallToAction, CmsState, Crumbs, Eyebrow, Heading, PageHero, Photo } from "../components/ui"
import { clip, plain, useEntries } from "../lib/contentful"
import type { Blog as BlogFields, CmsEntry } from "../lib/contentful"

/** Recaps carry the gathering's date in their title ("October 3rd, 2025"); prefer it over the upload date. */
function storyTime(b: CmsEntry<BlogFields>) {
  const m = b.fields.title.match(/([A-Z][a-z]+ \d{1,2})(?:st|nd|rd|th)?,? (\d{4})/)
  return (m && Date.parse(`${m[1]}, ${m[2]}`)) || Date.parse(b.createdAt)
}

export default function Blog() {
  const { items, error } = useEntries<BlogFields>("blog")
  const [lead, ...rest] = [...(items ?? [])].sort((a, b) => storyTime(b) - storyTime(a))
  const summary = (f: BlogFields) => plain(f.blogSummary) || plain(f.description)
  return (
    <>
      <PageHero crumb={<Crumbs here="Blog" />} eyebrow="The DOM Journal" title={<>Stories of faith.<br />Moments of transformation.</>} intro="Updates, reflections and stories from the life of our ministry." />
      <section className="wrap py-14">
        {!lead ? (items ? <p className="text-muted">New stories are on their way.</p> : <CmsState error={error} what="stories" />) : (
          <div className="grid items-center gap-10 lg:grid-cols-[420px_1fr] lg:gap-20">
            <Photo asset={lead.fields.image} width={900} alt={lead.fields.title} eager />
            <div>
              <Eyebrow>Featured story / Ministry recap</Eyebrow>
              <Heading className="mt-3 max-w-2xl">{lead.fields.title}</Heading>
              <p className="mt-5 max-w-2xl leading-relaxed text-muted">{clip(summary(lead.fields), 320)}</p>
              <Btn to={`/blog/${lead.id}`} className="mt-8">Read the full story →</Btn>
            </div>
          </div>
        )}
      </section>
      {rest.length > 0 && (
        <section className="bg-mist">
          <div className="wrap py-12">
            <Eyebrow>More from the Journal</Eyebrow>
            <Heading className="mt-2 mb-8">Stories worth revisiting.</Heading>
            <div className="grid gap-6 lg:grid-cols-2">
              {rest.map((b) => (
                <Link key={b.id} to={`/blog/${b.id}`} className="grid items-start gap-6 rounded-lg bg-white p-5 hover:shadow-md sm:grid-cols-[225px_1fr]">
                  <Photo asset={b.fields.image} width={560} alt="" maxHeight={400} />
                  <span className="flex h-full flex-col">
                    <span className="font-display text-[23px] leading-snug">{b.fields.title}</span>
                    <span className="mt-4 text-sm leading-relaxed text-muted">{clip(summary(b.fields), 160)}</span>
                    <span className="mt-auto pt-5 text-xs font-semibold text-royal">Read story →</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      <CallToAction eyebrow="The story continues" title="Be part of the next chapter." text="Connect with DOM and grow alongside our ministry community." action="Connect with DOM" to="/membership" />
    </>
  )
}
