import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

/** Light by default; the choice is remembered in this browser and applied before first paint in __root.tsx. */
export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      window.localStorage.setItem("greenlight-theme", next ? "dark" : "light");
    } catch {
      // Without storage the choice lasts for this visit only.
    }
  };
  return (
    <Button type="button" variant="ghost" size="icon" aria-pressed={dark} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={toggle}>
      {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
    </Button>
  );
}
