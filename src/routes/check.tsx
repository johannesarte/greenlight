import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useState } from "react";

import { DescribeStep, type VendorDoc } from "@/components/assessment/DescribeStep";
import { FormStep, type FormMode } from "@/components/assessment/FormStep";
import { ResultView } from "@/components/assessment/ResultView";
import { guessCountry } from "@/lib/assessment/country";
import { emptyAnswers, type Answers, type Evidence, type FieldKey } from "@/lib/assessment/schema";
import { cn } from "@/lib/utils";

const TITLE = "Start a check — Greenlight";
const DESCRIPTION =
  "Describe the AI tool you want to use, check the facts and get a green, amber or red answer with the steps that are missing for a yes.";

export const Route = createFileRoute("/check")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CheckFlow,
});

type Step = "describe" | "form" | "result";
const STEPS: { id: Step; label: string }[] = [
  { id: "describe", label: "Describe" },
  { id: "form", label: "Check" },
  { id: "result", label: "Decide" },
];

function CheckFlow() {
  const [step, setStep] = useState<Step>("describe");
  const [back, setBack] = useState(false);
  const [text, setText] = useState("");
  const [vendorDoc, setVendorDoc] = useState<VendorDoc | null>(null);
  const [answers, setAnswers] = useState<Answers>(emptyAnswers);
  const [evidence, setEvidence] = useState<Evidence>({});
  const [formMode, setFormMode] = useState<FormMode>("wizard");

  // Pre-fill the country from the browser when the description did not state it. Always editable.
  const withCountry = (a: Answers): Answers =>
    a.country === "unknown" ? { ...a, country: guessCountry(navigator.languages) } : a;

  const current = STEPS.findIndex((s) => s.id === step);
  const go = (next: Step) => {
    setBack(STEPS.findIndex((s) => s.id === next) < current);
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  return (
    <main className="mx-auto max-w-3xl overflow-x-clip px-5 pb-24 pt-12 sm:pt-16">
      <h1 className="text-center font-display text-4xl font-medium tracking-tight sm:text-5xl print:text-left">
        Can we use this AI tool?
      </h1>

      <ol className="mx-auto mt-8 mb-8 flex w-fit max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-full border bg-card px-4 py-2 text-sm shadow-sheet print:hidden">
        {STEPS.map((s, i) => (
          <li
            key={s.id}
            aria-current={i === current ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 transition-colors duration-300 ease-out",
              i === current ? "font-medium text-primary" : "text-muted-foreground",
            )}
          >
            {i > 0 ? <span aria-hidden className="mr-1 h-px w-5 bg-border sm:w-8" /> : null}
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full border text-xs transition-colors duration-300 ease-out",
                i === current && "border-primary bg-primary text-primary-foreground",
                i < current && "border-primary text-primary",
              )}
            >
              {i < current ? <Check className="size-3.5" aria-label="Done" /> : i + 1}
            </span>
            {s.label}
          </li>
        ))}
      </ol>

      {/* Steps slide in from the side they sit on in the indicator. */}
      <div
        key={step}
        className={cn(
          "animate-in fade-in duration-300 ease-out motion-reduce:animate-none print:animate-none",
          back ? "slide-in-from-left-6" : "slide-in-from-right-6",
        )}
      >
        {step === "describe" ? (
          <DescribeStep
            text={text}
            onTextChange={setText}
            vendorDoc={vendorDoc}
            onVendorDocChange={setVendorDoc}
            onRead={(read, readEvidence) => {
              setAnswers(withCountry(read));
              setEvidence(readEvidence);
              setFormMode("review");
              go("form");
            }}
            onSkip={() => {
              setEvidence({});
              setAnswers(withCountry);
              setFormMode("wizard");
              go("form");
            }}
          />
        ) : null}
        {step === "form" ? (
          <FormStep
            mode={formMode}
            answers={answers}
            evidence={evidence}
            onChange={(next) => {
              // A fact the user changes is their own answer, so its quote no longer applies.
              setEvidence((old) =>
                Object.fromEntries(
                  Object.entries(old).filter(
                    ([key]) => next[key as FieldKey] === answers[key as FieldKey],
                  ),
                ),
              );
              setAnswers(next);
            }}
            onBack={() => go("describe")}
            onSubmit={() => go("result")}
          />
        ) : null}
        {step === "result" ? (
          <ResultView
            answers={answers}
            evidence={evidence}
            onEdit={() => {
              setFormMode("review");
              go("form");
            }}
            onRestart={() => {
              setText("");
              setVendorDoc(null);
              setAnswers(emptyAnswers());
              setEvidence({});
              go("describe");
            }}
          />
        ) : null}
      </div>
    </main>
  );
}
