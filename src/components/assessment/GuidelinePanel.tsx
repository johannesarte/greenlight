import { Check, Copy, Download, ExternalLink, Loader2, Plus, Sparkles } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { encodeGuideline } from "@/lib/approved-tools";
import { SECTIONS, rewritableLines, type Guideline, type SectionId } from "@/lib/assessment/guideline";
import { rewriteGuideline } from "@/lib/guideline.functions";
import { cn } from "@/lib/utils";

/** Click to edit; Enter or leaving the field saves, Escape cancels. An emptied line is removed. */
function Editable({ value, label, readOnly, className, onSave }: {
  value: string; label: string; readOnly: boolean; className?: string; onSave: (text: string) => void;
}) {
  const [editing, setEditing] = useState(value === "");
  const [draft, setDraft] = useState(value);
  if (readOnly) return <span className={className}>{value}</span>;
  // A span, not a button: a button cannot wrap across lines, which breaks the list bullets.
  const start = () => { setDraft(value); setEditing(true); };
  if (!editing) return <span role="button" tabIndex={0} title="Click to edit" onClick={start}
    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); start(); } }}
    className={cn("-mx-1.5 cursor-text rounded-sm box-decoration-clone px-1.5 hover:bg-muted focus-visible:bg-muted print:mx-0 print:px-0", className)}>{value}</span>;
  const commit = () => { setEditing(false); if (draft.trim() !== value) onSave(draft.trim()); };
  return <Textarea autoFocus aria-label={label} rows={2} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
    onKeyDown={(e) => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); commit(); }
      if (e.key === "Escape") { setEditing(false); if (value === "") onSave(""); }
    }} className="mt-1 min-h-0 text-[0.9375rem]" />;
}

const BADGE = "col-start-1 row-start-1 inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium";

