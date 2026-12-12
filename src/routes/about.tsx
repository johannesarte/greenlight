import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";

const TITLE = "About — Greenlight";
const DESCRIPTION =
  "Greenlight helps municipalities and companies decide whether they can use an AI tool. Hand-written rules give the answer; AI only reads your policy and finds vendor terms. Built at Fixathon Lund 2026.";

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
    title: "The facts go in, the rules decide",
    text: "You confirm the facts. AI only reads: it fills in the facts from your description and marks the ones it inferred, drafts rules from the policy you upload, each with the sentence it came from, and looks up what an unknown vendor has published. A fact or rule whose quote cannot be found is dropped, and hand-written rules alone decide the answer.",
  },
  {
    title: "Every rule can be traced",
    text: "Each rule names its law and article, links to the official text and shows its draft review date. These demo rules need legal review before real procurement.",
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

const SOURCES = [
  {
    name: "EUR-Lex",
    href: "https://eur-lex.europa.eu/",
    text: "The official text of the EU AI Act, GDPR and the Product Liability Directive. AI Act rules link straight to their article.",
  },
  {
    name: "AI Act Explorer",
    href: "https://artificialintelligenceact.eu/ai-act-explorer/",
    text: "A readable copy of each AI Act article, linked beside the official text.",
  },
  {
    name: "Riksdagen",
    href: "https://www.riksdagen.se/sv/dokument-och-lagar/",
    text: "The Swedish acts behind the national rules: secrecy, procurement, protective security and data protection.",
  },
  {
    name: "NIST AI Risk Management Framework",
    href: "https://www.nist.gov/itl/ai-risk-management-framework",
    text: "Voluntary good practice behind the pilot, monitoring and incident-plan recommendations.",
  },
  {
    name: "EU General-Purpose AI Code of Practice",
    href: "https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai",
    text: "Voluntary code for makers of AI models. Shown on the data card as a good sign, never as a requirement.",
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
        Greenlight is for municipalities and companies that want to buy or integrate an AI tool and
        need to know whether they can. It covers the EU AI Act, GDPR and, for Sweden, national law.
        It was built at Fixathon Lund 2026.
      </p>
      <dl className="mt-14 divide-y border-y">
        {PRINCIPLES.map((principle) => (
          <div
            key={principle.title}
            className="grid gap-x-8 gap-y-2 py-7 sm:grid-cols-[14rem_minmax(0,1fr)]"
          >
            <dt className="font-display text-xl font-medium tracking-tight">{principle.title}</dt>
            <dd className="text-muted-foreground">{principle.text}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-20">
        <p className="eyebrow">Sources</p>
        <h2 className="mt-3 font-display text-3xl font-medium tracking-tight sm:text-4xl">
          Where the rules come from
        </h2>
        <p className="mt-4 text-muted-foreground">
          Every rule in an answer links to its source. Laws and voluntary frameworks are kept apart:
          laws and internal policies can make the answer stricter; voluntary frameworks never do.
        </p>
        <ul className="mt-8 divide-y border-y">
          {SOURCES.map((source) => (
            <li
              key={source.name}
              className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[14rem_minmax(0,1fr)]"
            >
              <a
                href={source.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 self-start rounded-sm font-medium text-primary underline underline-offset-4"
              >
                {source.name} <ExternalLink className="size-3.5" aria-hidden />
              </a>
              <p className="text-muted-foreground">{source.text}</p>
            </li>
          ))}
        </ul>
      </section>
      <Button asChild size="lg" className="mt-12">
        <Link to="/">
          Start a check <ArrowRight />
        </Link>
      </Button>
    </main>
  );
}
