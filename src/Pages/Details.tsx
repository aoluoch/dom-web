import { useState } from "react"
import type { ReactNode } from "react"
import { Calendar, Clock, Share2 } from "lucide-react"
import { useParams } from "react-router-dom"
import { Btn, CmsState, Crumbs, PageHero, Photo, RichText } from "../components/ui"
import { cleanTitle, plain, useEntries } from "../lib/contentful"
import type { Blog, CmsAsset, MinistryEvent, Titled } from "../lib/contentful"
import type { Document } from "@contentful/rich-text-types"

function Share({ title }: { title: string }) {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ title, url: location.href })
      await navigator.clipboard.writeText(location.href)
      setCopied(true)
    } catch { /* the visitor closed the share sheet */ }
  }
  return <Btn tone="soft" onClick={share} className="w-full"><Share2 size={16} aria-hidden="true" />{copied ? "Link copied" : "Share"}</Btn>
}

function Article({ eyebrow, title, image, lead, doc, parent, facts }: {
  eyebrow: string; title: string; image?: CmsAsset; lead?: string; doc?: Document; parent: [string, string]; facts?: ReactNode
}) {
  return (
    <article>
      <PageHero crumb={<Crumbs parent={parent} here={title} />} eyebrow={eyebrow} title={<span className="text-[32px] sm:text-[44px]">{title}</span>} />
      <div className="wrap grid items-start gap-10 py-14 lg:grid-cols-[480px_1fr] lg:gap-16">
        <div className="space-y-5">
          <Photo asset={image} width={1100} alt={title} eager maxHeight={760} className="bg-mist" />
          {facts}
          <Share title={title} />
        </div>
        <div className="max-w-3xl">
          {lead && <p className="mb-6 text-lg font-medium leading-relaxed">{lead}</p>}
          <RichText doc={doc} />
          <Btn to={parent[1]} tone="soft" className="mt-6">← All {parent[0].toLowerCase()}</Btn>
        </div>
      </div>
    </article>
  )
}

const Missing = ({ what, to }: { what: string; to: string }) => (
  <div className="wrap py-24 text-center">
    <h1 className="font-display text-4xl">We couldn’t find that {what}.</h1>
    <p className="my-5 text-muted">It may have been moved or removed.</p>
    <Btn to={to}>See everything</Btn>
  </div>
)
function useEntry<F>(type: string) {
  const { id } = useParams()
  const { items, error } = useEntries<F>(type)
  return { entry: items?.find((i) => i.id === id), loading: !items, error }
}
const Waiting = ({ error, what }: { error: boolean; what: string }) => <div className="wrap py-24"><CmsState error={error} what={what} /></div>

export function DepartmentDetail() {
  const { entry, loading, error } = useEntry<Titled>("department")
  if (loading) return <Waiting error={error} what="this ministry" />
  if (!entry) return <Missing what="ministry" to="/departments" />
  return <Article eyebrow="Our ministries" title={cleanTitle(entry.fields.title)} image={entry.fields.image} doc={entry.fields.description} parent={["Departments", "/departments"]} />
}

export function BlogDetail() {
  const { entry, loading, error } = useEntry<Blog>("blog")
  if (loading) return <Waiting error={error} what="this story" />
  if (!entry) return <Missing what="story" to="/blog" />
  const f = entry.fields
  return <Article eyebrow="The DOM Journal" title={f.title} image={f.image} lead={plain(f.blogSummary)} doc={f.description} parent={["Stories", "/blog"]} />
}

export function EventDetail() {
  const { entry, loading, error } = useEntry<MinistryEvent>("events")
  if (loading) return <Waiting error={error} what="this event" />
  if (!entry) return <Missing what="event" to="/events" />
  const f = entry.fields
  const when = f.eventDate ? new Date(f.eventDate) : undefined
  const facts = when && (
    <div className="space-y-3 rounded-lg bg-mist p-5 text-sm">
      <p className="flex items-center gap-3"><Calendar size={18} className="text-royal" aria-hidden="true" />{when.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
      {/T\d/.test(f.eventDate!) && <p className="flex items-center gap-3"><Clock size={18} className="text-royal" aria-hidden="true" />{when.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZoneName: "short" })} (your local time)</p>}
    </div>
  )
  return <Article eyebrow="Gather. Worship. Grow." title={f.eventTitle} image={f.image} lead={f.eventSummary} doc={f.description} parent={["Events", "/events"]} facts={facts} />
}
