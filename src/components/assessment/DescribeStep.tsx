import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Answers, Evidence } from "@/lib/assessment/schema";
import { translateDescription } from "@/lib/translate.functions";

const EXAMPLES = [
  {
    label: "Municipality chatbot",
    text: "Exempelkommun, a Swedish municipality, wants to procure an AI chatbot for citizen services on its website. Citizens write their names and questions about their cases, and the vendor uses conversations to improve its models.",
  },
  {
    label: "HR sorting applications",
    text: "HR wants to use ChatGPT to sort incoming job applications and suggest who to interview. A recruiter always makes the final call.",
  },
  {
    label: "Startup support team",
    text: "We are a startup. Our support team wants to use ChatGPT to draft replies to customers, pasting in customer emails with names and order details. Only our own staff see the drafts before sending.",
  },
  {
    label: "Website chatbot",
    text: "Our company wants to add an AI chatbot to our website to answer customer questions. Chats include names and email addresses, are stored in the US, and the vendor uses conversations to improve its models.",
  },
];

export function DescribeStep({
  text,
  onTextChange,
  onRead,
  onSkip,
}: {
  text: string;
  onTextChange: (text: string) => void;
  onRead: (answers: Answers, evidence: Evidence) => void;
  onSkip: () => void;
}) {
  const translate = useServerFn(translateDescription);
  const read = useMutation({
    mutationFn: (value: string) => translate({ data: { text: value } }),
    onSuccess: (result) => {
      if (result.ok) onRead(result.answers, result.evidence);
      else toast.error(result.error);
    },
    onError: () => toast.error("We couldn't read the description. Please fill in the form instead."),
  });
  const tooShort = text.trim().length < 10;

  return (
    <section className="rounded-lg border bg-card p-6 shadow-sheet sm:p-8">
      <h2 className="font-display text-2xl font-semibold">What do you want to use AI for?</h2>
      <p className="mt-2 max-w-prose text-sm text-muted-foreground">
        Write it in your own words: which tool, what for, whose data. We turn it into a short form
        for you to check. The reading never decides anything; the answer comes from reviewed rules.
      </p>
      <Textarea
        aria-label="Description of the AI tool and how you want to use it"
        value={text}
        maxLength={4000}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder="We want to start using … for …"
        className="mt-5 min-h-36 bg-background text-base"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Try an example:</span>
        {EXAMPLES.map((example) => (
          <button
            key={example.label}
            type="button"
            onClick={() => onTextChange(example.text)}
            className="cursor-pointer rounded-full border bg-background px-3 py-1 text-xs transition-colors hover:bg-accent"
          >
            {example.label}
          </button>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button size="lg" disabled={tooShort || read.isPending} onClick={() => read.mutate(text)}>
          {read.isPending ? <Loader2 className="animate-spin" /> : null}
          {read.isPending ? "Reading your description…" : "Read my description"}
          {read.isPending ? null : <ArrowRight />}
        </Button>
        <Button variant="ghost" size="lg" onClick={onSkip} disabled={read.isPending}>
          Answer step by step instead
        </Button>
      </div>
    </section>
  );
}
