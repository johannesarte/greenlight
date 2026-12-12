import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";

import { CountryCombobox } from "@/components/assessment/CountryCombobox";
import { Options } from "@/components/assessment/FormStep";
import { Button } from "@/components/ui/button";
import { COUNTRY_NAMES } from "@/lib/assessment/country";
import { QUESTIONS } from "@/lib/assessment/questions";
import type { Answers } from "@/lib/assessment/schema";

type Props = { answers: Answers; onChange: (answers: Answers) => void; onNext: () => void };

const card = "rounded-2xl border bg-card p-6 shadow-sheet sm:p-8";
const title = "font-display text-2xl font-medium tracking-tight";

/** First screen: the country decides which national rules are added on top of the EU rules. */
export function CountryStep({ answers, onChange, onNext }: Props) {
  return (
    <form
      className={card}
      aria-label="Country"
      onSubmit={(e) => {
        e.preventDefault();
        onNext();
      }}
    >
      <h2 className={title}>
        <label htmlFor="setup-country">Which country is your organisation in?</label>
      </h2>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">
        The country decides which national rules are added on top of the EU rules.
      </p>
      <CountryCombobox
        id="setup-country"
        value={answers.country}
        onChange={(country) => onChange({ ...answers, country })}
      />
      {answers.country !== "unknown" && answers.country !== "SE" && answers.country !== "non_eu" ? (
        <p className="mt-3 text-sm text-muted-foreground">
          National rules for {COUNTRY_NAMES[answers.country]} are not covered yet. You get the EU rules.
        </p>
      ) : null}
      <div className="mt-8 flex flex-wrap items-center gap-3 border-t pt-6">
        <Button size="lg" type="submit">
          Next <ArrowRight />
        </Button>
      </div>
    </form>
  );
}

/** Second screen: the kind of organisation decides which sector rules apply. */
export function OrgStep({ answers, onChange, onNext, onBack }: Props & { onBack: () => void }) {
  const question = QUESTIONS.find((q) => q.field === "org_type");
  const options = useRef<HTMLDivElement>(null);
  // Start on the chosen answer, so Enter goes straight on. Nothing is chosen for the user.
  useEffect(() => {
    options.current
      ?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
  }, []);
  if (!question) return null;
  return (
    <form
      className={card}
      aria-label="Organisation"
      onSubmit={(e) => {
        e.preventDefault();
        onNext();
      }}
      onKeyDown={(e) => {
        // Enter on an answer picks it and goes on.
        const target = e.target;
        if (e.key !== "Enter" || !(target instanceof HTMLButtonElement) || !target.hasAttribute("aria-pressed")) return;
        e.preventDefault();
        if (target.getAttribute("aria-pressed") !== "true") target.click();
        onNext();
      }}
    >
      <div ref={options} role="group" aria-labelledby="setup-org">
        <h2 id="setup-org" className={title}>
          {question.title}
        </h2>
        <p className="mt-2 mb-6 text-sm text-muted-foreground">{question.why}</p>
        <Options question={question} big answers={answers} evidence={{}} onChange={onChange} />
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3 border-t pt-6">
        <Button type="button" variant="ghost" size="lg" onClick={onBack}>
          <ArrowLeft /> Back
        </Button>
        <Button size="lg" type="submit">
          Next <ArrowRight />
        </Button>
      </div>
    </form>
  );
}
