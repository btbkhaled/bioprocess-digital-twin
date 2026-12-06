"use client";

import { Activity, Gauge, ShieldAlert } from "lucide-react";

import { ReactorSimulator } from "@/components/reactor-simulator";
import { Callout, ChartFrame, EvidenceBadge, MethodNote, PageHeader, Section } from "@/components/ui";
import { kinetics } from "@/lib/data";


const stateDefinitions = [
  ["X", "Biomass", "g DW/L", "growing, oxygen- and acetate-limited"],
  ["S", "Glucose", "g/L", "carbon and energy source"],
  ["A", "Acetate", "g/L", "overflow by-product, re-consumed at low glucose"],
  ["P", "Product", "g/L", "illustrative Luedeking–Piret product"],
  ["V", "Volume", "L", "feed accumulation, no bleed"],
  ["DO", "Dissolved oxygen", "% saturation", "quasi-steady oxygen transfer"],
];

export default function BioreactorPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Interactive twin"
        title="Turn the operating knobs, watch the physiology respond."
        description="A browser-side RK4 simulation of the same model used in the Python pipeline. Change feed, agitation, aeration and feed concentration; the guardrails flag oxygen and residual-glucose excursions."
        badges={
          <>
            <EvidenceBadge tier="CALIBRATED" label="growth + acetate" />
            <EvidenceBadge tier="ILLUSTRATIVE" label="product" />
            <span className="chip chip-cyan">client-side · no server</span>
          </>
        }
        actions={
          <div className="flex items-center gap-2 text-[10px] text-muted">
            <Activity className="h-3.5 w-3.5 text-teal" /> 48 h · 0.01 h step
          </div>
        }
      />

      <ReactorSimulator />

      <Section
        title="What the states mean"
        description="The model is intentionally small. Each state has a physical unit, a balance and a documented boundary."
        className="mt-8"
      >
        <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
          <ChartFrame title="State dictionary" description="The simulator exposes five integrated states and one algebraic state." source="BioNsight model contract">
            <table className="table">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>State</th>
                  <th>Unit</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {stateDefinitions.map(([symbol, name, unit, role]) => (
                  <tr key={symbol}>
                    <td className="mono font-medium text-teal">{symbol}</td>
                    <td className="font-medium text-ink">{name}</td>
                    <td className="mono text-[11px] text-muted">{unit}</td>
                    <td className="text-[11px] text-muted">{role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ChartFrame>

          <div className="space-y-4">
            <Callout tone="amber" title="Operating guardrails are not specifications">
              The simulator flags DO below 20% or residual glucose above 5 g/L. These are teaching thresholds chosen for
              this project, not validated critical process parameters or regulatory acceptance criteria.
            </Callout>
            <ChartFrame title="Model equations" description="The full ODE system is exported to the methods page and the technical report.">
              <div className="space-y-2">
                {kinetics.equations.slice(0, 6).map((equation) => (
                  <div key={equation.label} className="rounded-lg border border-line bg-paper/50 px-3 py-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{equation.label}</div>
                    <div className="mono mt-1 text-[11px] leading-relaxed text-ink">{equation.expression}</div>
                    <div className="mt-1 text-[10px] text-muted">{equation.note}</div>
                  </div>
                ))}
              </div>
            </ChartFrame>
          </div>
        </div>
      </Section>

      <Section title="How to read the run" description="Three checks before you trust a titre.">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="card p-4">
            <Gauge className="h-4 w-4 text-cyan" />
            <h3 className="mt-2 text-sm font-semibold text-ink">1 · Oxygen</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              If DO falls below 20%, growth is oxygen-limited. The model slows μ; it does not let biomass grow through an
              oxygen wall.
            </p>
          </div>
          <div className="card p-4">
            <ShieldAlert className="h-4 w-4 text-amber" />
            <h3 className="mt-2 text-sm font-semibold text-ink">2 · Residual glucose</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Glucose above 5 g/L at 48 h means the feed outran demand. The titre may look high while the downstream load
              and acetate risk are worse.
            </p>
          </div>
          <div className="card p-4">
            <Activity className="h-4 w-4 text-violet" />
            <h3 className="mt-2 text-sm font-semibold text-ink">3 · Product boundary</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              The purple product curve is illustrative. It uses plausible α, β and degradation values but no experimental
              product data.
            </p>
          </div>
        </div>
      </Section>

      <MethodNote title="Why a browser-side simulator?">
        The dashboard ships a deterministic TypeScript RK4 of the same equations used in Python. It is not a surrogate
        model and it does not call a server. The Python pipeline remains the source of truth for calibration, sensitivity
        and exported scenarios; the browser is an exploration layer.
      </MethodNote>
    </div>
  );
}
