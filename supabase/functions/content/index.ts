// Serves published website content. The Contentful credentials stay on the server,
// and only the content types this website shows can be requested.
const SPACE = Deno.env.get("CONTENTFUL_SPACE_ID");
const TOKEN = Deno.env.get("CONTENTFUL_ACCESS_TOKEN");
const TYPES = new Set(["about", "blog", "department", "domInstitute", "events", "joiningLinkHome", "mission", "testimonals", "values"]);
const FRESH_MS = 60_000;

const headers = { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" };
const reply = (body: unknown, status: number, cache = "no-store") =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, "Cache-Control": cache } });

type Json = Record<string, any>;
interface Payload { items: Json[]; includes?: { Entry?: Json[]; Asset?: Json[] } }

/** Replaces Contentful links with the linked fields, dropping all other metadata. */
function resolve(payload: Payload) {
  const linked = new Map<string, Json>();
  for (const x of [...(payload.includes?.Entry ?? []), ...(payload.includes?.Asset ?? []), ...payload.items]) linked.set(`${x.sys.type}:${x.sys.id}`, x);
  const walk = (value: any, depth: number): any => {
    if (Array.isArray(value)) return value.map((v) => walk(v, depth));
    if (!value || typeof value !== "object") return value;
    if (value.sys?.type === "Link") {
      const target = linked.get(`${value.sys.linkType}:${value.sys.id}`);
      return target && depth < 3 ? { fields: walk(target.fields, depth + 1) } : null;
    }
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v, depth)]));
  };
  return payload.items.map((i) => ({ id: i.sys.id, createdAt: i.sys.createdAt, fields: walk(i.fields, 0) }));
}

const cache = new Map<string, { at: number; items: unknown }>();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "GET") return reply({ error: "Method not allowed." }, 405);
  const type = new URL(req.url).searchParams.get("type") ?? "";
  if (!TYPES.has(type)) return reply({ error: "Unknown content type." }, 400);
  if (!SPACE || !TOKEN) return reply({ error: "Content is not configured." }, 503);

  const hit = cache.get(type);
  const ok = (items: unknown) => reply(items, 200, "public, max-age=60, stale-while-revalidate=600");
  if (hit && Date.now() - hit.at < FRESH_MS) return ok(hit.items);
  try {
    const url = `https://cdn.contentful.com/spaces/${encodeURIComponent(SPACE)}/entries?content_type=${type}&include=2&limit=200&order=-sys.createdAt`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}` }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Contentful answered ${res.status}`);
    const items = resolve(await res.json());
    cache.set(type, { at: Date.now(), items });
    return ok(items);
  } catch (e) {
    console.error(e);
    // Slightly old content beats an empty page.
    return hit ? ok(hit.items) : reply({ error: "Content is unavailable right now." }, 502);
  }
});
