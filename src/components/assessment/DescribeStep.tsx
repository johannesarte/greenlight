import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, FileText, Loader2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Answers, Evidence } from "@/lib/assessment/schema";
import { readDocument } from "@/lib/read-document";
import { translateDescription } from "@/lib/translate.functions";
import { cn } from "@/lib/utils";

export type VendorDoc = { name: string; text: string; truncated: boolean };

const EXAMPLES: { label: string; text: string; vendor?: string }[] = [
  {
    label: "Municipality chatbot",
    text: "Exempelkommun, a Swedish municipality, wants to procure an AI chatbot for citizen services on its website. Citizens write their names and questions about their cases.",
    vendor:
      "Sample terms from a made-up vendor. Nordbot Inc. is a Delaware corporation. Customer content is stored and processed in data centres in Ireland. We use conversations to improve our models unless the customer opts out in the admin settings. Authorised Nordbot staff may review conversations flagged for abuse. Conversations are deleted after 30 days. We use sub-processors located in the EU and in the United States.",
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
  vendorDoc,
  onVendorDocChange,
  onRead,
  onSkip,
  onReadingChange,
}: {
  text: string;
  onTextChange: (text: string) => void;
  vendorDoc: VendorDoc | null;
  onVendorDocChange: (doc: VendorDoc | null) => void;
  onRead: (answers: Answers, evidence: Evidence) => void;
  onSkip: () => void;
  /** Told while the description is being read, so the page can clear the example away. */
  onReadingChange?: (reading: boolean) => void;
}) {
  const translate = useServerFn(translateDescription);
  const read = useMutation({
    mutationFn: () => translate({ data: { text, vendorText: vendorDoc?.text ?? "" } }),
    onSuccess: (result) => {
      if (result.ok) onRead(result.answers, result.evidence);
      else toast.error(result.error);
    },
    onError: () =>
      toast.error("We couldn't read the description. Please fill in the form instead."),
  });
  const reading = read.isPending;
  useEffect(() => onReadingChange?.(reading), [reading, onReadingChange]);
  const fileInput = useRef<HTMLInputElement>(null);
  const open = useMutation({
    mutationFn: async (file: File) => ({ name: file.name, result: await readDocument(file) }),
    onSuccess: ({ name, result }) => {
      if (result.ok) onVendorDocChange({ name, text: result.text, truncated: result.truncated });
      else toast.error(result.error);
    },
  });
  const [dragging, setDragging] = useState(false);
  const tooShort = text.trim().length < 10;

  return (
    <section className="rounded-2xl border bg-card p-6 shadow-sheet sm:p-8">
      <h2 className="font-display text-2xl font-medium tracking-tight">
        What do you want to use AI for?
      </h2>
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
        className="mt-5 min-h-44 rounded-xl bg-card p-4 text-base"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Try an example:</span>
        {EXAMPLES.map((example) => (
          <button
            key={example.label}
            type="button"
            onClick={() => {
              onTextChange(example.text);
              onVendorDocChange(
                example.vendor
                  ? {
                      name: "Sample vendor terms (made up)",
                      text: example.vendor,
                      truncated: false,
                    }
                  : null,
              );
            }}
            className="cursor-pointer rounded-full border bg-card px-3 py-1 text-xs transition-colors duration-200 ease-out hover:bg-accent"
          >
            {example.label}
          </button>
        ))}
      </div>
      <div className="mt-6 border-t pt-5">
        <p className="font-medium">
          The vendor's document{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </p>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Upload the vendor's data agreement, privacy policy or security sheet as PDF or Word. We
          read what it says about your data: where it is stored, how long it is kept and who can see
          it.
        </p>
        {vendorDoc ? (
          <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border bg-background px-3 py-2">
            <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium" data-testid="vendor-doc-name">
                {vendorDoc.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {vendorDoc.truncated
                  ? "Long document: we read the first part only."
                  : `${vendorDoc.text.length.toLocaleString("en")} characters read`}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onVendorDocChange(null)}>
              <X /> Remove
            </Button>
          </div>
        ) : (
          <>
            <input
              ref={fileInput}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              aria-label="Vendor document, PDF or Word"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) open.mutate(file);
              }}
            />
            <button
              type="button"
              disabled={open.isPending}
              onClick={() => fileInput.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files[0];
                if (file) open.mutate(file);
              }}
              className={cn(
                "mt-4 flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-2xl border border-dashed border-input px-4 py-7 text-center transition-colors duration-200 ease-out hover:border-primary hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60",
                dragging && "border-primary bg-muted",
              )}
            >
              {open.isPending ? (
                <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden />
              ) : (
                <Upload className="size-5 text-muted-foreground" aria-hidden />
              )}
              <span className="text-sm font-medium">
                {open.isPending ? "Opening the file…" : "Upload PDF or Word"}
              </span>
              <span className="text-xs text-muted-foreground">
                Drop the file here or click to choose
              </span>
            </button>
          </>
        )}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button size="lg" disabled={tooShort || read.isPending} onClick={() => read.mutate()}>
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
