import { Check } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { DescribeStep, type VendorDoc } from "@/components/assessment/DescribeStep";
import { ExamplePreview } from "@/components/assessment/ExamplePreview";
import { FormStep, type FormMode } from "@/components/assessment/FormStep";
import { ResultView } from "@/components/assessment/ResultView";
import { CountryStep, OrgStep } from "@/components/assessment/SetupStep";
import { COUNTRY_NAMES, guessCountry } from "@/lib/assessment/country";
import { labelFor } from "@/lib/assessment/questions";
import { emptyAnswers, type Answers, type Evidence, type FieldKey } from "@/lib/assessment/schema";
import { loadCheck, saveCheck } from "@/lib/saved-check";
import { cn } from "@/lib/utils";

type Step = "country" | "org" | "describe" | "form" | "result";
const STEPS: { id: Step; label: string }[] = [
  { id: "country", label: "Country" },
  { id: "org", label: "Organisation" },
  { id: "describe", label: "Describe" },
  { id: "form", label: "Check" },
  { id: "result", label: "Decide" },
];

function StepButton({
  enabled,
  label,
  onClick,
  children,
}: {
  enabled: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  if (!enabled) return <span className="flex items-center gap-2">{children}</span>;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex cursor-pointer items-center gap-2 rounded-full transition-colors duration-200 ease-out hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-hidden"
    >
      {children}
    </button>
  );
}

