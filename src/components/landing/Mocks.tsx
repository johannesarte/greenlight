import { Check } from "lucide-react";

import { useInViewOnce } from "@/components/site/Reveal";
import { TrafficLight } from "@/components/assessment/TrafficLight";
import { cn } from "@/lib/utils";

const frame = "flex h-40 flex-col justify-center gap-2 rounded-xl border bg-background p-4";
const line = "h-2 rounded-full bg-border";

/** Small drawings of the three screens. Decoration only, hidden from screen readers. */
export function DescribeMock() {
  return (
    <div aria-hidden className={frame}>
      <div className="flex-1 space-y-2 rounded-lg border bg-card p-3">
        <div className={cn(line, "w-11/12")} />
        <div className={cn(line, "w-4/5")} />
        <div className={cn(line, "w-1/2")} />
      </div>
      <div className="flex gap-1.5">
        <div className="h-4 w-16 rounded-full border bg-card" />
        <div className="h-4 w-20 rounded-full border bg-card" />
        <div className="h-4 w-14 rounded-full border bg-card" />
      </div>
    </div>
  );
}

export function CheckMock() {
  return (
    <div aria-hidden className={cn(frame, "gap-3")}>
      {["w-20", "w-28", "w-16"].map((width, i) => (
        <div key={width} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className={cn(line, i === 1 ? "w-2/3" : "w-1/2")} />
          <div
            className={cn(
              "h-5 rounded-full",
              width,
              i === 2 ? "border border-dashed border-input bg-muted" : "bg-primary",
            )}
          />
        </div>
      ))}
    </div>
  );
}

export function DecideMock() {
  return (
    <div aria-hidden className={cn(frame, "flex-row items-center justify-start gap-4")}>
      <TrafficLight light="green" size="sm" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-3 w-24 rounded-full bg-foreground" />
        <div className={cn(line, "w-full")} />
        <div className={cn(line, "w-2/3")} />
      </div>
    </div>
  );
}

const CHIPS = ["Municipality", "Sweden", "Citizens", "Names and case details"];

/** Free text turning into confirmed field chips, played once when it scrolls into view. */
export function ReadingMock() {
  const { ref, shown } = useInViewOnce<HTMLDivElement>();
  const mark = cn(
    "rounded-sm px-0.5 transition-colors duration-500 ease-out motion-reduce:transition-none",
    shown ? "bg-muted text-foreground" : "bg-transparent",
  );
  return (
    <div ref={ref} className="rounded-3xl border bg-card p-6 shadow-sheet sm:p-8">
      <p className="eyebrow">Your description</p>
      <p className="mt-3 text-muted-foreground">
        “<span className={mark}>Exempelkommun</span>, a <span className={mark}>Swedish</span>{" "}
        municipality, wants an AI chatbot for <span className={mark}>citizen</span> services.
        Citizens write their <span className={mark}>names and questions about their cases</span>.”
      </p>
      <p className="eyebrow mt-8">Fields for you to confirm</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {CHIPS.map((chip, i) => (
          <li
            key={chip}
            style={{ transitionDelay: shown ? `${400 + i * 220}ms` : "0ms" }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none",
              shown ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
            )}
          >
            <Check className="size-3.5" aria-hidden /> {chip}
          </li>
        ))}
      </ul>
    </div>
  );
}
