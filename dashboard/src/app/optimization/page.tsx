"use client";

import { ArrowUpRight, CheckCircle2, SlidersHorizontal, Target } from "lucide-react";

import { LineChart } from "@/components/charts/line-chart";
import { ScatterChart } from "@/components/charts/scatter-chart";
import { Callout, ChartFrame, EvidenceBadge, MethodNote, MetricCard, PageHeader, Section } from "@/components/ui";
import { optimization } from "@/lib/data";
import { formatNumber } from "@/lib/utils";


export default function OptimizationPage() {
  const best = optimization.best;
  const designs = optimization.designs;
  const feasible = designs.filter((design) => design.feasible);
  const colors = designs.map((design) => (design.feasible ? "#0f766e" : "#b45309"));

  return (
    <div>
      <PageHeader
        eyebrow="Process design search"
        title="Explore the recipe space before you turn a knob."
        description="A 600-design Latin hypercube sweeps feed, ramp, start time, agitation, aeration and feed concentration. The feasibility filter rejects runs with high acetate, low DO, high volume or residual glucose."
        badges={
          <>
            <EvidenceBadge tier="ILLUSTRATIVE" label="design search" />
            <span className="chip chip-cyan">{optimization.n_designs} designs</span>
            <span className="chip chip-teal">{optimization.summary.feasible} feasible</span>
          </>
        }
        actions={
          <div className="flex items-center gap-2 text-[10px] text-muted">
            <SlidersHorizontal className="h-3.5 w-3.5 text-teal" /> 6 variables · 4 constraints
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Best titre" value={formatNumber(optimization.summary.best_titer, 2)} unit="g/L" note="highest product titre in the design cloud" tone="violet" />
        <MetricCard label="Balanced recipe" value={formatNumber(best.titer, 2)} unit="g/L" note={`score ${formatNumber(best.score, 2)} after guardrails`} tone="teal" />
        <MetricCard label="Feasible designs" value={String(optimization.summary.feasible)} unit={`/ ${optimization.summary.total}`} note="acetate ≤ 2 g/L, DO ≥ 20%, V ≤ 2 L, glucose ≤ 5 g/L" tone="cyan" />
        <MetricCard label="Median titre" value={formatNumber(optimization.summary.median_titer, 2)} unit="g/L" note="most random recipes are mediocre" tone="amber" />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <ChartFrame
          title="Titre vs residual glucose"
          description="Green points pass all four guardrails; amber points fail at least one. The cloud shows why a single ‘best titre’ can be a bad recipe."
          source="600 Latin hypercube designs · 48 h simulation · 0.02 h step"
          footer={<span className="chip">feasible = green · rejected = amber</span>}
        >
          <ScatterChart
            data={designs}
            xKey="glucose_end"
            yKey="titer"
            zKey="do_min"
            xLabel="residual glucose (g/L)"
            yLabel="titre (g/L)"
            height={320}
            colors={colors}
            xFormatter={(value) => formatNumber(value, 1)}
            yFormatter={(value) => formatNumber(value, 1)}
          />
        </ChartFrame>

        <div className="space-y-4">
          <div className="card p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="eyebrow">Balanced recipe</div>
                <h2 className="display mt-1 text-[1.4rem] text-ink">The recommended starting point</h2>
              </div>
              <Target className="h-4 w-4 text-teal" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[
                ["Initial feed", `${(best.f0 * 1000).toFixed(2)} mL/h`],
                ["Feed ramp", `${best.mu_set.toFixed(3)} h⁻¹`],
                ["Feed start", `${best.t_start.toFixed(1)} h`],
                ["Agitation", `${best.rpm.toFixed(0)} rpm`],
                ["Aeration", `${best.vvm.toFixed(2)} vvm`],
                ["Feed glucose", `${best.feed_glucose.toFixed(0)} g/L`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border border-line bg-paper/50 px-2.5 py-2">
                  <div className="text-[8px] uppercase tracking-[0.12em] text-muted">{label}</div>
                  <div className="mono mt-1 text-[11px] text-ink">{value}</div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="chip chip-teal">titre {formatNumber(best.titer, 2)} g/L</span>
              <span className="chip chip-cyan">DO {formatNumber(best.do_min, 0)}%</span>
              <span className="chip">V {formatNumber(best.volume, 2)} L</span>
              <span className="chip">S {formatNumber(best.glucose_end, 2)} g/L</span>
            </div>
          </div>
          <Callout tone="amber" title="A search, not a proof">
            Latin hypercube sampling explores a bounded design space. It does not prove global optimality, and it cannot
            replace a DOE campaign or a GMP process characterisation.
          </Callout>
        </div>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <ChartFrame title="Balanced recipe trajectory" description="Biomass and product for the selected feasible design." source="48 h simulation · same calibrated kinetic core">
          <LineChart
            data={optimization.trajectory}
            xKey="t"
            height={290}
            xFormatter={(value) => `${value} h`}
            series={[
              { key: "X", label: "Biomass (g/L)", color: "#0f766e" },
              { key: "P", label: "Product (g/L)", color: "#6d28d9", dashed: true },
              { key: "S", label: "Glucose (g/L)", color: "#b45309" },
            ]}
          />
        </ChartFrame>
        <ChartFrame title="Oxygen and feed" description="The selected recipe keeps DO above the guardrail while the feed ramps." source="Quasi-steady oxygen balance">
          <LineChart
            data={optimization.trajectory}
            xKey="t"
            height={290}
            xFormatter={(value) => `${value} h`}
            series={[
              { key: "DO", label: "DO (%)", color: "#0891b2" },
              { key: "F", label: "Feed (L/h ×10³)", color: "#64748b" },
            ]}
          />
        </ChartFrame>
      </div>

      <Section title="Top 12 designs" description="Ranked by the balanced score after feasibility filtering. The table is deliberately dense: every recipe is inspectable." className="mt-8">
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Feed</th>
                  <th>Ramp</th>
                  <th>Start</th>
                  <th>rpm</th>
                  <th>vvm</th>
                  <th>Sf</th>
                  <th>Titre</th>
                  <th>DO min</th>
                  <th>S end</th>
                  <th>Feasible</th>
                </tr>
              </thead>
              <tbody>
                {optimization.top.map((design, index) => (
                  <tr key={`${design.f0}-${index}`}>
                    <td className="mono text-[10px] text-muted">{index + 1}</td>
                    <td className="mono text-[10px]">{(design.f0 * 1000).toFixed(2)}</td>
                    <td className="mono text-[10px]">{design.mu_set.toFixed(2)}</td>
                    <td className="mono text-[10px]">{design.t_start.toFixed(1)}</td>
                    <td className="mono text-[10px]">{design.rpm.toFixed(0)}</td>
                    <td className="mono text-[10px]">{design.vvm.toFixed(2)}</td>
                    <td className="mono text-[10px]">{design.feed_glucose.toFixed(0)}</td>
                    <td className="mono text-[11px] text-violet">{formatNumber(design.titer, 2)}</td>
                    <td className="mono text-[11px] text-cyan">{formatNumber(design.do_min, 0)}</td>
                    <td className="mono text-[11px]">{formatNumber(design.glucose_end, 2)}</td>
                    <td>
                      {design.feasible ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-teal"><CheckCircle2 className="h-3 w-3" /> pass</span>
                      ) : (
                        <span className="text-[10px] text-amber">reject</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <MethodNote title="Why a balanced score?">
          The score rewards titre but penalises residual glucose above 1 g/L, acetate above 1 g/L and DO below 25%. The
          weights are a transparent design choice, not a universal objective. Change them and the ranking will change.
        </MethodNote>
        <div className="card p-4">
          <div className="flex items-center gap-2">
            <ArrowUpRight className="h-4 w-4 text-teal" />
            <h3 className="text-sm font-semibold text-ink">What to do with this page</h3>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Use the recipe table to form hypotheses, then test them on the interactive reactor or in a real DOE. Do not
            treat the top row as a validated operating recipe.
          </p>
        </div>
      </div>
    </div>
  );
}
