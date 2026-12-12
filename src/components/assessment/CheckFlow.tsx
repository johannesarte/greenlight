import { Check } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DEMOS, demoPolicyIds, initialDemoAnswers } from "@/lib/assessment/demos";
import { emptyAnswers, type Answers } from "@/lib/assessment/schema";
import { loadCheck, saveCheck } from "@/lib/saved-check";
import { cn } from "@/lib/utils";
import { OrganisationStep, UseCaseStep, DocumentsStep, DemoReviewStep } from "./DemoSteps";
import { ExamplePreview } from "./ExamplePreview";
import { ResultView } from "./ResultView";

const STEPS = ["Organisation", "Use case", "Documents", "Check", "Result"];

/** One screen per step. Descriptions and documents never trigger an AI or server call. */
export function CheckFlow({ children }: { children?: ReactNode }) {
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [answers, setAnswers] = useState<Answers>(initialDemoAnswers);
  const [text, setText] = useState("");
  const [vendorDoc, setVendorDoc] = useState<{ name: string } | null>(null);
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [typing, setTyping] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [countrySelected, setCountrySelected] = useState(false);

  useEffect(() => {
    const saved = loadCheck();
    if (saved) {
      setAnswers({ ...saved.answers, country: saved.countrySelected ? saved.answers.country : "unknown" }); setCountrySelected(saved.countrySelected); setText(saved.text); setVendorDoc(saved.vendorDoc);
      setReached(saved.reached); setDoneIds(saved.doneIds);
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) saveCheck({ answers, text, vendorDoc, reached, doneIds, countrySelected, evidence: {}, formMode: "review" });
  }, [loaded, answers, text, vendorDoc, reached, doneIds, countrySelected]);

  const go = (next: number) => { setStep(next); setReached((r) => Math.max(r, next)); if (next >= 3 || step >= 3) window.scrollTo({ top: 0 }); };
  const change = (next: Answers) => { if (next.country !== answers.country) setCountrySelected(next.country !== "unknown"); setAnswers(next); setDoneIds([]); };
  const policyIds = demoPolicyIds(answers);
  const intro = step < 3;

  return <main className="pb-24 sm:pb-30 print:pb-0">
    <div className={cn("mx-auto max-w-3xl overflow-x-clip px-5 print:max-w-none print:px-0", intro ? "pt-6" : "pt-12 sm:pt-20 print:pt-0")}>
      {intro ? <ExamplePreview paused={typing} leaving={false} /> : null}
      <h1 className={cn("relative text-center font-display text-[2.75rem] leading-[1.05] font-medium md:text-[4.5rem] print:hidden", intro && "-mt-36 sm:-mt-40")}>
        Can we use this AI tool?
      </h1>
      {intro ? <p className="mx-auto mt-6 max-w-2xl text-center text-lg text-muted-foreground">
        A clear <strong className="font-semibold text-foreground">green, amber or red</strong>, checked against the <strong className="font-semibold text-foreground">EU AI Act</strong>, <strong className="font-semibold text-foreground">GDPR</strong> and <strong className="font-semibold text-foreground">national law</strong>.
      </p> : null}
      <div className="mt-8 mb-8 print:hidden">
        <ol className="flex flex-wrap justify-center gap-2" aria-label="Assessment steps">
          {STEPS.map((label, i) => <li key={label} aria-current={step === i ? "step" : undefined}>
            <Button variant="ghost" size="sm" disabled={i > Math.max(reached, 2)}
              aria-label={`Go to step ${i + 1}: ${label}`} onClick={() => go(i)}
              className={cn("gap-2 max-sm:px-2", i === step ? "font-semibold text-primary" : "text-muted-foreground")}>
              <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border text-xs", i === step && "border-primary bg-primary text-primary-foreground")}>
                {i < step ? <Check className="size-3.5" aria-hidden /> : i + 1}
              </span><span className={cn(i !== step && "max-sm:sr-only")}>{label}</span>
            </Button>
          </li>)}
        </ol>
        <Progress className="mx-auto mt-4 h-1 max-w-lg" value={((step + 1) / STEPS.length) * 100} aria-label="Check progress" />
      </div>
      <div key={step} onFocus={() => setTyping(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setTyping(false); }}
        className="animate-in fade-in duration-300 motion-reduce:animate-none print:animate-none">
        {step === 0 ? <OrganisationStep answers={answers} onChange={change} onNext={() => go(1)} /> : null}
        {step === 1 ? <UseCaseStep answers={answers} onChange={change} text={text} onTextChange={setText} onNext={() => go(2)} onBack={() => go(0)} /> : null}
        {step === 2 ? <DocumentsStep file={vendorDoc} onFileChange={setVendorDoc} onNext={() => go(3)} onBack={() => go(1)} /> : null}
        {step === 3 ? <DemoReviewStep answers={answers} onChange={change} onNext={() => go(4)} onBack={() => go(2)}
          onDemo={(id) => { const demo = DEMOS.find((d) => d.id === id); if (!demo) return; change(demo.answers); setText(demo.description); }} /> : null}
        {step === 4 ? <ResultView answers={answers} evidence={{}} policyIds={policyIds} doneIds={doneIds} onDoneChange={setDoneIds}
          onEdit={() => go(3)} onRestart={() => {
            setText(""); setVendorDoc(null); setDoneIds([]);
            setAnswers({ ...emptyAnswers(), involvement: "use_as_is", country: answers.country, org_type: answers.org_type });
            setReached(2); go(1);
          }} /> : null}
      </div>
      <p className="mt-6 text-center text-xs text-muted-foreground print:hidden">Demo only · No login · No AI calls · Saved in this browser</p>
    </div>
    {intro ? children : null}
  </main>;
}
