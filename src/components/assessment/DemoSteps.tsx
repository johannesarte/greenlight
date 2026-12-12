import { ArrowLeft, ArrowRight, BadgeCheck, Check, CircleHelp, ExternalLink, FileSearch, Loader2, Pencil, Search, ShieldAlert, Sparkles } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CORE_FIELDS, DEMOS, ORGANISATION_CHOICES } from "@/lib/assessment/demos";
import { QUESTIONS, labelFor } from "@/lib/assessment/questions";
import type { Answers, Evidence, FieldKey } from "@/lib/assessment/schema";
import { VENDOR_FACT_FIELDS, findCatalogTool, type VendorCheck, type VendorStatus } from "@/lib/assessment/vendors";
import { TOOL_CATALOG } from "@/rules/vendors";
import { cn } from "@/lib/utils";
import { CountryCombobox } from "./CountryCombobox";

export const panel = "rounded-2xl border bg-card p-6 shadow-sheet sm:p-8";
export const heading = "font-display text-2xl font-medium";
type Props = { answers: Answers; onChange: (answers: Answers) => void; onNext: () => void };

export function Navigation({ onBack, busy = false }: { onBack?: () => void; busy?: boolean }) {
  return <div className="mt-8 flex flex-wrap gap-3 border-t pt-6">
    {onBack ? <Button type="button" variant="ghost" size="lg" onClick={onBack}><ArrowLeft /> Back</Button> : null}
    <Button type="submit" size="lg" disabled={busy}>{busy
      ? <><Loader2 className="animate-spin motion-reduce:animate-none" /> Reading your description…</>
      : <>Next <ArrowRight /></>}</Button>
    <span role="status" className="sr-only">{busy ? "Reading your description" : ""}</span>
  </div>;
}

export function OrganisationStep({ answers, onChange, onNext }: Props) {
  const types = ORGANISATION_CHOICES;
  return <form className={panel} onSubmit={(e) => { e.preventDefault(); onNext(); }}>
    <h2 className={heading}>Your organisation</h2>
    <Label htmlFor="setup-country" className="mt-6 mb-2 block">Country</Label>
    <CountryCombobox id="setup-country" allowUnknown={false} value={answers.country} onChange={(country) => onChange({ ...answers, country })} />
    <fieldset className="mt-6">
      <legend className="mb-3 text-sm font-medium">What kind of organisation are you?</legend>
      <div className="flex flex-wrap gap-2">{types.map((o) => <Button key={o.value} type="button"
        variant={answers.org_type === o.value ? "default" : "outline"} aria-pressed={answers.org_type === o.value}
        onClick={() => onChange({ ...answers, org_type: o.value })}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onChange({ ...answers, org_type: o.value }); onNext(); } }}>
        {o.label}
      </Button>)}</div>
    </fieldset>
    <p className="mt-6 text-xs text-muted-foreground">EU rules form the common basis. National additions are currently available for Sweden; other countries need a separate national-law check.</p>
    <Navigation />
  </form>;
}

export function UseCaseStep({ answers, onChange, onNext, onBack, text, onTextChange, busy }: Props & { onBack: () => void; text: string; onTextChange: (text: string) => void; busy: boolean }) {
  const known = findCatalogTool(answers.tool.name);
  return <form className={panel} onSubmit={(e) => { e.preventDefault(); onNext(); }}>
    <h2 className={heading}><label htmlFor="use-case">What do you want to use the AI tool for?</label></h2>
    <Textarea id="use-case" className="mt-5 min-h-40 bg-background text-base" value={text}
      placeholder="For example: a chatbot that answers citizens’ questions about building permits."
      onChange={(e) => onTextChange(e.target.value)} />
    <p className="mt-2 text-xs text-muted-foreground">When you go on, AI reads this text and fills in the facts for you to check. It decides nothing.</p>
    <div className="mt-6 grid gap-4 sm:grid-cols-2">
      <div><Label htmlFor="tool-name">Tool name</Label><Input id="tool-name" className="mt-2" value={answers.tool.name}
        onChange={(e) => onChange({ ...answers, tool: { ...answers.tool, name: e.target.value } })} /></div>
      <div><Label htmlFor="tool-vendor">Vendor</Label><Input id="tool-vendor" className="mt-2" value={answers.tool.vendor ?? ""}
        onChange={(e) => onChange({ ...answers, tool: { ...answers.tool, vendor: e.target.value || null } })} /></div>
    </div>
    <div className="mt-5">
      <p className="text-sm text-muted-foreground">Known tools. Their data terms are already on file:</p>
      <div className="mt-2 flex flex-wrap gap-2">{TOOL_CATALOG.map((tool) => <Button key={tool.id} type="button" size="sm"
        variant={known?.id === tool.id ? "default" : "outline"} aria-pressed={known?.id === tool.id}
        onClick={() => onChange({ ...answers, tool: { name: tool.name, vendor: tool.vendor } })}>{tool.name}</Button>)}</div>
      <p className="mt-3 text-xs text-muted-foreground" data-testid="tool-hint">{known
        ? `${known.name} is a known tool. Its facts come from ${known.vendor}’s published terms, read on ${known.verified}.`
        : answers.tool.name.trim()
          ? "Not a known tool. When you go on, AI searches for the vendor’s published terms. If none are found, the vendor is flagged as unsafe."
          : "Any other tool works too: AI then searches for the vendor’s published terms."}</p>
    </div>
    <Navigation onBack={onBack} busy={busy} />
  </form>;
}