/** The guideline as a printed page. With `onChange` and no approval yet, every section can be edited in place. */
export function GuidelineDocument({ guideline, onChange }: { guideline: Guideline; onChange?: (next: Guideline) => void }) {
  const approval = guideline.approval;
  const readOnly = !onChange || approval !== undefined;
  const setLine = (section: SectionId, id: string, text: string) => {
    const lines = guideline.sections[section];
    onChange?.({ ...guideline, sections: { ...guideline.sections,
      [section]: text ? lines.map((l) => (l.id === id ? { ...l, text, edited: true } : l)) : lines.filter((l) => l.id !== id) } });
  };
  const addLine = (section: SectionId) => onChange?.({ ...guideline, sections: { ...guideline.sections,
    [section]: [...guideline.sections[section], { id: `own-${section}-${guideline.sections[section].length}-${Date.now()}`, text: "", edited: true }] } });

  return <article data-testid="guideline-doc" className="relative bg-card px-6 py-10 text-[0.9375rem] leading-relaxed text-foreground sm:px-12 sm:py-14 print:p-0">
    {approval ? null : <div aria-hidden className="pointer-events-none fixed inset-0 hidden items-center justify-center print:flex">
      <span className="-rotate-30 text-[9rem] font-semibold tracking-widest text-foreground/10">DRAFT</span>
    </div>}
    <p className="inline-grid" data-testid="guideline-status" data-state={approval ? "approved" : "draft"}>
      <span aria-hidden={approval !== undefined} className={cn(BADGE, "border-signal-amber/50 bg-signal-amber-soft transition-opacity duration-300 ease-out motion-reduce:transition-none", approval && "opacity-0 print:hidden")}>
        DRAFT – not approved
      </span>
      {approval ? <span className={cn(BADGE, "border-signal-green/40 bg-signal-green-soft animate-in fade-in duration-300 motion-reduce:animate-none print:animate-none")}>
        <Check className="size-4" aria-hidden /> Approved by {approval.by}, {approval.on}
      </span> : null}
    </p>
    <h2 className="mt-4 text-[1.75rem] leading-tight font-semibold tracking-tight">
      <Editable value={guideline.title} label="Title" readOnly={readOnly} onSave={(title) => { if (title) onChange?.({ ...guideline, title }); }} />
    </h2>

    {SECTIONS.map(({ id, title, empty }) => <section key={id} className="mt-7 break-inside-avoid print:mt-4" data-testid={`guideline-${id}`}>
      <h3 className="text-xl font-semibold">{title}</h3>
      {guideline.sections[id].length > 0 ? <ul className="mt-2 list-disc space-y-1 pl-5">
        {guideline.sections[id].map((line) => <li key={line.id}>
          <Editable value={line.text} label={`${title} line`} readOnly={readOnly} onSave={(text) => setLine(id, line.id, text)} />
          {line.ref ? <span className="text-muted-foreground"> ({line.ref})</span> : null}
        </li>)}
      </ul> : <p className="mt-2 text-muted-foreground">{empty}</p>}
      {readOnly ? null : <Button type="button" variant="ghost" size="sm" onClick={() => addLine(id)}
        className="mt-1 -ml-2 h-7 gap-1 px-2 text-xs text-muted-foreground print:hidden"><Plus className="size-3.5" aria-hidden /> Add a line<span className="sr-only"> to {title}</span></Button>}
    </section>)}

    <section className="mt-7 print:mt-4" data-testid="guideline-based-on">
      <h3 className="text-xl font-semibold">Based on</h3>
      <ul className="mt-2 space-y-1 text-sm">
        {guideline.basedOn.map((rule) => <li key={rule.id} className="break-inside-avoid">
          {rule.title} <span className="text-muted-foreground">· {rule.law}, {rule.article} · {rule.id}</span>
          {rule.url ? <> · <a href={rule.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">Source <ExternalLink className="size-3" aria-hidden /></a></> : null}
        </li>)}
      </ul>
    </section>
    <p className="mt-8 border-t pt-4 text-sm print:mt-4 print:pt-2 text-muted-foreground">Decided on {guideline.decidedOn} · Review by {guideline.reviewBy}</p>
  </article>;
}

/** Side panel on desktop, full-screen on a phone. While it is open, printing the page prints the guideline. */
export function GuidelinePanel({ open, onOpenChange, guideline, onChange, onApprove }: {
  open: boolean; onOpenChange: (open: boolean) => void; guideline: Guideline;
  /** Leave out for a guideline that is only shown. */
  onChange?: (next: Guideline) => void; onApprove?: (approved: Guideline) => void;
}) {
  const [name, setName] = useState("");
  const [polishing, setPolishing] = useState(false);
  const downloadOnApprove = useRef(false);
  const rewrite = useServerFn(rewriteGuideline);
  const approved = guideline.approval !== undefined;
  const editable = onChange !== undefined && !approved;

  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add("print-guideline");
    return () => document.documentElement.classList.remove("print-guideline");
  }, [open]);
  // Approving also downloads: print only once the approved badge has replaced the draft one.
  useEffect(() => {
    if (!approved || !downloadOnApprove.current) return;
    downloadOnApprove.current = false;
    const frame = requestAnimationFrame(() => window.print());
    return () => cancelAnimationFrame(frame);
  }, [approved]);

  const polish = async () => {
    const lines = rewritableLines(guideline);
    if (lines.length === 0) { toast.info("Nothing to reword: the remaining lines are rules or your own edits."); return; }
    setPolishing(true);
    const result = await rewrite({ data: { lines } }).catch(() => ({ ok: false as const, error: "We couldn't smooth the wording right now." }));
    setPolishing(false);
    if (!result.ok) { toast.error(result.error); return; }
    let changed = 0;
    const sections = { ...guideline.sections };
    for (const { id } of SECTIONS) sections[id] = sections[id].map((line) => {
      const text = line.fixed || line.edited ? undefined : result.lines[line.id];
      if (text === undefined || text === line.text) return line;
      changed += 1;
      return { ...line, text };
    });
    onChange?.({ ...guideline, sections });
    toast.success(changed > 0 ? `${changed} ${changed === 1 ? "line" : "lines"} reworded. Rules and legal references are unchanged.` : "The wording already reads well.");
  };
  const copyLink = () => navigator.clipboard.writeText(`${window.location.origin}/guideline#${encodeGuideline(guideline)}`)
    .then(() => toast.success("Link copied"))
    .catch(() => toast.error("Couldn't copy the link."));

  return <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent side="right" aria-describedby="guideline-hint"
      className="guideline-sheet paper w-full text-foreground gap-0 overflow-y-auto bg-card p-0 data-[state=closed]:duration-200 data-[state=open]:duration-250 motion-reduce:animate-none sm:max-w-2xl print:[&>button]:hidden">
      <SheetTitle className="sr-only">Usage guideline</SheetTitle>
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b bg-card/95 py-3 pr-12 pl-6 sm:pl-12 print:hidden">
        {editable ? <Button variant="outline" size="sm" disabled={polishing} onClick={polish}>
          {polishing ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles aria-hidden />} Smooth the wording
        </Button> : null}
        <Button variant="outline" size="sm" onClick={() => window.print()}><Download aria-hidden /> {approved ? "Download PDF" : "Download draft"}</Button>
        {approved ? <Button variant="outline" size="sm" onClick={copyLink}><Copy aria-hidden /> Copy link</Button> : null}
      </div>
      <SheetDescription id="guideline-hint" className="px-6 pt-4 text-xs sm:px-12 print:hidden">
        {editable ? "Click any line to change it. " : ""}To save a PDF, choose “Save as PDF” in the print dialog.{approved ? "" : " A draft is printed with a DRAFT watermark."}
      </SheetDescription>
      <GuidelineDocument guideline={guideline} {...(onChange ? { onChange } : {})} />
      {onApprove && !approved ? <form className="border-t px-6 py-6 sm:px-12 print:hidden"
        onSubmit={(e) => { e.preventDefault(); if (name.trim()) { downloadOnApprove.current = true; onApprove({ ...guideline, approval: { by: name.trim(), on: new Date().toISOString().slice(0, 10) } }); } }}>
        <Label htmlFor="approved-by">Approved by (name and role)</Label>
        <Input id="approved-by" className="mt-2" value={name} onChange={(e) => setName(e.target.value)} placeholder="Anna Berg, IT manager" maxLength={120} />
        <Button type="submit" className="mt-4" disabled={!name.trim()}><Download aria-hidden /> Approve and download guideline</Button>
      </form> : null}
    </SheetContent>
  </Sheet>;
}

