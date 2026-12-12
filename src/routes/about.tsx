import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

const TITLE = "About — Greenlight";
const DESCRIPTION =
  "Greenlight helps municipalities and companies decide whether they can use an AI tool. The AI only reads; reviewed rules give the answer. Built at Fixathon Lund 2026.";

export const Route = createFileRoute("/about")({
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
  component: About,
});

const PRINCIPLES = [
  {
    title: "The AI reads, the rules decide",
    text: "AI turns your description into fields, and every field shows the words it came from. The answer comes only from reviewed rules, so the same facts always give the same answer.",
  },
  {
    title: "Every rule can be traced",
    text: "Each rule names its law and article, links to the official text and shows when it was last reviewed.",
  },
  {
    title: "“Don't know” is an answer",
    text: "A fact you do not know yet becomes something to find out. It can never turn the light green.",
  },
  {
    title: "You decide",
    text: "Greenlight is decision support, not legal advice. It shows what applies and what is missing for a yes.",
  },
];

function About() {
  return (
    <main className="mx-auto max-w-3xl px-5 pb-24 pt-16 sm:pb-30 sm:pt-24">
      <p className="eyebrow">About</p>
      <h1 className="mt-3 font-display text-[2.75rem] leading-[1.05] font-medium tracking-[-0.03em] md:text-6xl">
        A faster way to a careful yes
      </h1>
      <p className="mt-6 text-lg text-muted-foreground">
        Greenlight is for municipalities and companies that want to buy or integrate an AI tool
        and need to know whether they can. It covers the EU AI Act, GDPR and, for Sweden, national
        law. It was built at Fixathon Lund 2026.
      </p>
      <dl className="mt-14 divide-y border-y">
        {PRINCIPLES.map((principle) => (
          <div key={principle.title} className="grid gap-x-8 gap-y-2 py-7 sm:grid-cols-[14rem_minmax(0,1fr)]">
            <dt className="font-display text-xl font-medium tracking-tight">{principle.title}</dt>
            <dd className="text-muted-foreground">{principle.text}</dd>
          </div>
        ))}
      </dl>
      <Button asChild size="lg" className="mt-12">
        <Link to="/check">
          Start a check <ArrowRight />
        </Link>
      </Button>
    </main>
  );
}
