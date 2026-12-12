import { Check } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DEMOS, MUNICIPAL_POLICY_IDS, initialDemoAnswers } from "@/lib/assessment/demos";
import { policyRulesFrom } from "@/lib/assessment/policy";
import { emptyAnswers, type Answers, type Evidence, type FieldKey } from "@/lib/assessment/schema";
import { NO_VENDOR, applyVendorFacts, catalogFacts, findCatalogTool, vendorKey, type VendorCheck, type VendorFact } from "@/lib/assessment/vendors";
import { NO_POLICY, loadCheck, saveCheck, type PolicyState } from "@/lib/saved-check";
import { lookupVendor } from "@/lib/vendor.functions";
import { cn } from "@/lib/utils";
import { OrganisationStep, UseCaseStep, DemoReviewStep } from "./DemoSteps";
import { PolicyStep } from "./PolicyStep";
import { ExamplePreview } from "./ExamplePreview";
import { ResultView } from "./ResultView";

const STEPS = ["Organisation", "Use case", "Policy", "Check", "Result"];

/** One screen per step. AI only reads the policy and looks up vendor terms; the rules decide. */
export function CheckFlow({ children }: { children?: ReactNode }) {
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [answers, setAnswers] = useState<Answers>(initialDemoAnswers);
  const [evidence, setEvidence] = useState<Evidence>({});
  const [text, setText] = useState("");
  const [policy, setPolicy] = useState<PolicyState>(NO_POLICY);
  const [vendor, setVendor] = useState<VendorCheck>(NO_VENDOR);
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [typing, setTyping] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [countrySelected, setCountrySelected] = useState(false);
  const lookup = useServerFn(lookupVendor);
  // The newest tool being looked up; a late answer for an older name is ignored.
  const wanted = useRef("");
  const latest = useRef({ answers, evidence });
  latest.current = { answers, evidence };

  useEffect(() => {
    const saved = loadCheck();
    if (saved) {
      setAnswers({ ...saved.answers, country: saved.countrySelected ? saved.answers.country : "unknown" }); setCountrySelected(saved.countrySelected); setText(saved.text);
      setEvidence(saved.evidence); setPolicy(saved.policy);
      // A search cut off by a reload never finished: unknown, not unsafe.
      setVendor(saved.vendor.status === "looking" ? { ...saved.vendor, status: "unknown" } : saved.vendor);
      setReached(saved.reached); setDoneIds(saved.doneIds);
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) saveCheck({ answers, text, policy, vendor, reached, doneIds, countrySelected, evidence, formMode: "review" });
  }, [loaded, answers, text, policy, vendor, reached, doneIds, countrySelected, evidence]);

  /** Known tools get their facts from the catalog; any other tool is looked up on the web by AI. */
  const checkVendor = (force = false) => {
    const key = vendorKey(answers.tool);
    if (!force && key === vendor.key) return;
    wanted.current = key;
    const apply = (facts: VendorFact[], source: "catalog" | "web", terms: Answers["vendor_terms"]) => {
      const next = applyVendorFacts(latest.current.answers, latest.current.evidence, facts, source, terms);
      latest.current = next; setAnswers(next.answers); setEvidence(next.evidence); setDoneIds([]);
    };
    const name = answers.tool.name.trim();
    if (!name) { apply([], "web", "unknown"); setVendor(NO_VENDOR); return; }
    const known = findCatalogTool(name);
    if (known) { apply(catalogFacts(known), "catalog", "published"); setVendor({ status: "catalog", key, toolId: known.id, documents: [] }); return; }
    apply([], "web", "unknown");
    setVendor({ status: "looking", key, documents: [] });
    lookup({ data: { tool: name, vendor: answers.tool.vendor ?? "" } })
      .catch(() => ({ status: "unknown" as const, documents: [], facts: [] }))
      .then((result) => {
        if (wanted.current !== key) return;
        apply(result.facts, "web", result.status === "found" ? "published" : result.status === "unsafe" ? "not_found" : "unknown");
        setVendor({ status: result.status, key, documents: result.documents });
      });
  };

  const go = (next: number) => { if (step === 1 && next !== 1) checkVendor(); setStep(next); setReached((r) => Math.max(r, next)); if (next >= 3 || step >= 3) window.scrollTo({ top: 0 }); };
  // Evidence belongs to the value it was read for: change the fact and its quote goes.
  const setFacts = (next: Answers) => {
    if (next.country !== answers.country) setCountrySelected(next.country !== "unknown");
    setEvidence((e) => Object.fromEntries(Object.entries(e).filter(([field]) => JSON.stringify(next[field as FieldKey]) === JSON.stringify(answers[field as FieldKey]))));
    setAnswers(next);
  };
  const change = (next: Answers) => { setFacts(next); setDoneIds([]); };
  const policyIds = policy.example ? MUNICIPAL_POLICY_IDS : [];
  const policyRules = useMemo(() => policyRulesFrom(policy.drafts, policy.name ?? ""), [policy]);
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
        {step === 2 ? <PolicyStep policy={policy} onChange={(next) => { setPolicy(next); setDoneIds([]); }} onNext={() => go(3)} onBack={() => go(1)} /> : null}
        {step === 3 ? <DemoReviewStep answers={answers} onChange={change} onNext={() => go(4)} onBack={() => go(2)}
          evidence={evidence} vendor={vendor} onRetryVendor={() => checkVendor(true)}
          onDemo={(id) => {
            const demo = DEMOS.find((d) => d.id === id); if (!demo) return;
            // Demo facts are hand-written, so no vendor search runs for them. The chatbot demo is Exempelkommun's.
            wanted.current = vendorKey(demo.answers.tool); setVendor({ status: "none", key: wanted.current, documents: [] });
            setEvidence({}); setAnswers(demo.answers); setCountrySelected(true); setDoneIds([]); setText(demo.description);
            if (policy.name === null) setPolicy({ ...NO_POLICY, example: id === "chatbot" });
          }} /> : null}
        {step === 4 ? <ResultView answers={answers} evidence={evidence} policyIds={policyIds} policyRules={policyRules} doneIds={doneIds} onDoneChange={setDoneIds} onAnswer={setFacts}
          onEdit={() => go(3)} onRestart={() => {
            setText(""); setDoneIds([]); setEvidence({}); setVendor(NO_VENDOR); wanted.current = "";
            setAnswers({ ...emptyAnswers(), involvement: "use_as_is", country: answers.country, org_type: answers.org_type });
            setReached(2); go(1);
          }} /> : null}
      </div>
      <p className="mt-6 text-center text-xs text-muted-foreground print:hidden">No login · AI only reads your policy and finds vendor terms; the rules decide · Saved in this browser</p>
    </div>
    {intro ? children : null}
  </main>;
}