/** Guidelines approved in this browser. */
export function ApprovedTools({ list, onView, onRemove }: { list: readonly Guideline[]; onView: (g: Guideline) => void; onRemove: (id: string) => void }) {
  if (list.length === 0) return null;
  return <section aria-labelledby="approved-tools" data-testid="approved-tools" className="mt-8 rounded-2xl border bg-card p-6 shadow-sheet sm:p-8 print:hidden">
    <h2 id="approved-tools" className="font-display text-xl font-medium tracking-tight">Approved tools</h2>
    <p className="mt-1 text-sm text-muted-foreground">Tools with an approved usage guideline. Stored in this browser only.</p>
    <ul className="mt-3 divide-y">
      {list.map((g) => <li key={g.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3 max-sm:grid-cols-1">
        <div className="min-w-0">
          <p className="truncate font-medium">{g.tool}</p>
          <p className="text-sm text-muted-foreground">{g.purpose} · Approved {g.approval?.on}{g.approval ? ` by ${g.approval.by}` : ""}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => onView(g)}>View guideline<span className="sr-only"> for {g.tool}</span></Button>
          <Button variant="ghost" size="sm" onClick={() => onRemove(g.id)}>Remove<span className="sr-only"> {g.tool}</span></Button>
        </div>
      </li>)}
    </ul>
  </section>;
}
