import { useEffect, useState } from "react"
import { documentToPlainTextString } from "@contentful/rich-text-plain-text-renderer"
import { SUPABASE_URL } from "./config"
import type { Document } from "@contentful/rich-text-types"

/** Linked entries and assets arrive already resolved by the `content` Edge Function. */
export interface CmsAsset {
  fields?: { title?: string; file?: { url?: string; contentType?: string; details?: { image?: { width: number; height: number } } } }
}
export interface CmsEntry<F> { id: string; createdAt: string; fields: F }

export interface Blog { title: string; image?: CmsAsset; blogSummary?: Document; description?: Document }
export interface MinistryEvent { eventTitle: string; image?: CmsAsset; eventSummary?: string; description?: Document; eventDate?: string }
export interface Titled { title: string; image?: CmsAsset; description?: Document }
export interface Named { name: string; image?: CmsAsset; description?: Document }
export interface JoinLink extends Titled { link?: string }

const cache = new Map<string, Promise<CmsEntry<unknown>[]>>()

function fetchEntries<F>(type: string): Promise<CmsEntry<F>[]> {
  let request = cache.get(type)
  if (!request) {
    // The Contentful credentials live only on the server, inside this function.
    request = fetch(`${SUPABASE_URL}/functions/v1/content?type=${type}`)
      .then((res) => { if (!res.ok) throw new Error(`Content request failed (${res.status})`); return res.json() })
    request.catch(() => cache.delete(type))
    cache.set(type, request)
  }
  return request as Promise<CmsEntry<F>[]>
}

/** Newest first. `items` is undefined while loading. */
export function useEntries<F>(type: string): { items?: CmsEntry<F>[]; error: boolean } {
  const [state, setState] = useState<{ items?: CmsEntry<F>[]; error: boolean }>({ error: false })
  useEffect(() => {
    let live = true
    fetchEntries<F>(type)
      .then((items) => live && setState({ items, error: false }))
      .catch(() => live && setState({ error: true }))
    return () => { live = false }
  }, [type])
  return state
}

export const plain = (doc?: Document) => (doc ? documentToPlainTextString(doc).trim() : "")
export const clip = (text: string, max: number) =>
  text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, "")}…`
/** "DOM Care." and "School of Purpose." carry a trailing full stop in the CMS. */
export const cleanTitle = (title: string) => title.trim().replace(/\.$/, "")
export const slugify = (title: string) =>
  title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

/** Resized but never cropped: only the width is constrained. */
export function assetUrl(asset: CmsAsset | undefined, width: number): string | undefined {
  const url = asset?.fields?.file?.url
  if (!url) return undefined
  return `${url.startsWith("//") ? "https:" : ""}${url}?w=${width}&fit=scale&fm=webp&q=82`
}
