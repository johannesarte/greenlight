import { createFileRoute, Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { useEffect, useState } from "react";

import { GuidelineDocument } from "@/components/assessment/GuidelinePanel";
import { Button } from "@/components/ui/button";
import { decodeGuideline } from "@/lib/approved-tools";
import type { Guideline } from "@/lib/assessment/guideline";

const TITLE = "Usage guideline — Greenlight";
const DESCRIPTION = "A usage guideline for an AI tool, shared from Greenlight.";

export const Route = createFileRoute("/guideline")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SharedGuideline,
});

// The guideline travels in the part of the link after "#", so it is read in the browser only.
function SharedGuideline() {
  const [guideline, setGuideline] = useState<Guideline | null | undefined>(undefined);
  useEffect(() => setGuideline(decodeGuideline(window.location.hash.slice(1))), []);

  return <main className="mx-auto max-w-3xl px-5 py-12 print:max-w-none print:p-0">
    {guideline ? <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-muted-foreground">Shared by link. The text is carried in the link itself, not stored on a server.</p>
        <Button variant="outline" size="sm" onClick={() => window.print()}><Download aria-hidden /> Download PDF</Button>
      </div>
      <div className="paper overflow-hidden rounded-2xl border text-foreground shadow-sheet print:rounded-none print:border-0 print:shadow-none">
        <GuidelineDocument guideline={guideline} />
      </div>
    </> : guideline === null ? <div className="text-center">
      <h1 className="font-display text-3xl font-medium tracking-tight">This link holds no guideline</h1>
      <p className="mt-3 text-muted-foreground">The link may have been cut off when it was copied. Ask for it again.</p>
      <Button asChild className="mt-6"><Link to="/">Go to Greenlight</Link></Button>
    </div> : <p className="text-center text-muted-foreground">Opening the guideline…</p>}
  </main>;
}
