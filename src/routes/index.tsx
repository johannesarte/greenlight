import { createFileRoute } from "@tanstack/react-router";
import { Ban, Check, ListChecks } from "lucide-react";

import { CheckFlow } from "@/components/assessment/CheckFlow";
import { TrafficLight } from "@/components/assessment/TrafficLight";
import { CheckMock, DecideMock, DescribeMock, ReadingMock } from "@/components/landing/Mocks";
import { Reveal } from "@/components/site/Reveal";
import type { Light } from "@/lib/assessment/rules";
import { cn } from "@/lib/utils";

const TITLE = "Greenlight — Can we use this AI tool?";
const DESCRIPTION =
  "For municipalities and companies buying AI tools: describe the tool and get a clear green, amber or red answer under the EU AI Act, GDPR and available national rules, with the steps that turn it into a yes.";

export const Route = createFileRoute("/")({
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
  component: Landing,
});

const STEPS = [
  {
    n: 1,
    title: "Describe",
    text: "Write what you want to use the tool for, in your own words.",
    mock: DescribeMock,
  },
  {
    n: 2,
    title: "Check",
    text: "Choose a hand-written demo or fill in and confirm the facts.",
    mock: CheckMock,
  },
  {
    n: 3,
    title: "Decide",
    text: "Get green, amber or red, and the steps that are missing for a yes.",
    mock: DecideMock,
  },
];

const LAYERS = [
  {
    label: "Law",
    text: "What the EU AI Act, GDPR and national law require. Each rule names its article.",
    band: "border-l-layer-law",
  },
  {
    label: "Recommendation",
    text: "Good practice that is not legally required, kept apart from the law.",
    band: "border-l-layer-advice",
  },
  {
    label: "Your policy",
    text: "Your organisation's own rules. They can only make the answer stricter.",
    band: "border-l-layer-policy",
  },
];

const EXAMPLES: {
  light: Light;
  word: string;
  icon: typeof Check;
  verdict: string;
  text: string;
}[] = [
  {
    light: "green",
    word: "Go",
    icon: Check,
    verdict: "Yes, go ahead",
    text: "A drafting tool for public information, with every fact known and nothing risky.",
  },
  {
    light: "amber",
    word: "Go after steps",
    icon: ListChecks,
    verdict: "Yes, after a few steps",
    text: "Sorting job applications is high-risk under the AI Act, so there are steps to do first.",
  },
  {
    light: "red",
    word: "Stop",
    icon: Ban,
    verdict: "No, not as described",
    text: "Decisions about people made fully automatically, with no person able to override them.",
  },
];

const section = "mx-auto max-w-[1120px] px-5";
const h2 = "font-display text-3xl font-medium tracking-tight sm:text-4xl";

function Landing() {
  return (
    <CheckFlow>
      <section id="how-it-works" className={cn(section, "scroll-mt-24 pt-24 sm:pt-30")}>
        <Reveal>
          <p className="eyebrow">How it works</p>
          <h2 className={cn(h2, "mt-3")}>From organisation to decision</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map(({ n, title, text, mock: Mock }) => (
              <li key={title} className="card-hover rounded-3xl border bg-card p-6 shadow-sheet">
                <Mock />
                <p className="eyebrow mt-6">Step {n}</p>
                <h3 className="mt-1 font-display text-xl font-medium tracking-tight">{title}</h3>
                <p className="mt-2 text-[0.9375rem] text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      <section className={cn(section, "pt-24 sm:pt-30")}>
        <Reveal className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
          <div>
            <p className="eyebrow">How the answer is made</p>
            <h2 className={cn(h2, "mt-3")}>AI never decides</h2>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">
              AI only reads: it fills in the facts from your description for you to confirm, drafts rules from your own policy for you to approve, and finds the vendor’s published terms. Your confirmed facts and hand-written rules give the answer, with a source behind each legal requirement.
            </p>
          </div>
          <ReadingMock />
        </Reveal>
      </section>

      <section className={cn(section, "pt-24 sm:pt-30")}>
        <Reveal>
          <p className="eyebrow">What you get</p>
          <h2 className={cn(h2, "mt-3")}>Every layer in one answer</h2>
          <ul className="mt-10 space-y-4">
            {LAYERS.map((layer) => (
              <li
                key={layer.label}
                className={cn(
                  "grid gap-x-8 gap-y-1 rounded-2xl border border-l-4 bg-card px-6 py-5 shadow-sheet sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center",
                  layer.band,
                )}
              >
                <h3 className="font-display text-xl font-medium tracking-tight">{layer.label}</h3>
                <p className="text-muted-foreground">{layer.text}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      <section className={cn(section, "pt-24 sm:pt-30")}>
        <Reveal>
          <p className="eyebrow">Example results</p>
          <h2 className={cn(h2, "mt-3")}>Green, amber or red</h2>
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {EXAMPLES.map(({ light, word, icon: Icon, verdict, text }) => (
              <li key={light} className="card-hover rounded-3xl border bg-card p-6 shadow-sheet">
                <div className="flex items-center gap-4">
                  <TrafficLight light={light} size="sm" />
                  <span className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium">
                    <Icon className="size-4" aria-hidden /> {word}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-xl font-medium tracking-tight">{verdict}</h3>
                <p className="mt-2 text-[0.9375rem] text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </section>
    </CheckFlow>
  );
}
