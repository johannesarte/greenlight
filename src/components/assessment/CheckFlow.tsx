import { Check } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DEMOS, MUNICIPAL_POLICY_IDS, initialDemoAnswers } from "@/lib/assessment/demos";
import { policyRulesFrom } from "@/lib/assessment/policy";
import { emptyAnswers, type Answers, type Evidence, type FieldKey } from "@/lib/assessment/schema";
import { NO_VENDOR, applyVendorFacts, catalogFacts, findCatalogTool, vendorKey, type VendorCheck, type VendorFact } from "@/lib/assessment/vendors";
import { addApproved, findApproved, loadApproved, removeApproved } from "@/lib/approved-tools";
import type { Guideline } from "@/lib/assessment/guideline";
import { NO_POLICY, loadCheck, saveCheck, type PolicyState } from "@/lib/saved-check";
import { followUpFields } from "@/lib/assessment/questions";
import { mergeReading } from "@/lib/assessment/validate";
import { translateDescription } from "@/lib/translate.functions";
import { lookupVendor } from "@/lib/vendor.functions";
import { cn } from "@/lib/utils";
import { OrganisationStep, UseCaseStep, DemoReviewStep } from "./DemoSteps";
import { FollowUpStep } from "./FollowUpStep";
import { PolicyStep } from "./PolicyStep";
import { ExamplePreview } from "./ExamplePreview";
import { ApprovedTools, GuidelinePanel } from "./GuidelinePanel";
import { ResultView } from "./ResultView";

const STEPS = ["Organisation", "Use case", "Policy", "Check", "Result"];

