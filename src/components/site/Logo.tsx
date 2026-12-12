import { cn } from "@/lib/utils";

/** The Greenlight wordmark: the dot on the "i" is the green light. Colours follow light and dark mode. */
export function Logo({ className }: { className?: string }) {
  return (
    <span role="img" aria-label="Greenlight" className={cn("inline-flex font-sans leading-none font-semibold tracking-[-0.03em] text-logo-ink", className)}>
      <span aria-hidden>Greenl</span>
      <span aria-hidden className="relative">
        ı<span className="absolute top-[-0.02em] left-1/2 size-[0.3em] -translate-x-[35%] rounded-full bg-logo-dot" />
      </span>
      <span aria-hidden>ght</span>
    </span>
  );
}
