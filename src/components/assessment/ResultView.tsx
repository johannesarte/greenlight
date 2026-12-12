import {
  ArrowLeft,
  Ban,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  ListChecks,
  Printer,
  RotateCcw,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { assess, canTick, type FiredRule } from "@/lib/assessment/engine";
import { UNKNOWN_TODO } from "@/lib/assessment/questions";
import { type Layer, type Light, type PackId } from "@/lib/assessment/rules";
import { SCHEMA_VERSION, type Answers, type Evidence } from "@/lib/assessment/schema";
import { cn } from "@/lib/utils";

import { DataCard } from "./DataCard";
import { DecisionBrief } from "./DecisionBrief";
import { TrafficLight } from "./TrafficLight";

const VERDICT: Record<Light, { word: string; icon: typeof Check; text: string; tone: string }> = {
  green: {
    word: "Go",
    icon: Check,
    text: "Only the standard notes below apply.",
    tone: "bg-signal-green-soft border-signal-green/40",
  },
  amber: {
    word: "Go after steps",
    icon: ListChecks,
    text: "You can use it once the steps below are done. Tick them off as you go.",
    tone: "bg-signal-amber-soft border-signal-amber/50",
  },
  red: {
    word: "Stop",
    icon: Ban,
    text: "Something in the plan has to change first. Each stop below says what.",
    tone: "bg-signal-red-soft border-signal-red/40",
  },
};
const ROLE = {
  deployer: "User of the tool (deployer)",
  provider: "Provider",
  unknown: "Not yet known",
};
const RISK = {
  prohibited: "Prohibited",
  high_risk: "High-risk",
  transparency: "Transparency duties",
  minimal: "Minimal risk",
};
const PACK: Record<PackId, string> = {
  base: "EU: AI Act + GDPR",
  national_se: "Sweden",
  public_sector: "Public sector",
  hr: "HR",
  schools: "Schools",
  policy: "Your policy",
};
const LAYERS: {
  layer: Layer;
  label: string;
  title: string;
  text: string;
  band: string;
  badge: string;
}[] = [
  {
    layer: "law",
    label: "Must",
    title: "What the law requires",
    text: "From reviewed rule files. Each rule names its article.",
    band: "border-l-layer-law",
    badge: "bg-layer-law",
  },
  {
    layer: "advice",
    label: "Should",
    title: "What we recommend",
    text: "Good practice. Not legally required.",
    band: "border-l-layer-advice",
    badge: "bg-layer-advice",
  },
  {
    layer: "policy",
    label: "Your rule",
    title: "What your organisation decided",
    text: "Your own rules. They can only make the answer stricter.",
    band: "border-l-layer-policy",
    badge: "bg-layer-policy",
  },
];

function Why({ rule }: { rule: FiredRule }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="mt-2 cursor-pointer text-sm underline underline-offset-2 print:hidden"
      >
        {open ? "Hide source" : "Show source"}
      </button>
      {/* Always printed, so the brief stays traceable. */}
      <div className={cn("mt-2", open ? "block" : "hidden print:block")}>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{rule.id}</span>
          <span>
            {rule.law}, {rule.article}
          </span>
          {rule.source_url ? (
            <a
              href={rule.source_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground"
            >
              {rule.layer === "law" ? "Official text" : "Source"}{" "}
              <ExternalLink className="size-3" />
            </a>
          ) : null}
          {rule.explainer_url ? (
            <a
              href={rule.explainer_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground"
            >
              Readable version <ExternalLink className="size-3" />
            </a>
          ) : null}
          <span>Reviewed {rule.reviewed}</span>
        </p>
        {rule.stale ? (
          <p className="mt-1 text-xs text-signal-amber-ink">
            This rule was last reviewed more than six months ago. Check the official text.
          </p>
        ) : null}
      </div>
    </>
  );
}

function Tags({ rule }: { rule: FiredRule }) {
  if (!rule.then.owner && !rule.then.effort) return null;
  return (
    <span className="ml-2 inline-flex gap-1.5 align-middle text-xs font-normal text-muted-foreground">
      {rule.then.owner ? (
        <span className="rounded-sm border px-1.5 py-0.5">{rule.then.owner}</span>
      ) : null}
      {rule.then.effort ? (
        <span className="rounded-sm border px-1.5 py-0.5">{rule.then.effort}</span>
      ) : null}
    </span>
  );
}

function RequirementReference({ rule }: { rule: FiredRule }) {
  return (
    <div className="mt-2 text-xs text-muted-foreground" data-testid={`requirement-source-${rule.id}`}>
      <p>
        <strong className="font-medium text-foreground">
          {rule.layer === "law" ? rule.done ? "Legal reference: " : "If unmet, compliance is at risk under: " : rule.layer === "policy" ? "Internal policy, not a law: " : "Recommendation, not a legal requirement: "}
        </strong>
        {rule.law} · {rule.article}
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        {rule.source_url ? <a href={rule.source_url} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground">
          {rule.layer === "law" ? "Read the law" : "Read the source"} <ExternalLink className="size-3" aria-hidden />
        </a> : null}
        <span>{rule.id} · Reviewed: {rule.reviewed}</span>
      </p>
    </div>
  );
}

export function ResultView({
  answers,
  evidence,
  onEdit,
  onRestart,
  policyIds, doneIds, onDoneChange,
}: {
  answers: Answers;
  evidence: Evidence;
  onEdit: () => void;
  onRestart: () => void;
  policyIds: readonly string[];
  doneIds: string[];
  onDoneChange: (ids: string[]) => void;
}) {
  const [whyOpen, setWhyOpen] = useState(false);
  const result = useMemo(
    () => assess(answers, { policyIds, doneIds, coreOnly: true }),
    [answers, policyIds, doneIds],
  );
  const verdict = VERDICT[result.light];
  const Icon = verdict.icon;
  const n = result.openSteps;
  const title =
    result.light === "green"
      ? "Yes, go ahead"
      : result.light === "red"
        ? "No, not as described"
        : `Yes, after ${n} ${n === 1 ? "step" : "steps"}`;
  const toolName = answers.tool.name.trim() || "this tool";
  const stops = result.fired.filter((r) => r.then.light === "red");
  const steps = result.fired.filter(canTick);
  const tender = result.packs.includes("public_sector")
    ? result.fired.flatMap((r) => (r.then.tender ? [r.then.tender] : []))
    : [];

  return (
    <div className="space-y-6">
      <DecisionBrief answers={answers} result={result} />
      <div className="space-y-6 print:hidden">
      <p className="hidden text-sm print:block">
        Decision brief · {new Date().toISOString().slice(0, 10)} · Rule packs:{" "}
        {result.packs.map((p) => PACK[p]).join(", ")} · Schema version {SCHEMA_VERSION}
      </p>

      <section
        aria-live="polite"
        className={cn(
          "rounded-3xl border p-6 shadow-sheet transition-colors duration-300 ease-out sm:p-8",
          "animate-in fade-in zoom-in-[0.96] duration-300 motion-reduce:animate-none motion-reduce:transition-none print:animate-none",
          verdict.tone,
        )}
      >
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-6">
          <TrafficLight light={result.light} />
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Can we use {toolName}?</p>
            <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1 text-sm font-medium text-background">
              <Icon className="size-4" /> <span data-testid="verdict-word">{verdict.word}</span>
            </p>
            <h2
              data-testid="verdict"
              className="mt-2 font-display text-3xl font-medium tracking-tight sm:text-4xl"
            >
              {title}
            </h2>
            <p className="mt-1">{verdict.text}</p>
          </div>
        </div>
      </section>

      {stops.length + steps.length + result.unknownFields.length > 0 ? (
        <section className="rounded-2xl border bg-card p-6 shadow-sheet sm:p-8">
          <h3 className="font-display text-xl font-medium tracking-tight">
            What is missing for a yes
          </h3>
          <ul className="mt-4 space-y-4">
            {stops.map((rule) => (
              <li key={rule.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                <Ban className="mt-0.5 size-5 text-signal-red" aria-hidden />
                <div className="min-w-0">
                  <p className="font-medium">Stop: {rule.title}</p>
                  <p className="mt-0.5 text-sm">{rule.then.obligation}</p>
                  <RequirementReference rule={rule} />
                  {rule.then.fix ? (
                    <p className="mt-1 text-sm">
                      <strong className="font-medium">What would change this:</strong>{" "}
                      {rule.then.fix}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
            {result.unknownFields.map((field) => (
              <li key={field} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                <span className="mt-0.5 flex size-5 items-center justify-center rounded-sm border border-dashed border-signal-amber-ink text-xs text-signal-amber-ink">
                  ?
                </span>
                <div className="min-w-0">
                  <p className="font-medium">{UNKNOWN_TODO[field]}</p>
                  <button
                    type="button"
                    onClick={onEdit}
                    className="cursor-pointer text-sm underline underline-offset-2 print:hidden"
                  >
                    Fill it in when you know
                  </button>
                </div>
              </li>
            ))}
            {steps.map((rule) => (
              <li key={rule.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                <Checkbox
                  id={`step-${rule.id}`}
                  className="mt-0.5 size-5"
                  checked={rule.done}
                  onCheckedChange={(on) =>
                    onDoneChange(on === true ? [...doneIds, rule.id] : doneIds.filter((id) => id !== rule.id))
                  }
                />
                <div className={cn("min-w-0", rule.done && "text-muted-foreground")}>
                  <label
                    htmlFor={`step-${rule.id}`}
                    className={cn("cursor-pointer font-medium", rule.done && "line-through")}
                  >
                    {rule.title}
                  </label>
                  <Tags rule={rule} />
                  <p className="mt-0.5 text-sm">{rule.then.obligation}</p>
                  <RequirementReference rule={rule} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <DataCard answers={answers} evidence={evidence} guide={result.dataGuide} onEdit={onEdit} coreOnly />

      {tender.length > 0 ? (
        <section className="rounded-2xl border bg-card p-6 shadow-sheet sm:p-8">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div className="min-w-0">
              <h3 className="font-display text-xl font-medium tracking-tight">
                For the tender documents
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Requirements ready to paste into the procurement, taken from the rules that apply.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="print:hidden"
              onClick={() =>
                navigator.clipboard
                  .writeText(tender.map((t) => `- ${t}`).join("\n"))
                  .then(() => toast.success("Requirements copied"))
                  .catch(() => toast.error("Couldn't copy. Select the text instead."))
              }
            >
              <Copy /> Copy
            </Button>
          </div>
          <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm">
            {tender.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="rounded-2xl border bg-card shadow-sheet print:hidden">
        <button
          type="button"
          aria-expanded={whyOpen}
          aria-controls="result-layers"
          onClick={() => setWhyOpen(!whyOpen)}
          className="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl p-6 text-left sm:px-8"
        >
          <span className="min-w-0">
            <span className="block font-display text-xl font-medium tracking-tight">Why?</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              The rules behind this answer: the law, our recommendations and your own policy.
            </span>
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              "size-5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out motion-reduce:transition-none",
              whyOpen && "rotate-180",
            )}
          />
        </button>
      </section>

      {/* Always printed, so the brief stays traceable. */}
      <div id="result-layers" className={cn("space-y-6", whyOpen ? "block" : "hidden print:block")}>
        {LAYERS.map(({ layer, label, title: layerTitle, text, band, badge }) => {
          const rules = result.fired.filter((r) => r.layer === layer && r.id !== "UNKNOWNS");
          return (
            <section
              key={layer}
              data-testid={`layer-${layer}`}
              className={cn("rounded-2xl border border-l-4 bg-card p-6 shadow-sheet sm:p-8", band)}
            >
              <span
                className={cn(
                  "rounded-sm px-2 py-0.5 text-xs font-medium text-primary-foreground",
                  badge,
                )}
              >
                {label}
              </span>
              <h3 className="mt-2 font-display text-xl font-medium tracking-tight">{layerTitle}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              {layer === "law" ? (
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-muted-foreground">Your role</dt>
                    <dd className="font-medium">{ROLE[result.role]}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">AI Act risk class</dt>
                    <dd className="font-medium">{RISK[result.riskClass]}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Rule packs used</dt>
                    <dd className="font-medium">{result.packs.map((p) => PACK[p]).join(" · ")}</dd>
                  </div>
                </dl>
              ) : null}
              {layer === "policy" && policyIds.length > 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">Exempelkommun’s three preloaded demo rules apply. These are example policies, not your municipality’s actual policy.</p>
              ) : null}
              {rules.length > 0 ? (
                <ul className="mt-3 divide-y">
                  {rules.map((rule) => (
                    <li key={rule.id} className="py-4">
                      <p className="font-medium">
                        {rule.title}
                        <Tags rule={rule} />
                      </p>
                      <p className="mt-1 text-sm">{rule.then.obligation}</p>
                      <Why rule={rule} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground">
                  {layer === "policy" ? "No internal rule applies." : "Nothing applies here."}
                </p>
              )}
            </section>
          );
        })}
      </div>

      <details className="rounded-2xl border bg-card p-6 shadow-sheet print:hidden">
        <summary className="cursor-pointer font-medium">The facts this answer is based on</summary>
        <p className="mt-2 text-sm text-muted-foreground">
          These fields are all the rules ever see. Schema version {SCHEMA_VERSION}.
        </p>
        <pre className="mt-3 overflow-x-auto rounded-md bg-muted p-4 font-mono text-xs">
          {JSON.stringify(answers, null, 2)}
        </pre>
      </details>

      <div className="flex flex-wrap gap-3 print:hidden">
        <Button size="lg" onClick={() => window.print()}>
          <Printer /> Export decision brief
        </Button>
        <Button variant="outline" size="lg" onClick={onEdit}>
          <ArrowLeft /> Change the answers
        </Button>
        <Button variant="ghost" size="lg" onClick={onRestart}>
          <RotateCcw /> Assess another tool
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Demo decision support, not legal advice. The hand-written rules and draft review dates need legal review before real procurement. Ticking a step records your confirmation; it is not independent verification.
      </p>
      </div>
    </div>
  );
}
