import { Link } from "@tanstack/react-router";

const linkClass = "rounded-sm transition-colors duration-200 hover:text-foreground";

export function SiteFooter() {
  return (
    <footer className="border-t print:hidden">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-10 text-sm text-muted-foreground">
        <p>
          <span className="mr-3 font-display text-base font-medium text-foreground">Greenlight</span>
          Built at Fixathon Lund 2026
        </p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link to="/" hash="how-it-works" className={linkClass}>
            How it works
          </Link>
          <Link to="/municipalities" className={linkClass}>
            For municipalities
          </Link>
          <Link to="/about" className={linkClass}>
            About
          </Link>
          <Link to="/check" className={linkClass}>
            Try a check
          </Link>
        </nav>
      </div>
    </footer>
  );
}
