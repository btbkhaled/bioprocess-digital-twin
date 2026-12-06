"use client";

import { BarChart3, Info, MoveUpRight } from "lucide-react";

import { BarChart } from "@/components/charts/bar-chart";
import { ScatterChart } from "@/components/charts/scatter-chart";
import { Callout, ChartFrame, EvidenceBadge, MethodNote, PageHeader, Section } from "@/components/ui";
import { sensitivity } from "@/lib/data";
import { formatNumber } from "@/lib/utils";


export default function SensitivityPage() {
  const titerRows = sensitivity.outputs.titer ?? [];
  const acetateRows = sensitivity.outputs.acetate_max ?? [];
  const titerBars = titerRows.map((row) => ({ factor: row.label, S1: row.s1, ST: row.st }));
  const acetateBars = acetateRows.map((row) => ({ factor: row.label, S1: row.s1, ST: row.st }));

  return (
    <div>
      <PageHeader
        eyebrow="Global sensitivity"
        title="Which uncertainty actually changes the decision?"
        description="Saltelli/Jansen Sobol indices over six kinetic parameters. The design is quasi-Monte Carlo, the outputs are model outputs, and the indices describe this simulator — not experimental variance."
        badges={
          <>
            <EvidenceBadge tier="ILLUSTRATIVE" label="variance decomposition" />
            <span className="chip chip-cyan">{sensitivity.n_simulations} simulations</span>
            <span className="chip">N = {sensitivity.n_base}</span>
          </>
        }
        actions={
          <div className="flex items-center gap-2 text-[10px] text-muted">
            <BarChart3 className="h-3.5 w-3.5 text-teal" /> first + total order
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartFrame
          title="Product titre"
          description="First-order (S1) and total-order (ST) indices. The gap is interaction and non-linearity."
          source="Sobol, 512 base samples, clipped at zero"
          footer={<span className="chip chip-teal">S1</span>}
        >
          <BarChart
            data={titerBars}
            xKey="factor"
            layout="vertical"
            height={300}
            series={[
              { key: "S1", label: "first order", color: "#0f766e" },
              { key: "ST", label: "total order", color: "#b45309" },
            ]}
            showLegend
            yFormatter={(value) => formatNumber(value, 2)}
          />
        </ChartFrame>
        <ChartFrame
          title="Peak acetate"
          description="Acetate is dominated by the biomass yield and the acetate yield in this parameter range."
          source="Sobol, 512 base samples, clipped at zero"
          footer={<span className="chip chip-amber">S1</span>}
        >
          <BarChart
            data={acetateBars}
            xKey="factor"
            layout="vertical"
            height={300}
            series={[
              { key: "S1", label: "first order", color: "#b91c1c" },
              { key: "ST", label: "total order", color: "#b45309" },
            ]}
            showLegend
            yFormatter={(value) => formatNumber(value, 2)}
          />
        </ChartFrame>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1fr_1fr]">
        <ChartFrame title="Design cloud" description="Titre vs peak acetate across the Sobol design. The cloud is the simulator's response surface, not data.">
          <ScatterChart
            data={sensitivity.design}
            xKey="acetate_max"
            yKey="titer"
            xLabel="peak acetate (g/L)"
            yLabel="titre (g/L)"
            height={300}
            color="#0891b2"
            xFormatter={(value) => formatNumber(value, 2)}
            yFormatter={(value) => formatNumber(value, 1)}
          />
        </ChartFrame>
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <h2 className="text-[13px] font-semibold text-ink">Factor ranges</h2>
              <p className="text-[10px] text-muted">Uniform ranges used for the Sobol design.</p>
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>Factor</th>
                  <th>Unit</th>
                  <th>Range</th>
                </tr>
              </thead>
              <tbody>
                {sensitivity.factors.map((factor) => (
                  <tr key={factor.key}>
                    <td className="font-medium text-ink">{factor.label}</td>
                    <td className="mono text-[10px] text-muted">{factor.unit}</td>
                    <td className="mono text-[10px]">{formatNumber(factor.low, 2)} – {formatNumber(factor.high, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Callout tone="amber" title="Read the indices carefully">
            A total-order index above one is possible with noisy Monte Carlo estimates. Negative first-order estimates
            were clipped to zero for display; the raw estimator is reported in the JSON. These indices are not
            experimental variance components.
          </Callout>
        </div>
      </div>

      <Section title="What this changes" description="Sensitivity is a prioritisation tool, not a verdict." className="mt-8">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="card p-4">
            <MoveUpRight className="h-4 w-4 text-teal" />
            <h3 className="mt-2 text-sm font-semibold text-ink">Titre is yield-limited</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Yxs and Ks dominate the titre indices. That points to substrate-to-biomass conversion and affinity as the
              first parameters to tighten with better data.
            </p>
          </div>
          <div className="card p-4">
            <BarChart3 className="h-4 w-4 text-amber" />
            <h3 className="mt-2 text-sm font-semibold text-ink">Acetate is yield-driven</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              The acetate yield and biomass yield dominate peak acetate. Acetate inhibition is less influential in the
              sampled range.
            </p>
          </div>
          <div className="card p-4">
            <Info className="h-4 w-4 text-cyan" />
            <h3 className="mt-2 text-sm font-semibold text-ink">What is missing</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Parameter correlation, measurement error and model-form uncertainty are not represented. A full Bayesian
              calibration would be the next step.
            </p>
          </div>
        </div>
      </Section>

      <MethodNote title="Sobol implementation">
        {sensitivity.method} The model is run for A, B and six AB matrices; first-order and total-order indices use the
        Jansen estimators. The design is seeded and reproducible from the Python pipeline.
      </MethodNote>
    </div>
  );
}
