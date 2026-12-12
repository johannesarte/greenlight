import { ArrowLeft, ArrowRight } from "lucide-react";

import { Options } from "@/components/assessment/FormStep";
import { Button } from "@/components/ui/button";
import { COUNTRY_NAMES, COUNTRY_OPTIONS } from "@/lib/assessment/country";
import { QUESTIONS } from "@/lib/assessment/questions";
import type { Answers, Country } from "@/lib/assessment/schema";

type Props = { answers: Answers; onChange: (answers: Answers) => void; onNext: () => void };

const card = "rounded-2xl border bg-card p-6 shadow-sheet sm:p-8";
const title = "font-display text-2xl font-medium tracking-tight";

/** First screen: the country decides which national rules are added on top of the EU rules. */
export function CountryStep({ answers, onChange, onNext }: Props) {
  return (
    <section className={card}>
      <h2 className={title}>
        <label htmlFor="setup-country">Which country is your organisation in?</label>
      </h2>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">
        The country decides which national rules are added on top of the EU rules.
      </p>
      <select
        id="setup-country"
        value={answers.country}
        onChange={(e) => onChange({ ...answers, country: e.target.value as Country })}
        className="h-12 w-full rounded-xl border border-input bg-background px-4 text-base focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-hidden"
      >
        {COUNTRY_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {answers.country !== "unknown" && answers.country !== "SE" && answers.country !== "non_eu" ? (
        <p className="mt-3 text-sm text-muted-foreground">
          National rules for {COUNTRY_NAMES[answers.country]} are not covered yet. You get the EU rules.
        </p>
      ) : null}
      <div className="mt-8 flex flex-wrap items-center gap-3 border-t pt-6">
        <Button size="lg" onClick={onNext}>
          Next <ArrowRight />
        </Button>
      </div>
    </section>
  );
}

/** Second screen: the kind of organisation decides which sector rules apply. */
export function OrgStep({ answers, onChange, onNext, onBack }: Props & { onBack: () => void }) {
  const question = QUESTIONS.find((q) => q.field === "org_type");
  if (!question) return null;
  return (
    <section className={card}>
      <div role="group" aria-labelledby="setup-org">
        <h2 id="setup-org" className={title}>
          {question.title}
        </h2>
        <p className="mt-2 mb-6 text-sm text-muted-foreground">{question.why}</p>
        <Options question={question} big answers={answers} evidence={{}} onChange={onChange} />
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3 border-t pt-6">
        <Button variant="ghost" size="lg" onClick={onBack}>
          <ArrowLeft /> Back
        </Button>
        <Button size="lg" onClick={onNext}>
          Next <ArrowRight />
        </Button>
      </div>
    </section>
  );
}
