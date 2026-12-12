import { ArrowLeft, ArrowRight, Pencil, Quote } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { COUNTRY_NAMES, COUNTRY_OPTIONS } from "@/lib/assessment/country";
import { QUESTIONS, WIZARD_QUESTIONS, labelFor, type Question } from "@/lib/assessment/questions";
import type { Answers, Country, Evidence, FieldKey } from "@/lib/assessment/schema";
import { cn } from "@/lib/utils";

export type FormMode = "wizard" | "review";
type Props = {
  answers: Answers;
  evidence: Evidence;
  onChange: (answers: Answers) => void;
};

function nextValue(question: Question, current: string | string[], picked: string): string | string[] {
  if (!Array.isArray(current)) return picked;
  if (current.includes(picked)) return current.filter((v) => v !== picked);
  if (question.exclusive === undefined) return [...current, picked];
  if (picked === question.exclusive) return [picked];
  return [...current.filter((v) => v !== question.exclusive), picked];
}

export function Options({ question, answers, onChange, big }: Props & { question: Question; big?: boolean }) {
  const current: string | string[] = answers[question.field];
  return (
    <div className={cn("flex flex-wrap", big ? "gap-3" : "gap-2")}>
      {question.options.map((option) => {
        const selected = Array.isArray(current) ? current.includes(option.value) : current === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() =>
              // The option values come from the same enums as the schema.
              onChange({ ...answers, [question.field]: nextValue(question, current, option.value) } as Answers)
            }
            className={cn(
              "cursor-pointer border transition-colors duration-200 ease-out",
              big ? "rounded-full px-5 py-2.5 text-base" : "rounded-full px-3.5 py-1.5 text-sm",
              selected ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function ReadFrom({ evidence, field }: { evidence: Evidence; field: FieldKey }) {
  const read = evidence[field];
  if (!read) return null;
  return (
    <p className="mt-3 flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-sm">
      <Quote className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
      <span className="min-w-0">
        We read this from “{read.quote}”{read.source === "vendor" ? " in the vendor's text" : ""}.
        {read.confidence < 0.7 ? (
          <strong className="ml-1 font-medium text-signal-amber-ink">We're not sure, please confirm.</strong>
        ) : null}
      </span>
    </p>
  );
}

function ToolFields({ answers, evidence, onChange, hideCountry }: Props & { hideCountry?: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="tool-name">Tool name</Label>
        <Input
          id="tool-name"
          value={answers.tool.name}
          placeholder="e.g. ChatGPT"
          className="bg-background"
          onChange={(e) => onChange({ ...answers, tool: { ...answers.tool, name: e.target.value } })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tool-vendor">Vendor</Label>
        <Input
          id="tool-vendor"
          value={answers.tool.vendor ?? ""}
          placeholder="e.g. OpenAI"
          className="bg-background"
          onChange={(e) => onChange({ ...answers, tool: { ...answers.tool, vendor: e.target.value || null } })}
        />
      </div>
      {hideCountry ? null : (
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="country">Which country is your organisation in?</Label>
        <select
          id="country"
          value={answers.country}
          onChange={(e) => onChange({ ...answers, country: e.target.value as Country })}
          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-hidden"
        >
          {COUNTRY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <p className="text-sm text-muted-foreground">
          {answers.country === "unknown"
            ? "The country decides which national rules are added on top of the EU rules."
            : answers.country === "SE" || answers.country === "non_eu"
              ? "Change it if it is wrong."
              : `National rules for ${COUNTRY_NAMES[answers.country]} are not covered yet. You get the EU rules.`}
        </p>
        <ReadFrom evidence={evidence} field="country" />
      </div>
      )}
    </div>
  );
}

function Wizard({ onBack, onSubmit, ...props }: Props & { onBack: () => void; onSubmit: () => void }) {
  const [index, setIndex] = useState(0);
  const total = WIZARD_QUESTIONS.length + 1;
  const question = index === 0 ? undefined : WIZARD_QUESTIONS[index - 1];
  const headingId = "wizard-question";

  return (
    <section className="rounded-2xl border bg-card p-6 shadow-sheet sm:p-8">
      <p className="text-sm text-muted-foreground">
        Question {index + 1} of {total}
      </p>
      <Progress value={((index + 1) / total) * 100} className="mt-2 h-1.5" aria-label="Progress" />
      <div className="mt-8 min-h-56" role="group" aria-labelledby={headingId}>
        <h2 id={headingId} className="font-display text-2xl font-medium tracking-tight">
          {question ? question.title : "Which tool is it?"}
        </h2>
        <p className="mt-2 mb-6 text-sm text-muted-foreground">
          {question
            ? `${question.why}${question.kind === "multi" ? " Pick all that apply." : ""}`
            : "Leave the tool blank if you have not chosen one yet."}
        </p>
        {question ? <Options question={question} big {...props} /> : <ToolFields hideCountry {...props} />}
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3 border-t pt-6">
        <Button variant="ghost" size="lg" onClick={index === 0 ? onBack : () => setIndex(index - 1)}>
          <ArrowLeft /> Back
        </Button>
        {index < total - 1 ? (
          <Button size="lg" onClick={() => setIndex(index + 1)}>
            Next <ArrowRight />
          </Button>
        ) : (
          <Button size="lg" onClick={onSubmit}>
            Get the answer <ArrowRight />
          </Button>
        )}
      </div>
    </section>
  );
}

function Review({ onBack, onSubmit, ...props }: Props & { onBack: () => void; onSubmit: () => void }) {
  const [editing, setEditing] = useState<FieldKey | null>(null);
  const { answers, evidence } = props;

  return (
    <section className="rounded-2xl border bg-card p-6 shadow-sheet sm:p-8">
      <h2 className="font-display text-2xl font-medium tracking-tight">Check what we understood</h2>
      <p className="mt-2 max-w-prose text-sm text-muted-foreground">
        Each fact shows the words it came from. Fix anything that is wrong. “Don't know” is fine:
        it becomes something to find out.
      </p>

      <div className="mt-6 border-t pt-6">
        <ToolFields {...props} />
      </div>

      <ul className="mt-6 divide-y border-t">
        {QUESTIONS.map((question) => {
          const current: string | string[] = answers[question.field];
          const values = Array.isArray(current) ? current : current === "unknown" ? [] : [current];
          const open = editing === question.field;
          return (
            <li key={question.field} className="py-4" data-testid={`fact-${question.field}`}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">{question.title}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {values.length > 0 ? (
                      values.map((value) => (
                        <span
                          key={value}
                          className="rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground"
                        >
                          {labelFor(question.field, value)}
                        </span>
                      ))
                    ) : (
                      <span className="rounded-full border border-signal-amber/60 bg-signal-amber-soft px-3 py-1 text-sm font-medium text-signal-amber-ink">
                        Don't know yet
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-expanded={open}
                  aria-label={`Change: ${question.title}`}
                  onClick={() => setEditing(open ? null : question.field)}
                >
                  <Pencil /> {open ? "Done" : "Change"}
                </Button>
              </div>
              <ReadFrom evidence={evidence} field={question.field} />
              {open ? (
                <div className="mt-4">
                  <Options question={question} {...props} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t pt-6">
        <Button variant="ghost" size="lg" onClick={onBack}>
          <ArrowLeft /> Back
        </Button>
        <Button size="lg" onClick={onSubmit}>
          Confirm <ArrowRight />
        </Button>
      </div>
    </section>
  );
}

export function FormStep({
  mode,
  ...props
}: Props & { mode: FormMode; onBack: () => void; onSubmit: () => void }) {
  return mode === "wizard" ? <Wizard {...props} /> : <Review {...props} />;
}
