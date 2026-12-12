import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Ban, Check, FileText, ListChecks, Loader2, Upload, X } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { EXAMPLE_POLICY } from "@/lib/assessment/demos";
import type { PolicyDraft } from "@/lib/assessment/policy";
import { labelFor, questionFor } from "@/lib/assessment/questions";
import { draftPolicyRules } from "@/lib/policy.functions";
import { NO_POLICY, type PolicyState } from "@/lib/saved-check";
import { cn } from "@/lib/utils";
import { Navigation, heading, panel } from "./DemoSteps";

const appliesWhen = (draft: PolicyDraft) => draft.conditions.length === 0 ? "Applies to every AI tool." :
  `Applies when ${draft.conditions.map((c) => `${(questionFor(c.field)?.title ?? c.field).replace(/\?$/, "")}: ${c.values.map((v) => labelFor(c.field, v)).join(" or ")}`).join("; and ")}.`;

/** The organisation's own policy. AI drafts rules from it; only rules a person approves are used. */
export function PolicyStep({ policy, onChange, onNext, onBack }: {
  policy: PolicyState; onChange: (policy: PolicyState) => void; onNext: () => void; onBack: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const draft = useServerFn(draftPolicyRules);
  const read = useMutation({
    mutationFn: async (file: File) => {
      // The reader pulls in its PDF and Word libraries only here, in the browser.
      const { readDocument } = await import("@/lib/read-document");
      const doc = await readDocument(file);
      if (!doc.ok) return { ok: false as const, error: doc.error };
      const result = await draft({ data: { text: doc.text } });
      return result.ok ? { ...result, name: file.name, truncated: doc.truncated } : result;
    },
    onSuccess: (result) => { if (result.ok) onChange({ name: result.name, example: false, drafts: result.drafts, notCheckable: result.notCheckable }); },
  });
  const error = read.isError ? "We couldn't read the policy right now. Try again, or continue without it." : read.data && !read.data.ok ? read.data.error : "";
  const setDraft = (id: string, approved: boolean) => onChange({ ...policy, drafts: policy.drafts.map((d) => d.id === id
    ? approved ? { ...d, approved, approvedOn: new Date().toISOString().slice(0, 10) } : { id: d.id, title: d.title, obligation: d.obligation, quote: d.quote, light: d.light, owner: d.owner, conditions: d.conditions, approved }
    : d) });
  const approved = policy.drafts.filter((d) => d.approved).length;

  return <form className={panel} onSubmit={(e) => { e.preventDefault(); onNext(); }}>
    <h2 className={heading}>Your organisation’s AI policy</h2>
    <p className="mt-3 text-sm text-muted-foreground">Upload the policy as it is. AI turns it into draft rules, each with the sentence it came from. Only the rules you approve are used, and they can only make the answer stricter.</p>
    <div className={cn("mt-6 flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-6 text-center", dragging && "border-primary bg-accent")}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); const file = e.dataTransfer.files[0]; if (file) read.mutate(file); }}>
      {read.isPending ? <p role="status" className="flex items-center gap-2 text-sm"><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> Reading your policy and drafting rules…</p> : <>
        <Upload className="size-7 text-muted-foreground" aria-hidden />
        <p className="text-sm">PDF or Word document</p>
        <Button type="button" variant="outline" onClick={() => input.current?.click()}><Upload /> Choose policy</Button>
      </>}
      <input ref={input} type="file" accept=".pdf,.docx" className="sr-only" aria-label="Policy document"
        onChange={(e) => { const file = e.target.files?.[0]; if (file) read.mutate(file); e.target.value = ""; }} />
    </div>
    {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
    <p className="mt-3 text-xs text-muted-foreground">The text of the policy is sent to an AI service to draft the rules. The file is not stored on a server; the drafts are saved in this browser.</p>

    {policy.name ? <div className="mt-6" data-testid="policy-drafts">
      <div className="flex items-center gap-3 text-sm"><FileText className="size-4 shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 break-words font-medium">{policy.name}</span>
        <Button type="button" size="icon" variant="ghost" aria-label="Remove policy" onClick={() => { read.reset(); onChange(NO_POLICY); }}><X /></Button>
      </div>
      {read.data?.ok && read.data.truncated ? <p className="mt-1 text-xs text-muted-foreground">The policy is long. Only the first 20,000 characters were read.</p> : null}
      <p className="mt-3 text-sm">{policy.drafts.length === 0 ? "No rule that can be checked was found in this policy." : `${approved} of ${policy.drafts.length} draft rules approved.`}</p>
      <ul className="mt-3 space-y-3">{policy.drafts.map((d) => <li key={d.id} className={cn("rounded-lg border border-l-4 p-4", d.approved ? "border-l-layer-policy" : "border-l-border")} data-testid={`draft-${d.id}`}>
        <p className="font-medium">{d.title}</p>
        <p className="mt-1 text-sm">{d.obligation}</p>
        <blockquote className="mt-2 border-l-2 pl-3 text-sm text-muted-foreground">“{d.quote}”</blockquote>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 font-medium text-foreground">{d.light === "red" ? <><Ban className="size-3.5" aria-hidden /> Stops the tool</> : <><ListChecks className="size-3.5" aria-hidden /> Adds a step · {d.owner}</>}</span>
          <span>{appliesWhen(d)}</span>
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" size="sm" variant={d.approved ? "default" : "outline"} aria-pressed={d.approved} onClick={() => setDraft(d.id, !d.approved)}>
            <Check /> {d.approved ? "Approved" : "Approve"}
          </Button>
        </div>
      </li>)}</ul>
      {policy.notCheckable.length ? <div className="mt-5">
        <p className="text-sm font-medium">Not checkable</p>
        <p className="mt-1 text-xs text-muted-foreground">These sentences are too general to turn into a rule. They are left out.</p>
        <ul className="mt-2 space-y-2 text-sm">{policy.notCheckable.map((item) => <li key={item.quote} className="border-l-2 pl-3">
          <span className="text-muted-foreground">“{item.quote}”</span><br /><span className="text-xs">{item.reason}</span>
        </li>)}</ul>
      </div> : null}
    </div> : <div className="mt-6 border-t pt-5">
      <p className="text-sm font-medium">No policy to hand?</p>
      <p className="mt-1 text-sm text-muted-foreground">Go on without one, or try the example policy of a made-up municipality, Exempelkommun.</p>
      <Button type="button" variant={policy.example ? "default" : "outline"} size="sm" className="mt-3" aria-pressed={policy.example}
        onClick={() => onChange({ ...NO_POLICY, example: !policy.example })}>{policy.example ? "Example policy in use" : "Use the example policy"}</Button>
      {policy.example ? <ul className="mt-3 list-disc space-y-1 border-l-4 border-layer-policy pl-8 text-sm text-muted-foreground">
        {EXAMPLE_POLICY.map((rule) => <li key={rule}>{rule}</li>)}
      </ul> : null}
    </div>}
    <Navigation onBack={onBack} />
  </form>;
}
