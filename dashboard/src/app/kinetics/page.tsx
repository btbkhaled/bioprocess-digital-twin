"use client";

import { AlertTriangle, CheckCircle2, FlaskConical } from "lucide-react";

import { LineChart } from "@/components/charts/line-chart";
import { Callout, ChartFrame, EvidenceBadge, MethodNote, PageHeader, Section } from "@/components/ui";
import { kinetics } from "@/lib/data";
import type { FitCondition } from "@/lib/types";
import { formatNumber } from "@/lib/utils";


function FitBlock({ condition, holdout = false }: { condition: FitCondition; holdout?: boolean }) {
  const rows = condition.series.map((point) => ({
    t: point.time,
    X_obs: point.biomass_obs,
    X_pred: point.biomass_pred,
    S_obs: point.glucose_obs,
    S_pred: point.glucose_pred,
    A_obs: point.acetate_obs,
    A_pred: point.acetate_pred,
  }));
  return (
    <ChartFrame
      title={condition.label}
      description={holdout ? "Independent holdout: parameters fitted on 1 mM + 10 mM only." : "Calibration condition."}
      source={`${condition.n} observations · ${formatNumber(condition.duration_h, 1)} h`}
      footer={
        <div className="flex flex-wrap gap-1">
          <span className={holdout ? "chip chip-amber" : "chip chip-teal"}>{holdout ? "HOLDOUT" : "TRAIN"}</span>
          <span className="chip mono">X RMSE {formatNumber(condition.metrics.biomass.rmse, 3)}</span>
          <span className="chip mono">S RMSE {formatNumber(condition.metrics.glucose.rmse, 2)}</span>
          <span className="chip mono">A RMSE {formatNumber(condition.metrics.acetate.rmse, 3)}</span>
        </div>
      }
    >
      <div className="grid gap-3 xl:grid-cols-3">
        <div>
          <div className="mb-1 flex items-center justify-between text-[10px] text-muted">
            <span className="font-semibold uppercase tracking-[0.1em]">Biomass</span>
            <span className="mono">R² {formatNumber(condition.metrics.biomass.r2, 3)}</span>
          </div>
          <LineChart
            data={rows}
            xKey="t"
            height={170}
            showLegend={false}
            series={[
              { key: "X_obs", label: "Observed", color: "#0b1f24", strokeWidth: 2.2 },
              { key: "X_pred", label: "Model", color: "#0f766e", dashed: true },
            ]}
          />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between text-[10px] text-muted">
            <span className="font-semibold uppercase tracking-[0.1em]">Glucose</span>
            <span className="mono">R² {formatNumber(condition.metrics.glucose.r2, 3)}</span>
          </div>
          <LineChart
            data={rows}
            xKey="t"
            height={170}
            showLegend={false}
            series={[
              { key: "S_obs", label: "Observed", color: "#0b1f24", strokeWidth: 2.2 },
              { key: "S_pred", label: "Model", color: "#b45309", dashed: true },
            ]}
          />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between text-[10px] text-muted">
            <span className="font-semibold uppercase tracking-[0.1em]">Acetate</span>
            <span className="mono">R² {formatNumber(condition.metrics.acetate.r2, 3)}</span>
          </div>
          <LineChart
            data={rows}
            xKey="t"
            height={170}
            showLegend={false}
            series={[
              { key: "A_obs", label: "Observed", color: "#0b1f24", strokeWidth: 2.2 },
              { key: "A_pred", label: "Model", color: "#b91c1c", dashed: true },
            ]}
          />
        </div>
      </div>
    </ChartFrame>
  );
}

