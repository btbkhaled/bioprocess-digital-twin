"use client";

import Link from "next/link";
import { ArrowRight, Droplets, FlaskConical, Waves } from "lucide-react";

import { LineChart } from "@/components/charts/line-chart";
import { Callout, ChartFrame, EvidenceBadge, MethodNote, PageHeader, Section } from "@/components/ui";
import { fedbatch } from "@/lib/data";
import { SCENARIO_COLORS, formatNumber } from "@/lib/utils";


export default function FedbatchPage() {
  const scenarios = fedbatch.scenarios.scenarios;
  const productRows = scenarios[0]?.series.map((point, index) => {
    const row: Record<string, string | number> = { t: point.t };
    for (const scenario of scenarios) row[scenario.key] = scenario.series[index]?.P ?? 0;
    return row;
  }) ?? [];
  const doRows = scenarios[0]?.series.map((point, index) => {
    const row: Record<string, string | number> = { t: point.t };
    for (const scenario of scenarios) row[scenario.key] = scenario.series[index]?.DO ?? 0;
    return row;
  }) ?? [];
  const series = scenarios.map((scenario) => ({
    key: scenario.key,
    label: scenario.label,
    color: SCENARIO_COLORS[scenario.key] ?? "#0f766e",
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Fed-batch studio"
        title="Same organism. Five different operating stories."
        description="Batch, constant feed, exponential feed, pulse feed and an overfeed stress case. Compare titre, biomass, residual glucose, acetate and dissolved oxygen without leaving the workspace."
        badges={
          <>
            <EvidenceBadge tier="CALIBRATED" label="kinetic core" />
            <EvidenceBadge tier="ILLUSTRATIVE" label="feed recipes" />
            <span className="chip chip-cyan">48 h · deterministic</span>
          </>
        }
        actions={
          <Link href="/optimization" className="btn btn-teal h-9 text-xs">
            Search the design space <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {scenarios.map((scenario) => (
          <div key={scenario.key} className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: SCENARIO_COLORS[scenario.key] ?? "#0f766e" }} />
              <span className="chip mono">{(scenario.operating.f0 * 1000).toFixed(2)} mL/h</span>
            </div>
            <h2 className="mt-3 text-sm font-semibold text-ink">{scenario.label}</h2>
            <div className="mono mt-2 text-xl text-ink">{formatNumber(scenario.final.product, 2)} <span className="text-xs text-muted">g/L</span></div>
            <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-muted">product titre</p>
            <p className="mt-3 line-clamp-3 text-[11px] leading-relaxed text-muted">{scenario.description}</p>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              <div className="rounded border border-line bg-paper/50 px-2 py-1.5">
                <div className="text-[8px] uppercase tracking-[0.12em] text-muted">X</div>
                <div className="mono text-[11px] text-teal">{formatNumber(scenario.final.biomass, 1)}</div>
              </div>
              <div className="rounded border border-line bg-paper/50 px-2 py-1.5">
                <div className="text-[8px] uppercase tracking-[0.12em] text-muted">DO min</div>
                <div className="mono text-[11px] text-cyan">{formatNumber(scenario.final.do_min, 0)}%</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <ChartFrame
          title="Product titre over time"
          description="The product module is illustrative; the relative ranking of feed strategies is a model output, not a measured process comparison."
          source="BioNsight simulation · calibrated kinetics · 48 h"
          footer={<span className="chip chip-amber">ILLUSTRATIVE PRODUCT</span>}
        >
          <LineChart data={productRows} xKey="t" height={300} xFormatter={(value) => `${value} h`} series={series} />
        </ChartFrame>
        <ChartFrame
          title="Dissolved oxygen"
          description="The overfeed case shows what happens when the feed outruns oxygen transfer. The other scenarios stay in the reference envelope."
          source="Quasi-steady oxygen balance · kLa 3000 h⁻¹ for reference / overfeed"
        >
          <LineChart data={doRows} xKey="t" height={300} xFormatter={(value) => `${value} h`} series={series} />
        </ChartFrame>
      </div>

      <Section title="Operating comparison" description="Every number below comes from the same exported scenario bundle." className="mt-8">
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Scenario</th>
                  <th>Feed</th>
                  <th>Product</th>
                  <th>Biomass</th>
                  <th>Peak acetate</th>
                  <th>Residual glucose</th>
                  <th>Volume</th>
                  <th>Min DO</th>
                </tr>
              </thead>
              <tbody>
                {scenarios.map((scenario) => (
                  <tr key={scenario.key}>
                    <td className="font-medium text-ink">{scenario.label}</td>
                    <td className="mono text-[10px] text-muted">
                      {scenario.operating.profile === 0
                        ? "none"
                        : scenario.operating.profile === 1
                          ? `constant ${(scenario.operating.f0 * 1000).toFixed(1)} mL/h`
                          : scenario.operating.profile === 2
                            ? `exp ${scenario.operating.mu_set.toFixed(2)} h⁻¹ → ${(scenario.operating.f_max * 1000).toFixed(1)} mL/h`
                            : "pulse 30 min / 2 h"}
                    </td>
                    <td className="mono text-[11px] text-violet">{formatNumber(scenario.final.product, 2)} g/L</td>
                    <td className="mono text-[11px] text-teal">{formatNumber(scenario.final.biomass, 1)} g/L</td>
                    <td className="mono text-[11px] text-amber">{formatNumber(scenario.final.acetate_max, 2)} g/L</td>
                    <td className="mono text-[11px]">{formatNumber(scenario.final.glucose_end, 1)} g/L</td>
                    <td className="mono text-[11px]">{formatNumber(scenario.final.volume_end, 2)} L</td>
                    <td className="mono text-[11px] text-cyan">{formatNumber(scenario.final.do_min, 0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <Section title="Feed logic" description="The feed profile is an input, not a hidden controller.">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="card p-4">
            <Droplets className="h-4 w-4 text-cyan" />
            <h3 className="mt-2 text-sm font-semibold text-ink">Exponential feed</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              F(t) = min[f₀ · exp(μset · (t − t₀)), Fmax]. The cap is what makes the overfeed case interesting: once the
              pump saturates, the culture can no longer follow the exponential demand.
            </p>
          </div>
          <div className="card p-4">
            <FlaskConical className="h-4 w-4 text-teal" />
            <h3 className="mt-2 text-sm font-semibold text-ink">Batch phase</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              All scenarios start with 12 g/L glucose and no feed until hour 6. This gives the inoculum time to establish
              before the feed is switched on.
            </p>
          </div>
          <div className="card p-4">
            <Waves className="h-4 w-4 text-amber" />
            <h3 className="mt-2 text-sm font-semibold text-ink">Overfeed stress</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              The overfeed case is not a recommendation. It is a boundary case that shows glucose accumulation and the
              downstream burden of a feed strategy that outruns demand.
            </p>
          </div>
        </div>
      </Section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Callout tone="teal" title="What is comparable">
          The scenarios share the same kinetic parameters, initial state, temperature and oxygen correlation. Differences
          are driven by the feed profile and the operating envelope.
        </Callout>
        <Callout tone="amber" title="What is not comparable">
          These are simulations, not matched experiments. A real comparison would need measured titres, residual glucose,
          acetate, OUR and kLa on the same reactor. The dashboard is a hypothesis generator.
        </Callout>
      </div>

      <div className="mt-6">
        <MethodNote title="Why include an overfeed case?">
          A digital twin is most useful at the edges. The overfeed case makes the failure mode visible: residual glucose
          accumulates, the volume burden rises, and the product number alone can look acceptable while the process is
          operationally poor.
        </MethodNote>
      </div>
    </div>
  );
}
