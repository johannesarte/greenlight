import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Ban, Check, ListChecks } from "lucide-react";

import heroAsset from "@/assets/greenlight-hero.jpg.asset.json";
import { TrafficLight } from "@/components/assessment/TrafficLight";
import { CheckMock, DecideMock, DescribeMock, ReadingMock } from "@/components/landing/Mocks";
import { Reveal } from "@/components/site/Reveal";
import { Button } from "@/components/ui/button";
import type { Light } from "@/lib/assessment/rules";
import { cn } from "@/lib/utils";

const TITLE = "Greenlight — Can we use this AI tool?";
const DESCRIPTION =
  "For municipalities and companies buying AI tools: describe the tool and get a clear green, amber or red answer under the EU AI Act, GDPR and Swedish law, with the steps that turn it into a yes.";

// The home route ships no og:image (the hero is served from a relative path), so
// serve-time hosting injects the project's social preview.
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
    text: "Confirm the facts we read, each shown with the words it came from.",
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
    <main className="pb-24 sm:pb-30">
      <section className={cn(section, "pt-16 text-center sm:pt-24")}>
        <h1 className="mx-auto max-w-4xl font-display text-[2.75rem] leading-[1.05] font-medium tracking-[-0.03em] md:text-[4.5rem]">
          Can we use this AI tool?
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          For municipalities and companies buying AI tools. A clear green, amber or red, and exactly
          what is missing for a yes. You decide; we make the way there faster.
        </p>
        <img
          src={heroAsset.url}
          alt="A laptop on an oak table in a sunlit Scandinavian meeting room, showing a traffic light with the green lamp lit"
          width={1792}
          height={1008}
          fetchPriority="high"
          className="mt-12 aspect-[16/9] w-full rounded-3xl object-cover shadow-photo sm:mt-16"
        />
        <div className="mt-10 flex flex-col items-center gap-4">
          <Button asChild size="lg">
            <Link to="/check">
              Start a check <ArrowRight />
            </Link>
          </Button>
          <p className="text-sm text-muted-foreground">No account needed · EU AI Act · GDPR</p>
        </div>
      </section>

      <section id="how-it-works" className={cn(section, "scroll-mt-24 pt-24 sm:pt-30")}>
        <Reveal>
          <p className="eyebrow">How it works</p>
          <h2 className={cn(h2, "mt-3")}>Three steps to an answer</h2>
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
              The AI only reads your description. Reviewed rules give the answer, with the law
              behind every line.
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
          <div className="mt-12 flex justify-center">
            <Button asChild size="lg">
              <Link to="/check">
                Start a check <ArrowRight />
              </Link>
            </Button>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
