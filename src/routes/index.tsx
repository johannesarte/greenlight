import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { DescribeStep, type VendorDoc } from "@/components/assessment/DescribeStep";
import { FormStep, type FormMode } from "@/components/assessment/FormStep";
import { ResultView } from "@/components/assessment/ResultView";
import { Backdrop } from "@/components/Backdrop";
import { guessCountry } from "@/lib/assessment/country";
import { emptyAnswers, type Answers, type Evidence, type FieldKey } from "@/lib/assessment/schema";
import { cn } from "@/lib/utils";

const TITLE = "Greenlight — Can we use this AI tool?";
const DESCRIPTION =
  "For municipalities and companies buying AI tools: describe the tool and get a clear green, amber or red answer under the EU AI Act, GDPR and Swedish law, with the steps that turn it into a yes.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Step = "describe" | "form" | "result";
const STEPS: { id: Step; label: string }[] = [
  { id: "describe", label: "Describe" },
  { id: "form", label: "Check" },
  { id: "result", label: "Decide" },
];

function Index() {
  const [step, setStep] = useState<Step>("describe");
  const [text, setText] = useState("");
  const [vendorDoc, setVendorDoc] = useState<VendorDoc | null>(null);
  const [answers, setAnswers] = useState<Answers>(emptyAnswers);
  const [evidence, setEvidence] = useState<Evidence>({});
  const [formMode, setFormMode] = useState<FormMode>("wizard");

  // Pre-fill the country from the browser when the description did not state it. Always editable.
  const withCountry = (a: Answers): Answers =>
    a.country === "unknown" ? { ...a, country: guessCountry(navigator.languages) } : a;

  const go = (next: Step) => {
    setStep(next);
    window.scrollTo({ top: 0 });
  };
  const current = STEPS.findIndex((s) => s.id === step);

  return (
    <div className="dark relative isolate min-h-screen text-foreground">
      <Backdrop />
      <header className="border-b border-backdrop-foreground/15 text-backdrop-foreground print:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-4">
          <span className="font-display text-lg font-semibold">Greenlight</span>
          <span className="ml-auto hidden text-sm text-backdrop-muted sm:inline">
            EU AI Act · GDPR
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-20 pt-10">
        <h1 className="font-display text-4xl font-semibold leading-tight text-backdrop-foreground sm:text-5xl print:text-foreground">
          Can we use this AI tool?
        </h1>
        <p className="mt-3 max-w-prose text-lg text-backdrop-muted print:hidden">
          For municipalities and companies buying AI tools. A clear green, amber or red, and exactly
          what is missing for a yes. You decide; we make the way there faster.
        </p>

        {/* Paper sheet: everything below the title stays dark ink on paper. */}
        <div className="mt-8 glass-sheet rounded-xl p-4 sm:p-8 print:mt-4 print:p-0">
          <ol className="mb-6 flex print:hidden flex-wrap gap-x-6 gap-y-2 text-sm">
            {STEPS.map((s, i) => (
              <li
                key={s.id}
                aria-current={i === current ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2",
                  i === current ? "font-medium" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full border font-mono text-xs",
                    i <= current && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {i + 1}
                </span>
                {s.label}
              </li>
            ))}
          </ol>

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
    </div>
  );
}
