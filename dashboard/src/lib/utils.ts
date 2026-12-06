import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const rounded = Number(value).toFixed(digits);
  const negative = rounded.startsWith("-");
  const [integerPart, fractionPart] = (negative ? rounded.slice(1) : rounded).split(".");
  const grouped = (integerPart ?? "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${grouped}${fractionPart ? `.${fractionPart}` : ""}`;
}

export function formatCompact(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return formatNumber(value);
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${(value * 100).toFixed(digits)}%`;
}

export function formatSigned(value: number, digits = 2): string {
  if (Number.isNaN(value)) return "—";
  return `${value > 0 ? "+" : ""}${value.toFixed(digits)}`;
}

export const TIER_STYLES: Record<string, string> = {
  REAL: "chip chip-teal",
  CALIBRATED: "chip chip-cyan",
  ILLUSTRATIVE: "chip chip-amber",
  SYNTHETIC: "chip chip-violet",
  real: "chip chip-teal",
  calibrated: "chip chip-cyan",
  illustrative: "chip chip-amber",
  synthetic: "chip chip-violet",
};

export const PALETTE = ["#0f766e", "#0891b2", "#b45309", "#6d28d9", "#15803d", "#b91c1c", "#0e7490", "#64748b"];

export const SCENARIO_COLORS: Record<string, string> = {
  batch: "#64748b",
  constant: "#0891b2",
  exponential: "#0f766e",
  pulse: "#6d28d9",
  overfeed: "#b45309",
};

export const STATE_COLORS: Record<string, string> = {
  X: "#0f766e",
  S: "#b45309",
  A: "#b91c1c",
  P: "#6d28d9",
  DO: "#0891b2",
  F: "#64748b",
};
