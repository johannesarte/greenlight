import { Ban, Check, ListChecks, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";

import { TrafficLight } from "@/components/assessment/TrafficLight";
import type { Light } from "@/lib/assessment/rules";
import { cn } from "@/lib/utils";

// Hand-written illustrations of what an answer looks like. They are not produced by the rules.
const CASES: {
  light: Light;
  tool: string;
  word: string;
  icon: typeof Check;
  headline: string;
  tone: string;
  chips: string[];
  steps: { text: string; owner?: string }[];
}[] = [
  {
    light: "amber",
    tool: "Municipality chatbot for citizen services",
    word: "Go after steps",
    icon: ListChecks,
    headline: "Go after 3 steps",
    tone: "border-signal-amber/50 bg-signal-amber-soft",
    chips: ["Municipality", "Sweden", "Citizens", "Names and case details"],
    steps: [
      { text: "Sign data processing agreement", owner: "Legal" },
      { text: "Confirm EU data storage", owner: "Vendor" },
      { text: "Show 'you are talking to AI' in the chat", owner: "IT" },
    ],
  },
  {
    light: "red",
    tool: "Emotion recognition on staff video calls",
    word: "Stop",
    icon: Ban,
    headline: "No, not for this purpose",
    tone: "border-signal-red/40 bg-signal-red-soft",
    chips: ["Company", "Staff", "Video and voice", "Reads emotions"],
    steps: [
      { text: "Reading staff emotions at work is prohibited", owner: "Legal" },
      { text: "Would change it: transcribe the calls without reading emotions" },
    ],
  },
  {
    light: "green",
    tool: "Marketing writing help",
    word: "Go",
    icon: Check,
    headline: "Yes, go ahead",
    tone: "border-signal-green/40 bg-signal-green-soft",
    chips: ["Company", "Staff only", "No personal data", "A person checks the text"],
    steps: [
      { text: "Nothing is missing for a yes" },
      { text: "Set a date to review the decision", owner: "Management" },
    ],
  },
];

const CYCLE_MS = 6000;

/**
 * A faded example answer at the top of the home page, above the headline. Decoration only: hidden from assistive
 * technology, never focusable, and always labelled "Example".
 */
export function ExamplePreview({ paused, leaving }: { paused: boolean; leaving: boolean }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Decided after mount: the server cannot read the visitor's motion setting.
  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!playing || paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % CASES.length), CYCLE_MS);
    return () => clearInterval(id);
  }, [playing, paused]);

  return (
    <div
      data-testid="example-preview"
      className={cn(
        "relative transition-opacity duration-300 ease-out motion-reduce:transition-none print:hidden",
        leaving ? "opacity-0" : "opacity-100",
      )}
    >
      <div
        aria-hidden
        inert
        className="pointer-events-none grid h-[24rem] overflow-hidden px-3 pt-12 opacity-35 blur-[4px] select-none [mask-image:linear-gradient(to_bottom,black_30%,transparent_78%)] sm:px-8"
      >
        {CASES.map((example, i) => {
          const Icon = example.icon;
          return (
            <div
              key={example.light}
              data-testid={`example-${example.light}`}
              className={cn(
                "col-start-1 row-start-1 space-y-4 transition-opacity duration-[600ms] ease-in-out motion-reduce:transition-none",
                i === index ? "opacity-100" : "opacity-0",
              )}
            >
              <div className={cn("flex items-center gap-5 rounded-3xl border p-6", example.tone)}>
                <TrafficLight light={example.light} size="lg" />
                <div className="min-w-0">
                  <p className="text-sm">{example.tool}</p>
                  <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1 text-sm font-medium text-background">
                    <Icon className="size-4" /> {example.word}
                  </span>
                  <p className="mt-2 font-display text-3xl font-medium tracking-tight">
                    {example.headline}
                  </p>
                </div>
              </div>
              <div className="rounded-2xl border bg-card p-6">
                <ul className="flex flex-wrap gap-2">
                  {example.chips.map((chip) => (
                    <li
                      key={chip}
                      className="rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground"
                    >
                      {chip}
                    </li>
                  ))}
                </ul>
                <ul className="mt-5 space-y-3">
                  {example.steps.map((step) => (
                    <li key={step.text} className="flex items-center gap-3">
                      <span className="size-5 shrink-0 rounded-sm border border-input" />
                      <span className="min-w-0 font-medium">{step.text}</span>
                      {step.owner ? (
                        <span className="shrink-0 rounded-full border px-2 py-0.5 text-xs">
                          {step.owner}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sharp, so the preview is never mistaken for a real answer. */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-center gap-2">
        <span className="rounded-full border bg-card px-2.5 py-0.5 text-[0.6875rem] tracking-[0.08em] text-muted-foreground uppercase">
          Example
        </span>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause examples" : "Play examples"}
          className="flex size-6 cursor-pointer items-center justify-center rounded-full border bg-card text-muted-foreground transition-colors duration-200 ease-out hover:text-foreground"
        >
          {playing ? (
            <Pause className="size-3" aria-hidden />
          ) : (
            <Play className="size-3" aria-hidden />
          )}
        </button>
      </div>
    </div>
  );
}