/** One screen per step. AI only reads the description and the policy and looks up vendor terms; the rules decide. */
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
  const [reading, setReading] = useState(false);
  const [readFor, setReadFor] = useState("");
  // Facts the description did not answer, asked one at a time before moving on. `then` is where the user was heading.
  const [asking, setAsking] = useState<{ fields: FieldKey[]; index: number; then: number } | null>(null);
  const [skipped, setSkipped] = useState<FieldKey[]>([]);
  // Guidelines approved in this browser, and the one being shown from the list or the note.
  const [approved, setApproved] = useState<Guideline[]>([]);
  const [viewing, setViewing] = useState<Guideline | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const view = (g: Guideline) => { setViewing(g); setViewOpen(true); };
  const lookup = useServerFn(lookupVendor);
  const read = useServerFn(translateDescription);
  // The newest tool being looked up; a late answer for an older name is ignored.
  const wanted = useRef("");
  const latest = useRef({ answers, evidence });
  latest.current = { answers, evidence };

  useEffect(() => {
    const saved = loadCheck();
    if (saved) {
      setAnswers({ ...saved.answers, country: saved.countrySelected ? saved.answers.country : "unknown" }); setCountrySelected(saved.countrySelected); setText(saved.text); setReadFor(saved.readFor);
      setEvidence(saved.evidence); setPolicy(saved.policy);
      // A search cut off by a reload never finished: unknown, not unsafe.
      setVendor(saved.vendor.status === "looking" ? { ...saved.vendor, status: "unknown" } : saved.vendor);
      setReached(saved.reached); setDoneIds(saved.doneIds);
    }
    setApproved(loadApproved());
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) saveCheck({ answers, text, readFor, policy, vendor, reached, doneIds, countrySelected, evidence, formMode: "review" });
  }, [loaded, answers, text, readFor, policy, vendor, reached, doneIds, countrySelected, evidence]);

  /** Known tools get their facts from the catalog; any other tool is looked up on the web by AI. */
  const checkVendor = (force = false, facts = answers) => {
    const key = vendorKey(facts.tool);
    if (!force && key === vendor.key) return;
    wanted.current = key;
    const apply = (facts: VendorFact[], source: "catalog" | "web", terms: Answers["vendor_terms"]) => {
      const next = applyVendorFacts(latest.current.answers, latest.current.evidence, facts, source, terms);
      latest.current = next; setAnswers(next.answers); setEvidence(next.evidence); setDoneIds([]);
    };
    const name = facts.tool.name.trim();
    if (!name) { apply([], "web", "unknown"); setVendor(NO_VENDOR); return; }
    const known = findCatalogTool(name);
    if (known) { apply(catalogFacts(known), "catalog", "published"); setVendor({ status: "catalog", key, toolId: known.id, documents: [] }); return; }
    apply([], "web", "unknown");
    setVendor({ status: "looking", key, documents: [] });
    lookup({ data: { tool: name, vendor: facts.tool.vendor ?? "" } })
      .catch(() => ({ status: "unknown" as const, documents: [], facts: [] }))
      .then((result) => {
        if (wanted.current !== key) return;
        apply(result.facts, "web", result.status === "found" ? "published" : result.status === "unsafe" ? "not_found" : "unknown");
        setVendor({ status: result.status, key, documents: result.documents });
      });
  };

  /** Leaving the use case forwards: AI reads the description into the facts (once per text), then the vendor is checked. */
  const move = (next: number) => { setAsking(null); setStep(next); setReached((r) => Math.max(r, next)); if (next >= 3 || step >= 3) window.scrollTo({ top: 0 }); };
  const go = async (next: number) => {
    if (reading) return;
    if (step === 1 && next !== 1 && !asking) {
      let facts = answers;
      const described = text.trim().slice(0, 4000);
      if (next > 1 && described.length >= 10 && described !== readFor) {
        setReading(true);
        const result = await read({ data: { text: described } })
          .catch(() => ({ ok: false as const, error: "We couldn't read the description right now. Please fill in the facts yourself." }));
        setReading(false);
        if (result.ok) {
          console.log("[extraction] raw LLM JSON:", result.raw);
          const merged = mergeReading(latest.current, result);
          latest.current = merged; facts = merged.answers;
          setAnswers(merged.answers); setEvidence(merged.evidence); setDoneIds([]); setReadFor(described);
        } else toast.error(result.error);
      }
      checkVendor(false, facts);
      const open = next > 1 ? followUpFields(facts, skipped) : [];
      if (open.length > 0) { setAsking({ fields: open, index: 0, then: next }); return; }
    }
    move(next);
  };
  /** The user has looked at an inferred fact and agrees with it. */
  const confirmInferred = (field: FieldKey) => setEvidence((e) => {
    const proof = e[field];
    if (!proof) return e;
    const confirmed = { ...proof, confidence: 1 };
    delete confirmed.inferred;
    return { ...e, [field]: confirmed };
  });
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
  const already = step >= 1 ? findApproved(approved, answers.tool.name) : undefined;

  return <main className="pb-24 sm:pb-30 print:pb-0">
    <div className={cn("mx-auto max-w-3xl overflow-x-clip px-5 print:max-w-none print:px-0", intro ? "pt-6" : "pt-12 sm:pt-20 print:pt-0")}>
      {intro ? <ExamplePreview paused={typing} leaving={false} /> : null}
      <h1 className={cn("relative text-center font-display text-[clamp(1.5rem,8vw,4.25rem)] leading-[1.05] font-medium whitespace-nowrap print:hidden", intro && "-mt-36 sm:-mt-40")}>
        Can we use this AI tool?
      </h1>
      {intro ? <p className="mx-auto mt-6 max-w-2xl text-center text-lg text-muted-foreground">
        A clear <strong className="font-semibold text-foreground">green, amber or red</strong>, checked against the <strong className="font-semibold text-foreground">EU AI Act</strong>, <strong className="font-semibold text-foreground">GDPR</strong> and <strong className="font-semibold text-foreground">national law</strong>.
      </p> : null}
      <div className="mt-8 mb-8 print:hidden">
        <ol className="flex flex-wrap justify-center gap-2" aria-label="Assessment steps">
          {STEPS.map((label, i) => <li key={label} aria-current={step === i ? "step" : undefined}>
            <Button variant="ghost" size="sm" disabled={reading || i > Math.max(reached, 2)}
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
      {already?.approval ? <p data-testid="approved-note" className="mb-4 rounded-xl border bg-card px-4 py-3 text-center text-sm print:hidden">
        Already approved for {already.purpose} on {already.approval.on} –{" "}
        <button type="button" onClick={() => view(already)} className="cursor-pointer font-medium text-primary underline underline-offset-2">view guideline</button>
      </p> : null}
      <div key={step} onFocus={() => setTyping(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setTyping(false); }}
        className="animate-in fade-in duration-300 motion-reduce:animate-none print:animate-none">
        {step === 0 ? <OrganisationStep answers={answers} onChange={change} onNext={() => go(1)} /> : null}
        {step === 1 && asking ? <FollowUpStep key={asking.index} answers={answers} onChange={change} fields={asking.fields} index={asking.index}
          onBack={() => (asking.index === 0 ? setAsking(null) : setAsking({ ...asking, index: asking.index - 1 }))}
          onNext={(skip) => {
            const field = asking.fields[asking.index];
            if (field) setSkipped((s) => (skip ? [...new Set([...s, field])] : s.filter((f) => f !== field)));
            if (asking.index + 1 < asking.fields.length) setAsking({ ...asking, index: asking.index + 1 }); else move(asking.then);
          }}
          onSkipAll={() => { setSkipped((s) => [...new Set([...s, ...asking.fields.slice(asking.index)])]); move(asking.then); }} /> : null}
        {step === 1 && !asking ? <UseCaseStep answers={answers} onChange={change} text={text} onTextChange={setText} busy={reading} onNext={() => go(2)} onBack={() => go(0)} /> : null}
        {step === 2 ? <PolicyStep policy={policy} onChange={(next) => { setPolicy(next); setDoneIds([]); }} onNext={() => go(3)} onBack={() => go(1)} /> : null}
        {step === 3 ? <DemoReviewStep answers={answers} onChange={change} onNext={() => go(4)} onBack={() => go(2)}
          evidence={evidence} vendor={vendor} onRetryVendor={() => checkVendor(true)} onConfirmInferred={confirmInferred}
          onDemo={(id) => {
            const demo = DEMOS.find((d) => d.id === id); if (!demo) return;
            // Demo facts are hand-written, so no vendor search runs for them. The chatbot demo is Exampletown's.
            wanted.current = vendorKey(demo.answers.tool); setVendor({ status: "none", key: wanted.current, documents: [] });
            setEvidence({}); setAnswers(demo.answers); setCountrySelected(true); setDoneIds([]); setText(demo.description); setReadFor(demo.description.trim());
            if (policy.name === null) setPolicy({ ...NO_POLICY, example: id === "chatbot" });
          }} /> : null}
        {step === 4 ? <ResultView answers={answers} evidence={evidence} policyIds={policyIds} policyRules={policyRules} doneIds={doneIds} onDoneChange={setDoneIds} onAnswer={setFacts}
          onApproved={(g) => setApproved(addApproved(approved, g))}
          onEdit={() => go(3)} onRestart={() => {
            setText(""); setReadFor(""); setDoneIds([]); setEvidence({}); setVendor(NO_VENDOR); wanted.current = "";
            setAnswers({ ...emptyAnswers(), involvement: "use_as_is", country: answers.country, org_type: answers.org_type });
            setSkipped([]); setReached(2); go(1);
          }} /> : null}
      </div>
      <ApprovedTools list={approved} onView={view} onRemove={(id) => setApproved(removeApproved(approved, id))} />
      {viewing ? <GuidelinePanel open={viewOpen} onOpenChange={setViewOpen} guideline={viewing} /> : null}
      <p className="mt-6 text-center text-xs text-muted-foreground print:hidden">No login · AI only reads your description and policy and finds vendor terms; the rules decide · Saved in this browser</p>
    </div>
    {intro ? children : null}
  </main>;
}