const VENDOR_PANEL: Record<Exclude<VendorStatus, "none">, { icon: typeof Search; word: string; text: string }> = {
  catalog: { icon: BadgeCheck, word: "Known tool", text: "The facts marked with a quote come from the vendor’s published terms in our tool list." },
  looking: { icon: Search, word: "Searching", text: "AI is looking for the vendor’s published privacy policy and data terms…" },
  found: { icon: FileSearch, word: "Terms found", text: "AI found the vendor’s published terms. A fact is filled in only when its quote was found on the vendor’s page. Check them." },
  unsafe: { icon: ShieldAlert, word: "Unsafe", text: "No published privacy policy or data terms were found for this vendor. This stops the tool until you have them in writing." },
  unknown: { icon: CircleHelp, word: "Unknown", text: "The vendor’s terms could not be checked. The vendor facts stay as “Don’t know” until you fill them in." },
};

function VendorPanel({ answers, vendor, onRetry }: { answers: Answers; vendor: VendorCheck; onRetry: () => void }) {
  if (vendor.status === "none") return <p className="mt-5 text-sm text-muted-foreground" data-testid="vendor-status">No tool name given, so the vendor’s terms were not checked.</p>;
  const { icon: Icon, word, text } = VENDOR_PANEL[vendor.status];
  const tool = TOOL_CATALOG.find((t) => t.id === vendor.toolId);
  const links = tool
    ? [...new Set([...VENDOR_FACT_FIELDS.flatMap((f) => tool.facts[f]?.source_url ?? []), ...(tool.dpa_url ? [tool.dpa_url] : []), ...(tool.sources ?? [])])].map((url) => ({ url, title: new URL(url).hostname }))
    : vendor.documents;
  return <div className="mt-5 rounded-lg border p-4" data-testid="vendor-status" role={vendor.status === "looking" ? "status" : undefined}>
    <p className="flex flex-wrap items-center gap-2 font-medium">
      <Icon className={cn("size-5 shrink-0", vendor.status === "looking" && "animate-pulse motion-reduce:animate-none")} aria-hidden />
      <span>{word}: {answers.tool.name}{answers.tool.vendor ? ` · ${answers.tool.vendor}` : ""}</span>
    </p>
    <p className="mt-1 text-sm text-muted-foreground">{text}{tool ? ` Read on ${tool.verified}.` : ""}</p>
    {tool?.notes.length ? <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{tool.notes.map((note) => <li key={note}>{note}</li>)}</ul> : null}
    {links.length ? <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">{links.map((doc) => <li key={doc.url}>
      <a href={doc.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">{doc.title} <ExternalLink className="size-3" aria-hidden /></a>
    </li>)}</ul> : null}
    {vendor.status === "unknown" || vendor.status === "unsafe" ? <Button type="button" variant="outline" size="sm" className="mt-3" onClick={onRetry}><Search /> Search again</Button> : null}
  </div>;
}

