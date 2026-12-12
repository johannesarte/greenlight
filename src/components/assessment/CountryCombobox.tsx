import { useId, useState } from "react";

import { COUNTRY_NAMES, COUNTRY_OPTIONS } from "@/lib/assessment/country";
import type { Country } from "@/lib/assessment/schema";
import { cn } from "@/lib/utils";

/** A text field that suggests countries as you type. Arrow keys and Enter pick one. */
export function CountryCombobox({
  id,
  value,
  onChange,
  allowUnknown = true,
}: {
  id: string;
  value: Country;
  onChange: (country: Country) => void;
  allowUnknown?: boolean;
}) {
  const listId = useId();
  // null while the field shows the chosen country; a string while the user is typing.
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);

  const text = query ?? (value === "unknown" ? "" : COUNTRY_NAMES[value]);
  const needle = (query ?? "").trim().toLowerCase();
  // Names that start with the typed letters come first, then names that contain them.
  const options = COUNTRY_OPTIONS.filter((o) => allowUnknown || o.value !== "unknown");
  const matches = [
    ...options.filter((o) => o.label.toLowerCase().startsWith(needle)),
    ...options.filter(
      (o) => !o.label.toLowerCase().startsWith(needle) && o.label.toLowerCase().includes(needle),
    ),
  ];
  const open = query !== null;
  const pick = (country: Country) => {
    onChange(country);
    setQuery(null);
  };

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && matches[active] ? `${listId}-${matches[active].value}` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder="Type a country"
        value={text}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onFocus={(e) => e.target.select()}
        onBlur={() => setQuery(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (!open) return setQuery("");
            const step = e.key === "ArrowDown" ? 1 : -1;
            setActive((active + step + matches.length) % Math.max(matches.length, 1));
          } else if (e.key === "Enter" && open && matches[active]) {
            e.preventDefault();
            pick(matches[active].value);
          } else if (e.key === "Escape" && open) {
            setQuery(null);
          }
        }}
        className="h-12 w-full rounded-xl border border-input bg-background px-4 text-base focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-hidden"
      />
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Countries"
          className="absolute inset-x-0 top-full z-20 mt-2 max-h-64 overflow-y-auto rounded-xl border bg-card p-1 shadow-lift"
        >
          {matches.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">No country matches “{query}”.</li>
          ) : (
            matches.map((option, i) => (
              <li
                key={option.value}
                id={`${listId}-${option.value}`}
                role="option"
                aria-selected={i === active}
                // Keep focus in the field so the click lands before the list closes.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(option.value)}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "cursor-pointer rounded-lg px-3 py-2 text-base",
                  i === active && "bg-accent text-accent-foreground",
                )}
              >
                {option.label}
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
