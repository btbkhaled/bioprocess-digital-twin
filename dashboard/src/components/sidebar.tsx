"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  BookOpen,
  Droplets,
  FlaskConical,
  Gauge,
  Hexagon,
  LayoutDashboard,
  ShieldAlert,
  SlidersHorizontal,
  Wind,
} from "lucide-react";

import { cn } from "@/lib/utils";

const groups = [
  {
    label: "Twin",
    items: [
      { href: "/", label: "Overview", icon: LayoutDashboard },
      { href: "/bioreactor", label: "Bioreactor", icon: FlaskConical },
      { href: "/kinetics", label: "Kinetics & fit", icon: Activity },
    ],
  },
  {
    label: "Process",
    items: [
      { href: "/oxygen", label: "Oxygen transfer", icon: Wind },
      { href: "/fedbatch", label: "Fed-batch studio", icon: Droplets },
      { href: "/optimization", label: "Design search", icon: SlidersHorizontal },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { href: "/anomaly", label: "Fault detection", icon: ShieldAlert },
      { href: "/sensitivity", label: "Sensitivity", icon: BarChart3 },
    ],
  },
  {
    label: "Evidence",
    items: [{ href: "/methods", label: "Methods & limits", icon: BookOpen }],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="dark-panel sticky top-0 hidden h-screen w-[252px] shrink-0 flex-col border-r border-white/10 lg:flex">
      <div className="px-5 pb-5 pt-6">
        <Link href="/" className="group block">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-teal-300/30 bg-teal-300/10">
              <Hexagon className="h-5 w-5 text-teal-300" strokeWidth={1.8} />
            </span>
            <div>
              <div className="text-[14px] font-semibold leading-tight tracking-tight text-white">
                BioNsight
                <span className="block text-[10px] font-normal uppercase tracking-[0.2em] text-teal-300/70">
                  digital twin · 06
                </span>
              </div>
            </div>
          </div>
        </Link>
        <p className="mt-4 text-[11px] leading-relaxed text-white/50">
          An auditable E. coli fed-batch twin. Calibrated kinetics, explicit assumptions, synthetic faults.
        </p>
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.035] px-3 py-2">
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-teal-300" />
          <span className="mono text-[9px] uppercase tracking-[0.16em] text-teal-200/80">simulation online</span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-6 scroll-thin" aria-label="Primary">
        {groups.map((group) => (
          <div key={group.label} className="mb-5">
            <div className="px-2 pb-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/30">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn("nav-link")}
                    data-active={active}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-lg border border-white/10 bg-white/[0.035] p-3">
          <div className="text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">Snapshot</div>
          <div className="mono mt-1 text-xs text-white/80">2026-12-06</div>
          <div className="mt-2 flex flex-wrap gap-1">
            <span className="chip border-teal-300/25 bg-teal-300/10 text-teal-200">REAL</span>
            <span className="chip border-amber-300/25 bg-amber-300/10 text-amber-200">ILLUSTRATIVE</span>
          </div>
          <div className="mono mt-2 text-[9px] text-white/35">research use only</div>
        </div>
      </div>
    </aside>
  );
}