export function DemoReviewStep({ answers, onChange, onNext, onBack, onDemo, evidence, vendor, onRetryVendor, onConfirmInferred }: Props & {
  onBack: () => void; onDemo: (id: string) => void; evidence: Evidence; vendor: VendorCheck; onRetryVendor: () => void;
  onConfirmInferred: (field: FieldKey) => void;
}) {
  const [editing, setEditing] = useState<FieldKey | null>(null);
  return <section className={panel}>
    <h2 className={heading}>Check the facts</h2>
    <p className="mt-2 text-sm text-muted-foreground">Confirm the facts or fill in a demo. Each “Don’t know” becomes a question to ask the vendor. Facts marked “Inferred” were concluded from your description: confirm or change them.</p>
    <div className="mt-6 border-y py-5">
      <p className="mb-3 text-sm font-medium">Fill in a demo</p>
      <div className="flex flex-wrap gap-2">{DEMOS.map((demo) => <Button key={demo.id} variant="outline" onClick={() => onDemo(demo.id)}>{demo.label}</Button>)}</div>
      <p className="mt-3 text-xs text-muted-foreground">Demo scenarios replace the organisation and facts. All demo answers are hand-written.</p>
    </div>
    <VendorPanel answers={answers} vendor={vendor} onRetry={onRetryVendor} />
    <div className="mt-5">
      <Label htmlFor="review-country" className="mb-2 block">Country</Label>
      <CountryCombobox id="review-country" allowUnknown={false} value={answers.country} onChange={(country) => onChange({ ...answers, country })} />
    </div>
    <ul className="divide-y">{CORE_FIELDS.map((field) => {
      const q = QUESTIONS.find((question) => question.field === field);
      if (!q) return null;
      const current: string | string[] = answers[field];
      const values = Array.isArray(current) ? current : current === "unknown" ? [] : [current];
      const open = editing === field;
      const proof = values.length ? evidence[field] : undefined;
      const inferred = proof?.inferred === true;
      return <li key={field} className="py-4" data-testid={`fact-${field}`}>
        <div className="flex items-start justify-between gap-3"><div className="min-w-0">
          <p className="text-sm text-muted-foreground">{q.title}</p>
          <div className="mt-2 flex flex-wrap gap-2">{values.length ? values.map((value) => <span key={value} className={cn("rounded-full border px-3 py-1 text-sm", inferred ? "border-signal-amber/60 bg-signal-amber-soft" : "bg-secondary")}>{labelFor(field, value)}</span>) : <span className="rounded-full border border-dashed px-3 py-1 text-sm">Don’t know</span>}</div>
          {inferred ? <p className="mt-2 flex flex-wrap items-center gap-2 text-xs" data-testid={`inferred-${field}`}>
            <span className="inline-flex items-center gap-1 rounded-sm border border-signal-amber/60 bg-signal-amber-soft px-1.5 py-0.5 font-medium"><Sparkles className="size-3" aria-hidden /> Inferred, please confirm</span>
            <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" aria-label={`Confirm: ${q.title}`} onClick={() => onConfirmInferred(field)}><Check /> Confirm</Button>
          </p> : null}
          {proof?.quote ? <p className="mt-2 text-xs text-muted-foreground">{inferred ? "From " : ""}“{proof.quote}”{proof.url
            ? <> · <a href={proof.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">Vendor’s page</a></> : null}</p> : null}
        </div><Button size="sm" variant="ghost" aria-expanded={open} aria-label={`Change: ${q.title}`} onClick={() => setEditing(open ? null : field)}><Pencil /> {open ? "Done" : "Change"}</Button></div>
        {open ? <div className="mt-4 flex flex-wrap gap-2">{[...q.options.filter((o) => o.value !== "unknown"), ...(field === "org_type" ? [] : [{value: "unknown", label: "Don’t know"}])].map((o) => <Button key={o.value} size="sm" variant={values.includes(o.value) ? "default" : "outline"}
          aria-pressed={values.includes(o.value) || (o.value === "unknown" && values.length === 0)}
          onClick={() => {
            const next = Array.isArray(current) ? o.value === "unknown" ? [] : current.includes(o.value) ? current.filter((v) => v !== o.value) : o.value === q.exclusive ? [o.value] : [...current.filter((v) => v !== q.exclusive), o.value] : o.value;
            onChange({ ...answers, [field]: next } as Answers);
          }}>{o.label}</Button>)}</div> : null}
      </li>;
    })}</ul>
    <div className="mt-6 flex flex-wrap gap-3 border-t pt-6"><Button variant="ghost" size="lg" onClick={onBack}><ArrowLeft /> Back</Button>
      <Button size="lg" onClick={onNext}>Confirm <ArrowRight /></Button></div>
  </section>;
}