import { Ban, CircleCheck, Copy, ExternalLink, Mail } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { COUNTRY_OPTIONS } from "@/lib/assessment/country";
import { canTick, type Assessment, type FiredRule } from "@/lib/assessment/engine";
import { ASK_QUESTION, questionFor } from "@/lib/assessment/questions";
import type { Answers, FieldKey } from "@/lib/assessment/schema";
import { cn } from "@/lib/utils";

function WhyDetails({ rule }: { rule: FiredRule }) {
  const [open, setOpen] = useState(false);
  return <div className="mt-1.5">
    <button type="button" aria-expanded={open} aria-label={`Why? ${rule.title}`} onClick={() => setOpen(!open)}
      className="cursor-pointer text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">Why?</button>
    {open ? <div className="mt-2 border-l-2 pl-3 text-xs text-muted-foreground" data-testid={`requirement-source-${rule.id}`}>
      <p className="font-medium text-foreground">{rule.title}</p>
      <p className="mt-1">
        <strong className="font-medium text-foreground">
          {rule.layer === "law" ? "If unmet, compliance is at risk under: " : rule.layer === "policy" ? "Internal policy, not a law: " : "Recommendation, not a legal requirement: "}
        </strong>
        {rule.law} · {rule.article}
      </p>
      {rule.quote ? <p className="mt-1">From your policy: “{rule.quote}”</p> : null}
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        {rule.source_url ? <a href={rule.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground">
          {rule.layer === "law" ? "Read the law" : "Read the source"} <ExternalLink className="size-3" aria-hidden />
        </a> : null}
        <span>{rule.id} · {rule.quote ? "Approved" : "Reviewed"}: {rule.reviewed}</span>
      </p>
    </div> : null}
  </div>;
}

function Action({ rule, onTick }: { rule: FiredRule; onTick: (done: boolean) => void }) {
  const blocks = rule.then.light === "red";
  return <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-4" data-testid={`action-${rule.id}`}>
    {blocks
      // A blocker is cleared by changing the plan, not by ticking a box: the light follows the facts.
      ? <Ban className="mt-0.5 size-5 text-signal-red" aria-hidden />
      : <Checkbox id={`step-${rule.id}`} className="mt-0.5 size-5" checked={rule.done} onCheckedChange={(on) => onTick(on === true)} />}
    <div className={cn("min-w-0", rule.done && "text-muted-foreground")}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        {blocks
          ? <p className="font-medium">{rule.then.obligation}</p>
          : <label htmlFor={`step-${rule.id}`} className={cn("cursor-pointer font-medium", rule.done && "line-through")}>{rule.then.obligation}</label>}
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
        <span className={cn("rounded-sm border px-1.5 py-0.5 font-medium", blocks ? "border-signal-red/40 bg-signal-red-soft" : "border-signal-amber/50 bg-signal-amber-soft")}>
          {blocks ? "Blocks yes" : "Needed"}
        </span>
        {rule.then.owner ? <span className="rounded-sm border px-1.5 py-0.5 text-muted-foreground">{rule.then.owner}</span> : null}
      </p>
      {blocks && rule.then.fix ? <p className="mt-2 text-sm"><strong className="font-medium">What would change this:</strong> {rule.then.fix}</p> : null}
      <WhyDetails rule={rule} />
    </div>
  </li>;
}

// Only these go in the email: the rest are for the organisation itself to answer.
const FOR_VENDOR: readonly FieldKey[] = ["data_location", "vendor_trains_on_data", "dpa_signed", "human_override", "data_categories",
  "vendor_staff_access", "retention", "vendor_jurisdiction", "subprocessors", "gpai_code_signed", "vendor_terms"];

function vendorEmail(toolName: string, questions: string[]): string {
  return [
    `Subject: Questions about ${toolName} before we decide`, "",
    "Hello,", "",
    `We are considering using ${toolName} in our organisation. Before we can decide, we need to understand how it handles our data. Could you help us with the following questions?`, "",
    ...questions.map((q, i) => `${i + 1}. ${q}`), "",
    "If the answers are in your documentation, a link to the right page is enough.", "",
    "Thank you for your help.", "", "Kind regards,",
  ].join("\n");
}

/** Directly under the light: what the organisation must do, and what it still has to find out. */
export function NextSteps({ result, answers, doneIds, onDoneChange, onAnswer }: {
  result: Assessment; answers: Answers; doneIds: string[];
  onDoneChange: (ids: string[]) => void; onAnswer: (answers: Answers) => void;
}) {
  const blockers = result.fired.filter((r) => r.then.light === "red");
  const steps = result.fired.filter(canTick);
  const actions = [...blockers, ...steps];
  const done = steps.filter((r) => r.done).length;
  const left = actions.length - done;
  const questions = result.unknownFields;
  const toolName = answers.tool.name.trim() || "your AI tool";
  const forVendor = questions.filter((f) => FOR_VENDOR.includes(f));
  const email = vendorEmail(toolName, forVendor.map((f) => ASK_QUESTION[f]));
  const answer = (field: FieldKey, value: string) => {
    const multi = Array.isArray(answers[field]);
    onAnswer({ ...answers, [field]: multi ? [value] : value } as Answers);
  };

  if (left === 0 && questions.length === 0 && actions.length === 0) return <section data-testid="next-steps"
    className="flex items-center gap-3 rounded-2xl border bg-card p-6 shadow-sheet sm:p-8">
    <CircleCheck className="size-6 shrink-0 text-signal-green" aria-hidden />
    <p className="font-display text-xl font-medium tracking-tight">Nothing left – you’re clear to go</p>
  </section>;

  return <div className="space-y-6" data-testid="next-steps">
    <section className="rounded-2xl border bg-card p-6 shadow-sheet sm:p-8" aria-labelledby="left-to-fix">
      <h3 id="left-to-fix" className="font-display text-xl font-medium tracking-tight">What’s left to fix ({left})</h3>
      {actions.length > 0 ? <>
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <Progress className="h-1.5" value={(done / actions.length) * 100} aria-label="Actions done" />
          <p className="text-sm text-muted-foreground" data-testid="actions-progress">{done} of {actions.length} done</p>
        </div>
        {left === 0 && questions.length === 0 ? <p className="mt-4 flex items-center gap-2 font-medium">
          <CircleCheck className="size-5 text-signal-green" aria-hidden /> Nothing left – you’re clear to go
        </p> : null}
        <ul className="mt-2 divide-y">
          {actions.map((rule) => <Action key={rule.id} rule={rule}
            onTick={(on) => onDoneChange(on ? [...doneIds, rule.id] : doneIds.filter((id) => id !== rule.id))} />)}
        </ul>
      </> : <p className="mt-2 text-sm text-muted-foreground">No actions so far. Answer the questions below to be sure.</p>}
    </section>

    {questions.length > 0 ? <section className="rounded-2xl border bg-card p-6 shadow-sheet sm:p-8" aria-labelledby="vendor-questions">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-sm:grid-cols-1">
        <div className="min-w-0">
          <h3 id="vendor-questions" className="font-display text-xl font-medium tracking-tight">Questions to ask the vendor ({questions.length})</h3>
          <p className="mt-1 text-sm text-muted-foreground">Each “Don’t know” is a question. Answer one and the light updates.</p>
        </div>
        {forVendor.length > 0 ? <Dialog>
          <DialogTrigger asChild><Button variant="outline" size="sm"><Mail /> Copy email to vendor</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Email to the vendor</DialogTitle>
              <DialogDescription>A ready draft with the questions only the vendor can answer. Edit it before you send it.</DialogDescription>
            </DialogHeader>
            <Textarea readOnly aria-label="Email text" className="min-h-72 text-sm" value={email} />
            <DialogFooter>
              <Button onClick={() => navigator.clipboard.writeText(email)
                .then(() => toast.success("Email copied"))
                .catch(() => toast.error("Couldn't copy. Select the text instead."))}><Copy /> Copy</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog> : null}
      </div>
      <ul className="mt-3 divide-y">
        {questions.map((field) => {
          const options = field === "country" ? COUNTRY_OPTIONS : questionFor(field)?.options ?? [];
          return <li key={field} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-center" data-testid={`question-${field}`}>
            <div className="min-w-0">
              <label htmlFor={`answer-${field}`} className="font-medium">{ASK_QUESTION[field]}</label>
              {FOR_VENDOR.includes(field) ? null : <p className="mt-0.5 text-xs text-muted-foreground">For you to answer, not the vendor.</p>}
            </div>
            <select id={`answer-${field}`} value="" onChange={(e) => { if (e.target.value) answer(field, e.target.value); }}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden">
              <option value="">Answer…</option>
              {options.filter((o) => o.value !== "unknown").map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </li>;
        })}
      </ul>
    </section> : null}
  </div>;
}
