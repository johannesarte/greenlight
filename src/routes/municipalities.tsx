import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { Reveal } from "@/components/site/Reveal";
import { Button } from "@/components/ui/button";

const TITLE = "For municipalities — Greenlight";
const DESCRIPTION =
  "What Greenlight adds for municipalities and other public bodies: Swedish rules on top of EU law, requirements ready for the tender documents and a printable decision brief.";

export const Route = createFileRoute("/municipalities")({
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
  component: Municipalities,
});

const POINTS = [
  {
    title: "National rules on top of EU law",
    text: "Say which country you are in. For Sweden, the national and public-sector rules are added to the EU AI Act and GDPR. Other EU countries get the EU rules and a note that national law is not covered yet.",
  },
  {
    title: "Requirements for the tender documents",
    text: "The rules that apply to your case become requirements you can copy straight into the procurement.",
  },
  {
    title: "Your own policy, and the vendor’s terms",
    text: "Upload your AI policy and approve the rules drafted from it. Common tools come with facts from the vendor’s published terms; for any other tool, AI searches for the terms, and a vendor with none is flagged as unsafe.",
  },
  {
    title: "A decision brief to file",
    text: "Export the answer with the rules, articles and review dates behind it, so the decision can be explained afterwards.",
  },
];

function Municipalities() {
  return (
    <main className="mx-auto max-w-[1120px] px-5 pb-24 pt-16 sm:pb-30 sm:pt-24">
      <p className="eyebrow">For municipalities</p>
      <h1 className="mt-3 max-w-3xl font-display text-[2.75rem] leading-[1.05] font-medium tracking-[-0.03em] md:text-6xl">
        A clear answer before you procure
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
        Public bodies have more to check than most. Greenlight shows what applies to your case and
        what is missing for a yes. You decide.
      </p>
      <Reveal>
        <ul className="mt-16 grid gap-6 md:grid-cols-2">
          {POINTS.map((point) => (
            <li key={point.title} className="card-hover rounded-3xl border bg-card p-8 shadow-sheet">
              <h2 className="font-display text-2xl font-medium tracking-tight">{point.title}</h2>
              <p className="mt-3 text-muted-foreground">{point.text}</p>
            </li>
          ))}
        </ul>
      </Reveal>
      <div className="mt-16 flex flex-col items-start gap-4">
        <Button asChild size="lg">
          <Link to="/">
            Start a check <ArrowRight />
          </Link>
        </Button>
        <p className="text-sm text-muted-foreground">
          Decision support, not legal advice. Companies get the same check without the public-sector rules.
        </p>
      </div>
    </main>
  );
}
