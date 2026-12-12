import { ArrowLeft, ArrowRight, FileText, Pencil, Upload, X } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CORE_FIELDS, DEMOS, ORGANISATION_CHOICES } from "@/lib/assessment/demos";
import { QUESTIONS, labelFor } from "@/lib/assessment/questions";
import type { Answers, FieldKey } from "@/lib/assessment/schema";
import { cn } from "@/lib/utils";
import { CountryCombobox } from "./CountryCombobox";

const panel = "rounded-2xl border bg-card p-6 shadow-sheet sm:p-8";
const heading = "font-display text-2xl font-medium";
type Props = { answers: Answers; onChange: (answers: Answers) => void; onNext: () => void };

function Navigation({ onBack }: { onBack?: () => void }) {
  return <div className="mt-8 flex flex-wrap gap-3 border-t pt-6">
    {onBack ? <Button type="button" variant="ghost" size="lg" onClick={onBack}><ArrowLeft /> Back</Button> : null}
    <Button type="submit" size="lg">Next <ArrowRight /></Button>
  </div>;
}

export function OrganisationStep({ answers, onChange, onNext }: Props) {
  const types = ORGANISATION_CHOICES;
  const isPublic = answers.country === "SE" && (answers.org_type === "public_authority" || answers.org_type === "other_public");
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
    {isPublic ? <div className="mt-6 border-l-4 border-layer-policy pl-4">
      <p className="font-medium">Exempelkommun <span className="text-xs text-muted-foreground">· demo organisation</span></p>
      <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-muted-foreground">
        <li>No citizen data to vendors that train on it.</li>
        <li>Only approved vendors.</li>
        <li>The IT manager approves new tools.</li>
      </ul>
    </div> : null}
    <p className="mt-6 text-xs text-muted-foreground">EU rules form the common basis. National additions are currently available for Sweden; other countries need a separate national-law check.</p>
    <Navigation />
  </form>;
}

export function UseCaseStep({ answers, onChange, onNext, onBack, text, onTextChange }: Props & { onBack: () => void; text: string; onTextChange: (text: string) => void }) {
  return <form className={panel} onSubmit={(e) => { e.preventDefault(); onNext(); }}>
    <h2 className={heading}><label htmlFor="use-case">What do you want to use the AI tool for?</label></h2>
    <Textarea id="use-case" className="mt-5 min-h-40 bg-background text-base" value={text}
      placeholder="For example: a chatbot that answers citizens’ questions about building permits."
      onChange={(e) => onTextChange(e.target.value)} />
    <div className="mt-6 grid gap-4 sm:grid-cols-2">
      <div><Label htmlFor="tool-name">Tool name</Label><Input id="tool-name" className="mt-2" value={answers.tool.name}
        onChange={(e) => onChange({ ...answers, tool: { ...answers.tool, name: e.target.value } })} /></div>
      <div><Label htmlFor="tool-vendor">Vendor</Label><Input id="tool-vendor" className="mt-2" value={answers.tool.vendor ?? ""}
        onChange={(e) => onChange({ ...answers, tool: { ...answers.tool, vendor: e.target.value || null } })} /></div>
    </div>
    <Navigation onBack={onBack} />
  </form>;
}

export function DocumentsStep({ file, onFileChange, onNext, onBack }: {
  file: { name: string } | null; onFileChange: (file: { name: string } | null) => void; onNext: () => void; onBack: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const select = (picked: File | undefined) => {
    if (!picked) return;
    if (!/\.(pdf|docx)$/i.test(picked.name)) { setError("Choose a PDF or Word (.docx) document."); return; }
    setError(""); onFileChange({ name: picked.name });
  };
  return <form className={panel} onSubmit={(e) => { e.preventDefault(); onNext(); }}>
    <h2 className={heading}>The vendor’s documents</h2>
    <p className="mt-3 text-sm text-muted-foreground">Add the vendor’s data processing agreement or privacy policy.</p>
    <div className={cn("mt-6 flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-6 text-center", dragging && "border-primary bg-accent")}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); select(e.dataTransfer.files[0]); }}>
      <Upload className="size-7 text-muted-foreground" aria-hidden />
      <p className="text-sm">PDF or Word document</p>
      <Button type="button" variant="outline" onClick={() => input.current?.click()}><Upload /> Choose document</Button>
      <input ref={input} type="file" accept=".pdf,.docx" className="sr-only" aria-label="Vendor document"
        onChange={(e) => { select(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
    {file ? <div className="mt-4 flex items-center gap-3 text-sm"><FileText className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 break-words">{file.name}</span>
      <Button type="button" size="icon" variant="ghost" aria-label="Remove document" onClick={() => onFileChange(null)}><X /></Button>
    </div> : null}
    {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
    <p className="mt-4 text-xs text-muted-foreground">Demo: only the file name is saved in this browser. The document is not uploaded or read.</p>
    <Navigation onBack={onBack} />
  </form>;
}

export function DemoReviewStep({ answers, onChange, onNext, onBack, onDemo }: Props & { onBack: () => void; onDemo: (id: string) => void }) {
  const [editing, setEditing] = useState<FieldKey | null>(null);
  return <section className={panel}>
    <h2 className={heading}>Check the facts</h2>
    <p className="mt-2 text-sm text-muted-foreground">Confirm your answers or fill in a demo. Unknown facts become things to find out.</p>
    <div className="mt-6 border-y py-5">
      <p className="mb-3 text-sm font-medium">Fill in a demo</p>
      <div className="flex flex-wrap gap-2">{DEMOS.map((demo) => <Button key={demo.id} variant="outline" onClick={() => onDemo(demo.id)}>{demo.label}</Button>)}</div>
      <p className="mt-3 text-xs text-muted-foreground">Demo scenarios replace the organisation and facts. All demo answers are hand-written.</p>
    </div>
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
      return <li key={field} className="py-4" data-testid={`fact-${field}`}>
        <div className="flex items-start justify-between gap-3"><div className="min-w-0">
          <p className="text-sm text-muted-foreground">{q.title}</p>
          <div className="mt-2 flex flex-wrap gap-2">{values.length ? values.map((value) => <span key={value} className="rounded-full border bg-secondary px-3 py-1 text-sm">{labelFor(field, value)}</span>) : <span className="rounded-full border border-dashed px-3 py-1 text-sm">Don’t know</span>}</div>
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