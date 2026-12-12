import { Ban, Check, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";

import type { DataGuideAnswer } from "@/lib/assessment/engine";
import { labelFor, questionFor } from "@/lib/assessment/questions";
import type { Light } from "@/lib/assessment/rules";
import type { Answers, Evidence, FieldKey } from "@/lib/assessment/schema";
import { cn } from "@/lib/utils";

type FactField =
  | "vendor_trains_on_data"
  | "vendor_staff_access"
  | "retention"
  | "subprocessors"
  | "data_location"
  | "vendor_jurisdiction"
  | "gpai_code_signed";

const USE: FactField[] = [
  "vendor_trains_on_data",
  "vendor_staff_access",
  "retention",
  "subprocessors",
];
const WHERE: FactField[] = ["data_location", "vendor_jurisdiction", "gpai_code_signed"];
const GUIDE: Record<Light, { word: string; icon: typeof Check; tone: string }> = {
  green: { word: "Go", icon: Check, tone: "border-signal-green/40 bg-signal-green-soft" },
  amber: {
    word: "After steps",
    icon: ListChecks,
    tone: "border-signal-amber/50 bg-signal-amber-soft",
  },
  red: { word: "Stop", icon: Ban, tone: "border-signal-red/40 bg-signal-red-soft" },
};
const TIPS = [
  "Remove names and identity numbers before pasting text in.",
  "Use the business version with training switched off.",
  "Keep chat history off where you can.",
  "Never paste passwords or keys.",
];

function Fact({
  field,
  answers,
  evidence,
}: {
  field: FieldKey & FactField;
  answers: Answers;
  evidence: Evidence;
}) {
  const value = answers[field];
  const read = evidence[field];
  return (
    <li className="py-3" data-testid={`data-${field}`}>
      <p className="text-sm text-muted-foreground">{questionFor(field)?.title}</p>
      {value === "unknown" ? (
        <p className="mt-0.5 font-medium text-signal-amber-ink">Unknown. Ask the vendor.</p>
      ) : (
        <>
          <p className="mt-0.5 font-medium">{labelFor(field, value)}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {read
              ? read.quote ? `${read.source ? "From the vendor's published terms" : "From your description"}: “${read.quote}”` : "Inferred from your description"
              : "Your answer"}
            {read?.url ? <> · <a href={read.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">Source</a></> : null}
          </p>
        </>
      )}
    </li>
  );
}

export function DataCard({
  answers,
  evidence,
  guide,
  onEdit,
  coreOnly = false,
}: {
  answers: Answers;
  evidence: Evidence;
  guide: DataGuideAnswer[];
  onEdit: () => void;
  coreOnly?: boolean;
}) {
  return (
    <section data-testid="data-card" className="rounded-2xl border bg-card p-6 shadow-sheet sm:p-8">
      <h3 className="font-display text-xl font-medium tracking-tight">
        What the tool does with your data
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {coreOnly ? "Based on the facts you confirmed. A fact with a quote comes from the vendor’s own published terms." : "Each fact shows where it comes from: the vendor's text, your description or your own answer."}
      </p>

      <div className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <div className="min-w-0">
          <h4 className="font-medium">1. What happens to it</h4>
          <ul className="mt-1 divide-y">
            {(coreOnly ? USE.filter((f) => f === "vendor_trains_on_data") : USE).map((field) => (
              <Fact key={field} field={field} answers={answers} evidence={evidence} />
            ))}
          </ul>
        </div>
        <div className="min-w-0">
          <h4 className="font-medium">2. Where it is stored</h4>
          <ul className="mt-1 divide-y">
            {(coreOnly ? WHERE.filter((f) => f === "data_location") : WHERE).map((field) => (
              <Fact key={field} field={field} answers={answers} evidence={evidence} />
            ))}
          </ul>
          <Button
            type="button"
            variant="link"
            onClick={onEdit}
            className="mt-3 cursor-pointer text-sm underline underline-offset-2 print:hidden"
          >
            Change these facts
          </Button>
        </div>
      </div>

      <h4 className="mt-8 font-medium">3. Which data you can put in</h4>
      <p className="mt-1 text-sm text-muted-foreground">
        Applies once the overall answer above is a yes.
      </p>
      <ul className="mt-3 divide-y border-y">
        {guide.map((row) => {
          const { word, icon: Icon, tone } = GUIDE[row.light];
          return (
            <li
              key={row.id}
              data-testid={`guide-${row.id}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 py-3"
            >
              <div className="min-w-0">
                <p className="font-medium">{row.label}</p>
                <p className="text-xs text-muted-foreground">{row.examples}</p>
              </div>
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-sm font-medium",
                  tone,
                )}
              >
                <Icon className="size-3.5" aria-hidden /> {word}
              </span>
              <p className="col-span-2 text-sm">{row.text}</p>
            </li>
          );
        })}
      </ul>

      <h4 className="mt-6 text-sm font-medium">Good habits</h4>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
        {TIPS.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
    </section>
  );
}