/** The whole country → organisation → describe → check → decide flow. `children` shows below it until the check starts. */
export function CheckFlow({ children }: { children?: ReactNode }) {
  const [step, setStep] = useState<Step>("country");
  const [back, setBack] = useState(false);
  const [text, setText] = useState("");
  const [vendorDoc, setVendorDoc] = useState<VendorDoc | null>(null);
  const [answers, setAnswers] = useState<Answers>(emptyAnswers);
  const [evidence, setEvidence] = useState<Evidence>({});
  // The example stops cycling while the visitor works in the input card.
  const [typing, setTyping] = useState(false);
  const [reading, setReading] = useState(false);
  const [formMode, setFormMode] = useState<FormMode>("wizard");

  // Furthest step reached: every step up to it can be opened from the indicator.
  const [reached, setReached] = useState(0);
  const [loaded, setLoaded] = useState(false);

  // After mount, so server and browser HTML match: bring back the check saved in this browser,
  // and pre-fill the country from the browser's language when none is chosen. Always editable.
  useEffect(() => {
    const saved = loadCheck();
    if (saved) {
      setText(saved.text);
      setVendorDoc(saved.vendorDoc);
      setEvidence(saved.evidence);
      setFormMode(saved.formMode);
      setReached(saved.reached);
    }
    const base = saved?.answers ?? emptyAnswers();
    setAnswers(
      base.country === "unknown" ? { ...base, country: guessCountry(navigator.languages) } : base,
    );
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) saveCheck({ answers, evidence, text, vendorDoc, formMode, reached });
  }, [loaded, answers, evidence, text, vendorDoc, formMode, reached]);
  // Until the check starts, the page keeps its example, intro and landing sections.
  const intro = step === "country" || step === "org" || step === "describe";

  const current = STEPS.findIndex((s) => s.id === step);
  const go = (next: Step) => {
    const index = STEPS.findIndex((s) => s.id === next);
    setBack(index < current);
    setReached((r) => Math.max(r, index));
    setStep(next);
    // The first three steps share the page top, so only the card changes there.
    const setup: Step[] = ["country", "org", "describe"];
    if (!(setup.includes(step) && setup.includes(next))) window.scrollTo({ top: 0 });
  };

  return (
    <main className="pb-24 sm:pb-30">
      <div
        className={cn(
          "mx-auto max-w-3xl overflow-x-clip px-5",
          intro ? "pt-6 print:pt-12" : "pt-12 sm:pt-20",
        )}
      >
        {/* The example sits at the very top; the headline rests where it fades out. */}
        {intro ? (
          <ExamplePreview paused={typing || text.length > 0} leaving={reading} />
        ) : null}
        <h1
          className={cn(
            "relative text-center font-display text-[2.75rem] leading-[1.05] font-medium tracking-[-0.03em] md:text-[4.5rem] print:mt-0 print:text-left print:text-4xl",
            intro && "-mt-36 sm:-mt-40",
          )}
        >
          Can we use this AI tool?
        </h1>
        {intro ? (
          <p className="mx-auto mt-6 max-w-2xl text-center text-lg text-muted-foreground">
            A clear <strong className="font-semibold text-foreground">green, amber or red</strong>{" "}
            for municipalities and companies, checked against the{" "}
            <strong className="font-semibold text-foreground">EU AI Act</strong>,{" "}
            <strong className="font-semibold text-foreground">GDPR</strong> and{" "}
            <strong className="font-semibold text-foreground">national law</strong>.
          </p>
        ) : null}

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
              <StepButton
                // The three opening steps are always open; later ones once they have been reached.
                enabled={i !== current && i <= Math.max(reached, 2)}
                label={`Go to step ${i + 1}: ${s.label}`}
                onClick={() => go(s.id)}
              >
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full border text-xs transition-colors duration-300 ease-out",
                  i === current && "border-primary bg-primary text-primary-foreground",
                  i < current && "border-primary text-primary",
                )}
              >
                {i < current ? <Check className="size-3.5" aria-label="Done" /> : i + 1}
              </span>
              <span className={cn(i !== current && "max-sm:sr-only")}>{s.label}</span>
              </StepButton>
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
          {step === "country" ? (
            <CountryStep answers={answers} onChange={setAnswers} onNext={() => go("org")} />
          ) : null}
          {step === "org" ? (
            <OrgStep
              answers={answers}
              onChange={setAnswers}
              onNext={() => go("describe")}
              onBack={() => go("country")}
            />
          ) : null}
          {step === "describe" ? (
            <>
              <p className="mb-3 flex flex-wrap items-center justify-center gap-x-2 text-sm text-muted-foreground">
                <span data-testid="setup-summary">
                  {COUNTRY_NAMES[answers.country]} · {labelFor("org_type", answers.org_type)}
                </span>
                <button
                  type="button"
                  onClick={() => go("country")}
                  className="cursor-pointer font-medium text-primary underline-offset-4 hover:underline"
                >
                  Change
                </button>
              </p>
              <div
                onFocus={() => setTyping(true)}
                onBlur={() => setTyping(false)}
              >
                <DescribeStep
                  onReadingChange={setReading}
                  text={text}
                  onTextChange={setText}
                  vendorDoc={vendorDoc}
                  onVendorDocChange={setVendorDoc}
                  onRead={(read, readEvidence) => {
                    // What the user chose up front wins over what the text seems to say.
                    const country = answers.country === "unknown" ? read.country : answers.country;
                    const org_type = answers.org_type === "unknown" ? read.org_type : answers.org_type;
                    const kept = { ...readEvidence };
                    if (answers.country !== "unknown") delete kept.country;
                    if (answers.org_type !== "unknown") delete kept.org_type;
                    setAnswers({ ...read, country, org_type });
                    setEvidence(kept);
                    setFormMode("review");
                    go("form");
                  }}
                  onSkip={() => {
                    setEvidence({});
                    setFormMode("wizard");
                    go("form");
                  }}
                />
              </div>
            </>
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
                // Country and organisation are asked once and kept for the next check.
                setAnswers({ ...emptyAnswers(), country: answers.country, org_type: answers.org_type });
                setEvidence({});
                setFormMode("wizard");
                setReached(2);
                go("describe");
              }}
            />
          ) : null}
        </div>
      </div>
      {intro ? children : null}
    </main>
  );
}
