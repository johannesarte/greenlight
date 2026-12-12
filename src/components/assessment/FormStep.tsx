import { ArrowLeft, ArrowRight, Quote } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QUESTIONS, type Question } from "@/lib/assessment/questions";
import type { Answers, Evidence } from "@/lib/assessment/schema";
import { cn } from "@/lib/utils";

function Pill({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-background hover:bg-accent",
      )}
    >
      {children}
    </button>
  );
}

function nextValue(question: Question, current: string | string[], picked: string): string | string[] {
  if (!Array.isArray(current)) return picked;
  if (current.includes(picked)) return current.filter((v) => v !== picked);
  if (question.exclusive === undefined) return [...current, picked];
  if (picked === question.exclusive) return [picked];
  return [...current.filter((v) => v !== question.exclusive), picked];
}

export function FormStep({
  answers,
  evidence,
  onChange,
  onBack,
  onSubmit,
}: {
  answers: Answers;
  evidence: Evidence;
  onChange: (answers: Answers) => void;
  onBack: () => void;
  onSubmit: () => void;
}) {
  return (
    <section className="rounded-lg border bg-card p-6 shadow-sheet sm:p-8">
      <h2 className="font-display text-2xl font-semibold">Check the facts</h2>
      <p className="mt-2 max-w-prose text-sm text-muted-foreground">
        Thirteen plain questions. “Don't know” is always fine: it makes the answer more cautious,
        and tells you what to find out.
      </p>

      <ol className="mt-8 space-y-8">
        <li className="grid gap-3 sm:grid-cols-[2rem_minmax(0,1fr)]">
          <span className="font-mono text-sm text-muted-foreground">01</span>
          <div className="min-w-0">
            <p className="font-medium">Which tool?</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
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
                  onChange={(e) =>
                    onChange({ ...answers, tool: { ...answers.tool, vendor: e.target.value || null } })
                  }
                />
              </div>
            </div>
          </div>
        </li>

        {QUESTIONS.map((question, index) => {
          const current: string | string[] = answers[question.field];
          const read = evidence[question.field];
          const groupId = `q-${question.field}`;
          return (
            <li key={question.field} className="grid gap-3 sm:grid-cols-[2rem_minmax(0,1fr)]">
              <span className="font-mono text-sm text-muted-foreground">
                {String(index + 2).padStart(2, "0")}
              </span>
              <div className="min-w-0" role="group" aria-labelledby={groupId}>
                <p id={groupId} className="font-medium">
                  {question.title}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {question.why}
                  {question.kind === "multi" ? " Pick all that apply." : ""}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {question.options.map((option) => (
                    <Pill
                      key={option.value}
                      selected={Array.isArray(current) ? current.includes(option.value) : current === option.value}
                      onClick={() =>
                        // The option values come from the same enums as the schema.
                        onChange({
                          ...answers,
                          [question.field]: nextValue(question, current, option.value),
                        } as Answers)
                      }
                    >
                      {option.label}
                    </Pill>
                  ))}
                </div>
                {read ? (
                  <p className="mt-3 flex items-start gap-2 rounded-md bg-muted px-3 py-2 text-sm">
                    <Quote className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                    <span className="min-w-0">
                      We read this from “{read.quote}”.
                      {read.confidence < 0.7 ? (
                        <strong className="ml-1 font-medium text-signal-amber-ink">
                          We're not sure, please confirm.
                        </strong>
                      ) : null}
                    </span>
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-10 flex flex-wrap items-center gap-3 border-t pt-6">
        <Button variant="ghost" size="lg" onClick={onBack}>
          <ArrowLeft /> Back
        </Button>
        <Button size="lg" onClick={onSubmit}>
          Get the answer <ArrowRight />
        </Button>
      </div>
    </section>
  );
}