export default function KineticsPage() {
  const calibration = kinetics.calibration;
  const holdout = calibration.holdout;
  const params = calibration.parameter_table;
  return (
    <div>
      <PageHeader
        eyebrow="Calibration & validation"
        title="The parameters have to earn their place."
        description="Eight kinetic parameters are fitted to real batch time courses. The 30 mM acetate condition is held out to expose model misspecification, not to hide it."
        badges={
          <>
            <EvidenceBadge tier="REAL" label="Millard et al. 2021" />
            <EvidenceBadge tier="CALIBRATED" label="weighted least squares" />
            <span className="chip chip-cyan">38 observations · 3 conditions</span>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          {calibration.calibration.map((condition) => (
            <FitBlock key={condition.label} condition={condition} />
          ))}
          <FitBlock condition={holdout} holdout />
        </div>

        <div className="space-y-4">
          <div className="card p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="eyebrow">Holdout scorecard</div>
                <h2 className="display mt-1 text-[1.4rem] text-ink">30 mM acetate</h2>
              </div>
              <span className="chip chip-amber">STRESS TEST</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              The model was fitted on the 1 mM and 10 mM conditions, then asked to predict 30 mM. Biomass and glucose
              hold up; acetate is low-variance, so the RMSE is more informative than R².
            </p>
            <div className="mt-4 space-y-2">
              {(["biomass", "glucose", "acetate"] as const).map((variable) => {
                const metric = holdout.metrics[variable];
                return (
                  <div key={variable} className="rounded-lg border border-line bg-paper/50 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium capitalize text-ink">{variable}</span>
                      <span className="mono text-[11px] text-muted">
                        RMSE {formatNumber(metric.rmse, variable === "acetate" ? 3 : 3)} · R² {formatNumber(metric.r2, 2)}
                      </span>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
                      <div
                        className={variable === "acetate" ? "h-full bg-amber" : "h-full bg-teal"}
                        style={{ width: `${Math.min(100, Math.max(0, (metric.r2 + 1) * 50))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber/25 bg-ambersoft/60 px-3 py-2.5 text-[11px] text-amber">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>The 30 mM condition is a genuine extrapolation. It is not used to tune the reported parameters.</span>
            </div>
          </div>

          <ChartFrame title="Parameter estimates" description="Approximate 95% intervals from the Gauss-Newton Jacobian; not a Bayesian posterior.">
            <div className="max-h-[430px] overflow-auto scroll-thin">
              <table className="table">
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Estimate</th>
                    <th>95% interval</th>
                  </tr>
                </thead>
                <tbody>
                  {params.map((row) => (
                    <tr key={row.name}>
                      <td className="mono text-[11px] text-ink">{row.name}</td>
                      <td className="mono text-[11px] text-teal">{formatNumber(row.value, 4)}</td>
                      <td className="mono text-[10px] text-muted">
                        {formatNumber(row.ci_low, 3)} – {formatNumber(row.ci_high, 3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ChartFrame>
        </div>
      </div>

      <Section title="Fit design" description="What was fitted, what was fixed, and what the objective rewards." className="mt-8">
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="card p-4">
            <FlaskConical className="h-4 w-4 text-teal" />
            <h3 className="mt-2 text-sm font-semibold text-ink">Training conditions</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">{calibration.design.train_conditions.join(" · ")}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {calibration.design.train_conditions.map((label) => (
                <span key={label} className="chip chip-teal">{label}</span>
              ))}
            </div>
          </div>
          <div className="card p-4">
            <CheckCircle2 className="h-4 w-4 text-cyan" />
            <h3 className="mt-2 text-sm font-semibold text-ink">Objective</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">{calibration.design.objective}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {Object.entries(calibration.design.fixed).map(([key, value]) => (
                <span key={key} className="chip mono">{key}={value}</span>
              ))}
            </div>
          </div>
          <div className="card p-4">
            <AlertTriangle className="h-4 w-4 text-amber" />
            <h3 className="mt-2 text-sm font-semibold text-ink">Known limitation</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Acetate R² is unstable when the observed series barely moves. The dashboard reports acetate RMSE and
              explicitly labels the negative holdout R² rather than hiding it.
            </p>
          </div>
        </div>
      </Section>

      <Section title="Data provenance" description="The raw files are small, public and committed with the repository.">
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Condition</th>
                  <th>File</th>
                  <th>Rows</th>
                  <th>Time window</th>
                  <th>Source</th>
                  <th>Licence</th>
                </tr>
              </thead>
              <tbody>
                {calibration.manifest.map((row) => (
                  <tr key={row.label}>
                    <td className="font-medium text-ink">{row.label}</td>
                    <td className="mono text-[10px] text-muted">{row.file}</td>
                    <td className="mono text-[11px]">{row.rows}</td>
                    <td className="mono text-[11px]">{formatNumber(row.time_min_h, 2)}–{formatNumber(row.time_max_h, 2)} h</td>
                    <td className="text-[11px] text-muted">{row.source}</td>
                    <td className="text-[10px] text-muted">{row.license}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <MethodNote title="Why the 30 mM holdout is useful">
        A model that only interpolates its training conditions can look excellent and still fail under a stronger acetate
        load. Holding out the 30 mM condition is a stress test of extrapolation. The residual pattern is reported in the
        technical report; the dashboard does not tune the model to make the holdout look better.
      </MethodNote>
    </div>
  );
}
