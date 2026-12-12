import type { Light } from "@/lib/assessment/rules";
import { cn } from "@/lib/utils";

const LAMPS: { light: Light; on: string }[] = [
  { light: "red", on: "bg-signal-red shadow-[0_0_18px_var(--signal-red)]" },
  { light: "amber", on: "bg-signal-amber shadow-[0_0_18px_var(--signal-amber)]" },
  { light: "green", on: "bg-signal-green shadow-[0_0_18px_var(--signal-green)]" },
];

export function TrafficLight({ light, size = "lg" }: { light: Light | null; size?: "sm" | "lg" }) {
  return (
    <div
      role="img"
      aria-label={light ? `Traffic light: ${light}` : "Traffic light"}
      className={cn(
        "inline-flex shrink-0 flex-col rounded-full bg-signal-housing",
        size === "lg" ? "gap-2.5 p-3" : "gap-1 p-1.5",
      )}
    >
      {LAMPS.map((lamp) => (
        <span
          key={lamp.light}
          className={cn(
            "rounded-full transition-all duration-300 ease-out motion-reduce:transition-none",
            size === "lg" ? "size-9" : "size-2.5",
            light === lamp.light ? lamp.on : "bg-signal-off",
          )}
        />
      ))}
    </div>
  );
}
