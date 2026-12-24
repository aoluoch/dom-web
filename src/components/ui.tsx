import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react"
import { useId } from "react"
import { Link } from "react-router-dom"
import { documentToReactComponents } from "@contentful/rich-text-react-renderer"
import type { Options } from "@contentful/rich-text-react-renderer"
import { BLOCKS, INLINES } from "@contentful/rich-text-types"
import type { Document } from "@contentful/rich-text-types"
import { assetUrl } from "../lib/contentful"
import type { CmsAsset } from "../lib/contentful"

type Tone = "navy" | "gold" | "action" | "light" | "soft" | "ghost" | "danger"
const tones: Record<Tone, string> = {
  navy: "bg-navy text-white hover:bg-navy-soft",
  gold: "bg-gold text-navy hover:bg-amber-300",
  action: "bg-action text-white hover:bg-royal",
  light: "bg-white text-royal hover:bg-ice",
  soft: "bg-mist text-royal hover:bg-ice",
  ghost: "bg-navy-soft text-white hover:bg-navy-line",
  danger: "bg-bad-soft text-bad hover:bg-red-100",
}
const btn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-semibold transition-colors"

/** One button for routes, external links, in-page anchors and actions. */
export function Btn({ tone = "navy", to, className = "", children, ...rest }: {
  tone?: Tone; to?: string; className?: string; children: ReactNode
  type?: "button" | "submit"; disabled?: boolean; onClick?: () => void
}) {
  const cls = `${btn} ${tones[tone]} ${className}`
  if (to?.startsWith("/")) return <Link to={to} className={cls}>{children}</Link>
  if (to) return <a href={to} className={cls} {...(to.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>{children}</a>
  return <button type="button" className={cls} {...rest}>{children}</button>
}

export const Eyebrow = ({ children, gold }: { children: ReactNode; gold?: boolean }) => (
  <p className={`text-[11px] font-semibold uppercase tracking-wide ${gold ? "text-gold" : "text-royal"}`}>{children}</p>
)
export const Heading = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <h2 className={`font-display text-[28px] leading-snug sm:text-[36px] ${className}`}>{children}</h2>
)
export const Accent = () => <span className="mb-5 block h-[3px] w-8 bg-gold" aria-hidden="true" />

/**
 * Shows the whole picture, whatever its shape: nothing is ever cut off. Space is
 * reserved from the picture's real proportions, so the page does not jump as it loads.
 */
export function Photo({ asset, width, alt, className = "", maxHeight = 560, eager }: {
  asset?: CmsAsset; width: number; alt: string; className?: string; maxHeight?: number; eager?: boolean
}) {
  const src = assetUrl(asset, width)
  if (!src) return null
  const size = asset?.fields?.file?.details?.image
  const ratio = size && size.width / size.height
  return (
    <span className={`flex items-center justify-center overflow-hidden rounded-lg ${className}`}>
      <img src={src} alt={alt} loading={eager ? "eager" : "lazy"} className="block h-auto w-full rounded-lg object-contain"
        style={ratio ? { aspectRatio: ratio, maxWidth: Math.min(size.width, maxHeight * ratio) } : { maxHeight }} />
    </span>
  )
}

export function PageHero({ crumb, eyebrow, title, intro, aside, children }: {
  crumb?: ReactNode; eyebrow: string; title: ReactNode; intro?: ReactNode; aside?: ReactNode; children?: ReactNode
}) {
  return (
    <section className="bg-navy text-white">
      <div className={`wrap grid items-center gap-10 py-10 lg:py-12 ${aside ? "lg:grid-cols-[1.4fr_1fr]" : ""}`}>
        <div>
          {crumb && <nav aria-label="Breadcrumb" className="mb-6 text-xs text-sky-soft">{crumb}</nav>}
          <Eyebrow gold>{eyebrow}</Eyebrow>
          <h1 className="mt-3 max-w-4xl font-display text-[38px] leading-[1.2] sm:text-[52px] lg:text-[60px]">{title}</h1>
          {intro && <p className="mt-5 max-w-2xl text-base leading-relaxed text-sky-soft sm:text-[17px]">{intro}</p>}
          {children && <div className="mt-8 flex flex-wrap gap-4">{children}</div>}
        </div>
        {aside}
      </div>
    </section>
  )
}
export const Crumbs = ({ here, parent }: { here: string; parent?: [string, string] }) => (
  <>
    <Link to="/" className="hover:text-white">Home</Link>{" / "}
    {parent && <><Link to={parent[1]} className="hover:text-white">{parent[0]}</Link>{" / "}</>}{here}
  </>
)

export function CallToAction({ eyebrow, title, text, action, to, blue = true }: {
  eyebrow: string; title: string; text: string; action: string; to: string; blue?: boolean
}) {
  return (
    <section className={blue ? "bg-royal text-white" : "bg-mist"}>
      <div className="wrap flex flex-col items-start justify-between gap-8 py-12 md:flex-row md:items-center">
        <div>
          <Eyebrow gold={blue}>{eyebrow}</Eyebrow>
          <Heading className="mt-2">{title}</Heading>
          <p className={`mt-3 ${blue ? "text-sky-soft" : "text-muted"}`}>{text}</p>
        </div>
        <Btn to={to} tone={blue ? "gold" : "navy"} className="shrink-0">{action} →</Btn>
      </div>
    </section>
  )
}

const richOptions: Options = {
  renderNode: {
    [BLOCKS.HEADING_1]: (_n, c) => <h2 className="mt-8 mb-3 font-display text-3xl">{c}</h2>,
    [BLOCKS.HEADING_2]: (_n, c) => <h2 className="mt-8 mb-3 font-display text-2xl">{c}</h2>,
    [BLOCKS.HEADING_3]: (_n, c) => <h3 className="mt-6 mb-2 text-lg font-semibold">{c}</h3>,
    [BLOCKS.HEADING_4]: (_n, c) => <h4 className="mt-6 mb-2 font-semibold">{c}</h4>,
    [BLOCKS.PARAGRAPH]: (_n, c) => <p className="mb-4 whitespace-pre-line leading-relaxed text-muted">{c}</p>,
    [BLOCKS.UL_LIST]: (_n, c) => <ul className="mb-5 list-disc space-y-1 pl-5 marker:text-gold [&_p]:mb-1">{c}</ul>,
    [BLOCKS.OL_LIST]: (_n, c) => <ol className="mb-5 list-decimal space-y-1 pl-5 marker:text-royal [&_p]:mb-1">{c}</ol>,
    [BLOCKS.QUOTE]: (_n, c) => <blockquote className="my-6 border-l-4 border-gold pl-5 italic">{c}</blockquote>,
    [BLOCKS.HR]: () => <hr className="my-8 border-line" />,
    [BLOCKS.EMBEDDED_ASSET]: (n) => {
      const asset = n.data.target as CmsAsset
      return <Photo asset={asset} width={1200} alt={asset?.fields?.title ?? ""} className="my-6" />
    },
    [INLINES.HYPERLINK]: (n, c) => {
      const href = String(n.data.uri)
      return /^(https?:|mailto:|tel:)/.test(href)
        ? <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-royal underline underline-offset-2">{c}</a>
        : <>{c}</>
    },
  },
}
export const RichText = ({ doc }: { doc?: Document }) => (doc ? <div>{documentToReactComponents(doc, richOptions)}</div> : null)

/** Loading and failure text for anything fetched. */
export const Notice = ({ children, bad }: { children: ReactNode; bad?: boolean }) => (
  <p role={bad ? "alert" : "status"} className={`rounded-md px-4 py-3 text-sm ${bad ? "bg-bad-soft text-bad" : "bg-ice text-royal"}`}>{children}</p>
)
export const CmsState = ({ error, what }: { error: boolean; what: string }) => (
  <Notice bad={error}>{error ? `We could not load ${what}. Please refresh the page.` : `Loading ${what}…`}</Notice>
)

type FieldBase = { label: string; error?: string; hint?: string; className?: string }
function Wrapper({ id, label, error, hint, className = "", required, children }: FieldBase & { id: string; required?: boolean; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-xs font-semibold">{label}{required && " *"}</label>
      {children}
      {(error || hint) && <p id={`${id}-note`} className={`mt-1.5 text-xs ${error ? "text-bad" : "text-muted"}`}>{error ?? hint}</p>}
    </div>
  )
}
export function Input({ label, error, hint, className, ...rest }: FieldBase & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <Wrapper {...{ id, label, error, hint, className }} required={rest.required}>
      <input id={id} className="field" aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined} {...rest} />
    </Wrapper>
  )
}
export function TextArea({ label, error, hint, className, ...rest }: FieldBase & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <Wrapper {...{ id, label, error, hint, className }} required={rest.required}>
      <textarea id={id} rows={5} className="field" aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined} {...rest} />
    </Wrapper>
  )
}
export type Option = string | [value: string, label: string]
export function Select({ label, error, hint, className, options, placeholder, ...rest }:
  FieldBase & { options: readonly Option[]; placeholder?: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <Wrapper {...{ id, label, error, hint, className }} required={rest.required}>
      <select id={id} className="field" aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => { const [v, l] = typeof o === "string" ? [o, o] : o; return <option key={v} value={v}>{l}</option> })}
      </select>
    </Wrapper>
  )
}
