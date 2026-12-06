"use client";

import Link from "next/link";
import { ArrowRight, Beaker, CircleDot, Database, FlaskConical, GitBranch, ShieldCheck } from "lucide-react";

import { DualAxisChart } from "@/components/charts/dual-axis-chart";
import { LineChart } from "@/components/charts/line-chart";
import { ProcessSchematic } from "@/components/process-schematic";
import { Callout, ChartFrame, EvidenceBadge, MetricCard, Section } from "@/components/ui";
import { overview, referenceScenario, scenarios } from "@/lib/data";
import { SCENARIO_COLORS, formatNumber } from "@/lib/utils";

export default function OverviewPage() {
  const reference = referenceScenario.series;
  const headline = overview.calibration_headline;

  return (
    <div>
      <section className="dark-panel relative overflow-hidden rounded-2xl border border-white/10 p-5 sm:p-7 lg:p-9">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-25" />
        <div className="relative grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip border-teal-300/25 bg-teal-300/10 text-teal-200">SIGNATURE PROJECT 06</span>
              <span className="chip border-white/15 bg-white/5 text-white/65">BIOPROCESS · BIOMANUFACTURING</span>
            </div>
            <h1 className="display mt-5 max-w-2xl text-[2.35rem] leading-[0.98] text-white sm:text-[3.4rem]">
              A bioprocess twin
              <span className="block text-teal-300">you can audit.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/60">
              Monod growth, acetate overflow, oxygen transfer and a Luedeking–Piret product module in one transparent
              fed-batch simulator. The kinetics are fitted to open experimental data; every illustrative layer is labelled.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/bioreactor" className="btn btn-teal">
                <FlaskConical className="h-3.5 w-3.5" /> Run the reactor
              </Link>
              <Link href="/kinetics" className="btn border-white/20 bg-white/5 text-white hover:bg-white/10">
                <Beaker className="h-3.5 w-3.5" /> See the fit
              </Link>
              <Link href="/methods" className="btn border-white/15 bg-transparent text-white/65 hover:bg-white/5">
                <ShieldCheck className="h-3.5 w-3.5" /> Evidence boundaries
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[10px] text-white/40">
              <span className="flex items-center gap-1.5">
                <CircleDot className="h-3 w-3 text-teal-300" /> 38 literature observations
              </span>
              <span className="flex items-center gap-1.5">
                <CircleDot className="h-3 w-3 text-amber-300" /> synthetic fault library
              </span>
              <span className="flex items-center gap-1.5">
                <CircleDot className="h-3 w-3 text-cyan-300" /> no GMP claim
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.035] p-2">
            <ProcessSchematic compact />
            <div className="grid grid-cols-3 gap-2 px-2 pb-2">
              <div className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2">
                <div className="text-[8px] uppercase tracking-[0.15em] text-white/35">Titer</div>
                <div className="mono mt-1 text-sm text-teal-200">{formatNumber(referenceScenario.final.product, 2)} g/L</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2">
                <div className="text-[8px] uppercase tracking-[0.15em] text-white/35">Biomass</div>
                <div className="mono mt-1 text-sm text-white/80">{formatNumber(referenceScenario.final.biomass, 1)} g/L</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2">
                <div className="text-[8px] uppercase tracking-[0.15em] text-white/35">Min DO</div>
                <div className="mono mt-1 text-sm text-cyan-200">{formatNumber(referenceScenario.final.do_min, 0)} %</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {overview.kpis.map((kpi) => (
          <MetricCard
            key={kpi.label}
            label={kpi.label}
            value={formatNumber(kpi.value, kpi.label.includes("RMSE") ? 3 : 2)}
            unit={kpi.unit}
            note={kpi.note}
            tone={kpi.label.includes("oxygen") ? "cyan" : kpi.label.includes("RMSE") ? "amber" : kpi.label.includes("biomass") ? "teal" : "violet"}
          />
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <ChartFrame
          title="Reference 48 h trajectory"
          description="Exponential feed, 700 rpm, 2 vvm. The product curve is an illustrative module, not a measured titre."
          source="BioNsight simulation · calibrated growth/substrate/acetate block"
          footer={<span className="chip chip-amber">PRODUCT ILLUSTRATIVE</span>}
        >
          <DualAxisChart
            data={reference}
            xKey="t"
            height={250}
            xFormatter={(value) => `${value} h`}
            left={[{ key: "X", label: "Biomass (g/L, left)", color: "#0f766e" }]}
            right={[{ key: "P", label: "Product (g/L, right)", color: "#6d28d9", dashed: true }]}
          />
          <div className="mt-2 border-t border-line pt-2">
            <div className="mb-1 flex items-center justify-between px-1 text-[10px] text-muted">
              <span className="font-semibold uppercase tracking-[0.12em]">Substrate & acetate</span>
              <span>g/L</span>
            </div>
            <LineChart
              data={reference}
              xKey="t"
              height={160}
              showLegend={false}
              xFormatter={(value) => `${value} h`}
              series={[
                { key: "S", label: "Glucose (g/L)", color: "#b45309" },
                { key: "A", label: "Acetate (g/L)", color: "#b91c1c" },
              ]}
            />
          </div>
        </ChartFrame>

        <div className="card p-4 sm:p-5">
          <div className="eyebrow">Calibration at a glance</div>
          <h2 className="display mt-1 text-[1.5rem] text-ink">The data hold the model accountable.</h2>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            The 1 mM and 10 mM acetate batch conditions are used for calibration. The 30 mM condition is held out as a
            stress test. Acetate is reported by RMSE because its low variance makes R² unstable.
          </p>
          <div className="mt-5 space-y-3">
            <div className="rounded-lg border border-line bg-paper/60 p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[10px] uppercase tracking-[0.14em] text-muted">Biomass fit · 1 mM</span>
                <span className="mono text-sm text-teal">{formatNumber(headline.biomass_r2 ?? 0, 3)} R²</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-teal" style={{ width: `${Math.min(100, (headline.biomass_r2 ?? 0) * 100)}%` }} />
              </div>
            </div>
            <div className="rounded-lg border border-line bg-paper/60 p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[10px] uppercase tracking-[0.14em] text-muted">30 mM holdout biomass</span>
                <span className="mono text-sm text-amber">{formatNumber(headline.holdout_r2 ?? 0, 3)} R²</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-amber" style={{ width: `${Math.min(100, (headline.holdout_r2 ?? 0) * 100)}%` }} />
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <EvidenceBadge tier="REAL" label="Millard 2021" />
            <EvidenceBadge tier="CALIBRATED" label="8 parameters" />
            <EvidenceBadge tier="ILLUSTRATIVE" label="product module" />
          </div>
          <Link href="/kinetics" className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-teal hover:underline">
            Inspect residuals and parameter uncertainty <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <Section
        title="Five scenarios, one boundary"
        description="The same mechanistic core, five operating choices. The scenario cards make the trade-off between titre, glucose waste and oxygen demand visible."
        actions={
          <Link href="/fedbatch" className="btn h-8 text-[11px]">
            Open studio <ArrowRight className="h-3 w-3" />
          </Link>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {scenarios.map((scenario) => (
            <Link key={scenario.key} href="/fedbatch" className="card group p-4 transition hover:-translate-y-0.5 hover:border-teal/40">
              <div className="flex items-start justify-between gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: SCENARIO_COLORS[scenario.key] ?? "#0f766e" }} />
                <ArrowRight className="h-3.5 w-3.5 text-muted transition group-hover:text-teal" />
              </div>
              <div className="mt-3 text-sm font-semibold text-ink">{scenario.label}</div>
              <div className="mono mt-2 text-lg text-ink">{formatNumber(scenario.final.product, 2)} g/L</div>
              <div className="mt-1 text-[10px] uppercase tracking-[0.12em] text-muted">product titre</div>
              <div className="mt-3 flex flex-wrap gap-1">
                <span className="chip">{formatNumber(scenario.final.biomass, 0)} g/L X</span>
                <span className="chip">{formatNumber(scenario.final.do_min, 0)}% DO</span>
              </div>
              <p className="mt-3 line-clamp-3 text-[11px] leading-relaxed text-muted">{scenario.description}</p>
            </Link>
          ))}
        </div>
      </Section>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <Database className="h-4 w-4 text-teal" />
          <h3 className="mt-3 text-sm font-semibold text-ink">Real experimental anchor</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Three batch acetate conditions from Millard et al. (2021), 38 observations. The raw files are committed with
            source, DOI and licence.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <EvidenceBadge tier="REAL" label="CC BY 4.0" />
            <span className="chip">38 observations</span>
          </div>
        </div>
        <div className="card p-5">
          <GitBranch className="h-4 w-4 text-cyan" />
          <h3 className="mt-3 text-sm font-semibold text-ink">Reproducible by design</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Deterministic RK4, seeded Latin hypercube and Sobol designs, Python tests, R deSolve cross-check and a
            Next.js build in CI.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="chip chip-cyan">Python</span>
            <span className="chip chip-cyan">R cross-check</span>
            <span className="chip chip-cyan">Next.js</span>
          </div>
        </div>
        <div className="card p-5">
          <ShieldCheck className="h-4 w-4 text-amber" />
          <h3 className="mt-3 text-sm font-semibold text-ink">What is not claimed</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Not a GMP process, a scale-up study, a validated soft sensor or a clinical/regulatory submission. The twin
            is a teaching and decision-support prototype.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="chip chip-amber">RESEARCH USE</span>
            <span className="chip chip-amber">NO GMP</span>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <Callout tone="amber" title="The honest boundary">
          The mechanistic block is calibrated against real batch data. The recombinant product parameters, the kLa
          correlation, the fed-batch recipes and the fault library are illustrative scenario tools. They are useful for
          exploring decisions, not for releasing a batch.
        </Callout>
      </div>
    </div>
  );
}
