import Link from "next/link";
import { FlaskConical, ShieldCheck } from "lucide-react";

export function Topbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-md">
      <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
        <div className="flex min-w-0 items-center gap-2 text-[11px] text-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-teal" strokeWidth={1.8} />
          <span className="hidden sm:inline">Teaching & research twin · no GMP or scale-up claim</span>
          <span className="sm:hidden">Research twin</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="chip hidden md:inline-flex">
            <span className="mono">v1.0</span> · 2026-12-06
          </span>
          <span className="chip chip-amber hidden sm:inline-flex">ILLUSTRATIVE PRODUCT</span>
          <Link
            href="/bioreactor"
            className="btn h-8 gap-1.5 px-2.5 text-[11px]"
            aria-label="Open the interactive bioreactor"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Run a batch</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
