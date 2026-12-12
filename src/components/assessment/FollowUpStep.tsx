import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { questionFor } from "@/lib/assessment/questions";
import type { Answers, FieldKey } from "@/lib/assessment/schema";

import { heading, panel } from "./DemoSteps";
import { Options } from "./FormStep";

/** One fact the description left open, per screen. Leaving it unanswered keeps it as "Don't know". */
export function FollowUpStep({ answers, onChange, fields, index, onBack, onNext, onSkipAll }: {
  answers: Answers; onChange: (answers: Answers) => void; fields: readonly FieldKey[]; index: number;
  onBack: () => void; onNext: (skipped: boolean) => void; onSkipAll: () => void;
}) {
  const field = fields[index];
  const question = field ? questionFor(field) : undefined;
  if (!field || !question) return null;
  const value: string | readonly string[] = answers[field];
  const answered = typeof value === "string" ? value !== "unknown" : value.length > 0;
  // "Don't know" is the skip button, so it is not offered as a choice.
  const asked = { ...question, options: question.options.filter((o) => o.value !== "unknown") };
  const last = index + 1 === fields.length;

  return <form className={panel} data-testid="follow-up" onSubmit={(e) => { e.preventDefault(); onNext(!answered); }}>
    <p className="eyebrow">Question {index + 1} of {fields.length} · not in your description</p>
    <Progress className="mt-3 h-1" value={((index + 1) / fields.length) * 100} aria-label="Follow-up questions" />
    <h2 className={`${heading} mt-6`}>{question.title}</h2>
    <p className="mt-2 text-sm text-muted-foreground">{question.why}{question.kind === "multi" ? " Choose all that apply." : ""}</p>
    <div className="mt-6"><Options big question={asked} answers={answers} evidence={{}} onChange={onChange} /></div>
    <div className="mt-8 flex flex-wrap items-center gap-3 border-t pt-6">
      <Button type="button" variant="ghost" size="lg" onClick={onBack}><ArrowLeft /> Back</Button>
      <Button type="submit" size="lg" variant={answered ? "default" : "outline"}>{answered ? (last ? "Done" : "Next") : "Don’t know, skip"} <ArrowRight /></Button>
      {last ? null : <Button type="button" variant="link" className="ml-auto text-muted-foreground" onClick={onSkipAll}>Skip the rest</Button>}
    </div>
  </form>;
}
