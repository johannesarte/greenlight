import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const linkClass =
  "rounded-sm text-[0.9375rem] text-muted-foreground transition-colors duration-200 hover:text-foreground data-[status=active]:text-foreground";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-card print:hidden">
      <div className="mx-auto grid h-18 max-w-[1120px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 md:grid-cols-[1fr_auto_1fr]">
        <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
          <Link to="/" hash="how-it-works" className={linkClass} activeOptions={{ includeHash: true }}>
            How it works
          </Link>
          <Link to="/municipalities" className={linkClass}>
            For municipalities
          </Link>
          <Link to="/about" className={linkClass}>
            About
          </Link>
        </nav>
        <Link to="/" className="min-w-0 rounded-sm">
          <Logo className="text-2xl" />
        </Link>
        <div className="flex items-center justify-end gap-2">
          <ThemeToggle />
          <Button asChild size="lg">
            <Link to="/">
              Try a check <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
