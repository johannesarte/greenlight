import { ArrowLeft, ExternalLink, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { assess, type FiredRule } from "@/lib/assessment/engine";
import { questionFor } from "@/lib/assessment/questions";
import { POLICY_RULES, type Layer, type Light, type PackId } from "@/lib/assessment/rules";
import { SCHEMA_VERSION, type Answers } from "@/lib/assessment/schema";
import { cn } from "@/lib/utils";

import { TrafficLight } from "./TrafficLight";

const VERDICT: Record<Light, { title: string; text: string; tone: string }> = {
  green: {
    title: "Yes, go ahead",
    text: "Only the standard notes below apply.",
    tone: "bg-signal-green-soft border-signal-green/40",
  },
  amber: {
    title: "Yes, but not yet",
    text: "You can use it once the steps below are done.",
    tone: "bg-signal-amber-soft border-signal-amber/50",
  },
  red: {
    title: "No, not as described",
    text: "Something in the plan has to change first. Each stop below says what.",
    tone: "bg-signal-red-soft border-signal-red/40",
  },
};
const ROLE = { deployer: "User of the tool (deployer)", provider: "Provider", unknown: "Not yet known" };
const RISK = {
  prohibited: "Prohibited",
  high_risk: "High-risk",
  transparency: "Transparency duties",
  minimal: "Minimal risk",
};
const PACK: Record<PackId, string> = {
  base: "AI Act + GDPR",
  public_sector: "Public sector (Sweden)",
  hr: "HR",
  schools: "Schools",
  policy: "Your policy",
};
const LAYERS: { layer: Layer; title: string; text: string }[] = [
  { layer: "law", title: "1. What the law requires", text: "From reviewed rule files. Each rule names its article." },
  { layer: "advice", title: "2. What we recommend", text: "Good practice. Not legally required." },
  { layer: "policy", title: "3. What your organisation decided", text: "Your own rules. They can only make the answer stricter." },
];
const DOT: Record<Light, string> = { green: "bg-signal-green", amber: "bg-signal-amber", red: "bg-signal-red" };
const ORDER: Record<Light, number> = { red: 0, amber: 1, green: 2 };

function RuleCard({ rule, unknowns }: { rule: FiredRule; unknowns: string[] }) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-4">
      <span className={cn("mt-1.5 size-2.5 rounded-full", DOT[rule.then.light])} aria-hidden />
      <div className="min-w-0">
        <p className="font-medium">
          {rule.title}
          <span className="sr-only"> ({rule.then.light})</span>
        </p>
        <p className="mt-1 text-sm">{rule.then.obligation}</p>
        {rule.id === "UNKNOWNS" ? (
          <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm">
            {unknowns.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        ) : null}
        {rule.then.fix ? (
          <p className="mt-2 text-sm">
            <strong className="font-medium">What would change this:</strong> {rule.then.fix}
          </p>
        ) : null}
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
          <span>{rule.id}</span>
          <span>
            {rule.law}
            {rule.article !== "—" ? `, ${rule.article}` : ""}
          </span>
          {rule.source_url ? (
            <a
              href={rule.source_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground"
            >
              Official text <ExternalLink className="size-3" />
            </a>
          ) : null}
          <span>Reviewed {rule.reviewed}</span>
          {rule.then.owner ? <span>Owner: {rule.then.owner}</span> : null}
          {rule.then.effort ? <span>Effort: {rule.then.effort}</span> : null}
        </p>
        {rule.stale ? (
          <p className="mt-1 text-xs text-signal-amber-ink">
            This rule was last reviewed more than six months ago. Check the official text.
          </p>
        ) : null}
      </div>
    </li>
  );
}

export function ResultView({
  answers,
  onEdit,
  onRestart,
}: {
  answers: Answers;
  onEdit: () => void;
  onRestart: () => void;
}) {
  const [policyIds, setPolicyIds] = useState<string[]>([]);
  const result = useMemo(() => assess(answers, { policyIds }), [answers, policyIds]);
  const verdict = VERDICT[result.light];
  const unknowns = result.unknownFields.map((f) => questionFor(f)?.title ?? f);
  const steps = result.fired
    .filter((r) => r.then.light !== "green")
    .sort((a, b) => ORDER[a.then.light] - ORDER[b.then.light]);
  const toolName = answers.tool.name.trim() || "this tool";

  return (
    <div className="space-y-6">
      <section
        aria-live="polite"
        className={cn("rounded-lg border p-6 shadow-sheet sm:p-8", verdict.tone)}
      >
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-6">
          <TrafficLight light={result.light} />
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Can we use {toolName}?</p>
            <h2 data-testid="verdict" className="font-display text-3xl font-semibold sm:text-4xl">
              {verdict.title}
            </h2>
            <p className="mt-1">{verdict.text}</p>
          </div>
        </div>
        <dl className="mt-6 grid gap-4 border-t border-foreground/10 pt-5 text-sm sm:grid-cols-3">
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
      </section>

      {steps.length > 0 ? (
        <section className="rounded-lg border bg-card p-6 shadow-sheet sm:p-8">
          <h3 className="font-display text-xl font-semibold">What is missing for a yes</h3>
          <ol className="mt-4 space-y-3">
            {steps.map((rule, i) => (
              <li key={rule.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 text-sm">
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full font-mono text-xs text-primary-foreground",
                    rule.then.light === "red" ? "bg-signal-red" : "bg-signal-amber-ink",
                  )}
                >
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <strong className="font-medium">{rule.title}.</strong>{" "}
                  {rule.then.fix ?? rule.then.obligation}
                  {rule.id === "UNKNOWNS" ? ` ${unknowns.join(" · ")}` : ""}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {LAYERS.map(({ layer, title, text }) => {
        const rules = result.fired.filter((r) => r.layer === layer);
        return (
          <section key={layer} className="rounded-lg border bg-card p-6 shadow-sheet sm:p-8">
            <h3 className="font-display text-xl font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            {layer === "policy" ? (
              <div className="mt-5 space-y-3 rounded-md bg-muted p-4">
                <p className="text-sm font-medium">Example rules. Switch one on to see its effect.</p>
                {POLICY_RULES.map((rule) => (
                  <label key={rule.id} className="flex items-center gap-3 text-sm">
                    <Switch
                      checked={policyIds.includes(rule.id)}
                      onCheckedChange={(on) =>
                        setPolicyIds((ids) => (on ? [...ids, rule.id] : ids.filter((id) => id !== rule.id)))
                      }
                    />
                    <span className="min-w-0">{rule.title}</span>
                  </label>
                ))}
              </div>
            ) : null}
            {rules.length > 0 ? (
              <ul className="mt-3 divide-y">
                {rules.map((rule) => (
                  <RuleCard key={rule.id} rule={rule} unknowns={unknowns} />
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

      <details className="rounded-lg border bg-card p-6 shadow-sheet">
        <summary className="cursor-pointer font-medium">The facts this answer is based on</summary>
        <p className="mt-2 text-sm text-muted-foreground">
          These fields are all the rules ever see. Schema version {SCHEMA_VERSION}.
        </p>
        <pre className="mt-3 overflow-x-auto rounded-md bg-muted p-4 font-mono text-xs">
          {JSON.stringify(answers, null, 2)}
        </pre>
      </details>

      <div className="flex flex-wrap gap-3">
        <Button variant="outline" size="lg" onClick={onEdit}>
          <ArrowLeft /> Change the answers
        </Button>
        <Button variant="ghost" size="lg" onClick={onRestart}>
          <RotateCcw /> Assess another tool
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        This is decision support, not legal advice. Rules cover the EU AI Act, GDPR and, for public
        bodies, Swedish law.
      </p>
    </div>
  );
}
