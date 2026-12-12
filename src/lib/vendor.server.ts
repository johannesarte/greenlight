import { streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";

import { VENDOR_FACT_FIELDS, VENDOR_FACT_VALUES, checkLookup, type VendorFact } from "./assessment/vendors";

export interface VendorLookupResult {
  /** "unsafe": searched and found no published terms. "unknown": could not be checked. */
  status: "found" | "unsafe" | "unknown";
  documents: { title: string; url: string }[];
  facts: VendorFact[];
}

// The model only finds the vendor's own pages and copies sentences from them. It gives no verdict.
const INSTRUCTIONS = `You look up what an AI tool's vendor has published about how it handles customer data. Search the web.
Rules:
- Only the vendor's own pages count: its privacy policy, data processing agreement, trust or security page, or help centre. Never blogs, reviews or comparison sites.
- documents lists up to 3 such pages with their exact https URLs. If the vendor or tool cannot be identified, or it has published no such page, return an empty list.
- facts: fill a fact only when a vendor page states it plainly. quote is copied character for character from that page (one sentence or less) and url is the page it is on, which must also be in documents. Never answer from memory and never guess.
  - data_location: "eu" when customer data is stored and processed in the EU or EEA, "non_eu" when it is stored or processed elsewhere.
  - vendor_trains_on_data: "yes" when customer content is used to train or improve the vendor's models, "no" when it is not, "opt_out" when it is used unless the customer opts out.
- Give no legal advice, no risk level and no opinion.`;

const JSON_SCHEMA = {
  type: "object", additionalProperties: false, required: ["documents", "facts"],
  properties: {
    documents: { type: "array", items: {
      type: "object", additionalProperties: false, required: ["title", "url"], properties: { title: { type: "string" }, url: { type: "string" } },
    } },
    facts: { type: "array", items: {
      type: "object", additionalProperties: false, required: ["field", "value", "quote", "url"],
      properties: {
        field: { type: "string", enum: [...VENDOR_FACT_FIELDS] },
        value: { type: "string", enum: [...new Set(VENDOR_FACT_FIELDS.flatMap((f) => VENDOR_FACT_VALUES[f]))] },
        quote: { type: "string" }, url: { type: "string" },
      },
    } },
  },
};
const rawSchema = z.object({
  documents: z.array(z.object({ title: z.string().max(200), url: z.string() })).max(3),
  facts: z.array(z.object({ field: z.enum(VENDOR_FACT_FIELDS), value: z.string(), quote: z.string().max(600), url: z.string() })),
});

const MAX_PAGE_CHARS = 400_000;
function publicHttps(raw: string): URL | null {
  try {
    const url = new URL(raw);
    const host = url.hostname;
    if (url.protocol !== "https:" || url.username || url.port || !host.includes(".")) return null;
    if (/^[\d.]+$/.test(host) || host.includes(":") || /\.(local|internal|localhost)$/.test(host)) return null;
    return url;
  } catch { return null; }
}

/** The page's visible text, or null when it did not load. Used only to check documents and quotes. */
async function pageText(raw: string): Promise<string | null> {
  const url = publicHttps(raw);
  if (!url) return null;
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(10_000), redirect: "follow",
      headers: { Accept: "text/html,text/plain", "User-Agent": "Mozilla/5.0 (compatible; GreenlightVendorCheck/1.0)" },
    });
    if (!response.ok || !/text\/(html|plain)/.test(response.headers.get("content-type") ?? "")) return null;
    const html = (await response.text()).slice(0, MAX_PAGE_CHARS * 3);
    return html.replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|&apos;/g, "'").replace(/&quot;/g, '"')
      .slice(0, MAX_PAGE_CHARS);
  } catch { return null; }
}

export async function lookupVendorTerms(tool: string, vendor: string): Promise<VendorLookupResult> {
  const unknown: VendorLookupResult = { status: "unknown", documents: [], facts: [] };
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra", instructions: INSTRUCTIONS, tools: [{ type: "web_search" }],
      input: [{ role: "user", content: `Tool: ${tool}\nVendor: ${vendor || "not given"}` }],
      text: { format: { type: "json_schema", name: "vendor_terms", schema: JSON_SCHEMA, strict: true } },
    });
    let json = "";
    for await (const event of stream) if (event.type === "response.output_text.delta") json += event.delta;
    const parsed = rawSchema.safeParse(JSON.parse(json));
    if (!parsed.success) { console.error("Vendor lookup did not match the schema", parsed.error); return unknown; }
    // The search ran and named no vendor page at all: that is the "unsafe" case.
    if (parsed.data.documents.length === 0) return { status: "unsafe", documents: [], facts: [] };
    const pages = new Map<string, string>();
    await Promise.all(parsed.data.documents.map(async (doc) => {
      const text = await pageText(doc.url);
      if (text !== null) pages.set(doc.url, text);
    }));
    const checked = checkLookup(parsed.data, pages);
    // Pages were named but none could be opened: neither confirmed nor ruled out.
    return checked.documents.length ? { status: "found", ...checked } : unknown;
  } catch (error) {
    console.error(error);
    return unknown;
  }
}
