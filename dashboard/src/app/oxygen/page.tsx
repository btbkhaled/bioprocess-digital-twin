"use client";

import { Wind, Gauge, AlertTriangle } from "lucide-react";

import { Heatmap } from "@/components/charts/heatmap";
import { LineChart } from "@/components/charts/line-chart";
import { Callout, ChartFrame, EvidenceBadge, MethodNote, PageHeader, Section } from "@/components/ui";
import { fedbatch } from "@/lib/data";
import { formatNumber } from "@/lib/utils";


export default function OxygenPage() {
  const { oxygen, scenarios } = fedbatch;
  const reference = scenarios.reference;
  const referenceKla = Math.min(3000, 1200 * Math.pow(700 / 450, 1.5) * Math.pow(2, 0.5));
  const gridValues: Record<string, Record<string, number>> = {};
  for (const row of oxygen.grid) {
    gridValues[String(row.rpm)] ??= {};
    gridValues[String(row.rpm)]![String(row.vvm)] = row.kla;
  }
  const envelopeRows = oxygen.do_envelopes[0]?.points.map((point, index) => {
    const row: Record<string, string | number> = { our: point.our };
    for (const envelope of oxygen.do_envelopes) {
      row[`kla_${envelope.kla}`] = envelope.points[index]?.do ?? 0;
    }
    return row;
  }) ?? [];
  const envelopeSeries = oxygen.do_envelopes.map((envelope, index) => ({
    key: `kla_${envelope.kla}`,
    label: `${formatNumber(envelope.kla, 0)} h⁻¹`,
    color: ["#b91c1c", "#b45309", "#0f766e", "#0891b2", "#6d28d9"][index] ?? "#0f766e",
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Oxygen transfer"
        title="The oxygen balance is where ambitious feed rates meet reality."
        description="kLa is modelled as a bench-scale power law of agitation and aeration. The dissolved-oxygen envelope shows how much oxygen demand the transfer system can support before the culture becomes oxygen-limited."
        badges={
          <>
            <EvidenceBadge tier="ILLUSTRATIVE" label="kLa correlation" />
            <span className="chip chip-cyan">quasi-steady DO</span>
            <span className="chip">2 L bench scale</span>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <ChartFrame
          title="kLa operating map"
          description="Power-law correlation, clipped to 40–3000 h⁻¹. Values are illustrative for a 2 L stirred tank."
          source={String(oxygen.correlation.form)}
          footer={<span className="chip chip-amber">NOT A SCALE-UP CLAIM</span>}
        >
          <Heatmap
            rows={oxygen.rpm_values.map(String)}
            columns={oxygen.vvm_values.map(String)}
            values={gridValues}
            format="integer"
            color="#0891b2"
            height={340}
          />
          <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-muted">
            <span className="chip">rows: rpm</span>
            <span className="chip">columns: vvm</span>
            <span className="chip mono">kLa (h⁻¹)</span>
          </div>
        </ChartFrame>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="card p-4">
              <Gauge className="h-4 w-4 text-cyan" />
              <div className="mt-2 text-[10px] uppercase tracking-[0.14em] text-muted">Reference kLa</div>
              <div className="mono mt-1 text-2xl text-cyan">{formatNumber(referenceKla, 0)} <span className="text-xs text-muted">h⁻¹</span></div>
              <p className="mt-1 text-[10px] text-muted">700 rpm · 2 vvm · clipped ceiling</p>
            </div>
            <div className="card p-4">
              <Wind className="h-4 w-4 text-teal" />
              <div className="mt-2 text-[10px] uppercase tracking-[0.14em] text-muted">Minimum DO</div>
              <div className="mono mt-1 text-2xl text-teal">{formatNumber(reference.final.do_min, 0)} <span className="text-xs text-muted">%</span></div>
              <p className="mt-1 text-[10px] text-muted">reference exponential feed</p>
            </div>
          </div>

          <ChartFrame title="DO envelope vs oxygen uptake" description="Quasi-steady balance: DO = 100 · (1 − OUR/(kLa·C*)).">
            <LineChart
              data={envelopeRows}
              xKey="our"
              height={260}
              xFormatter={(value) => `${value}`}
              yFormatter={(value) => `${value}%`}
              series={envelopeSeries}
            />
            <div className="mt-1 text-[10px] text-muted">x: OUR (mmol O₂/L/h) · y: dissolved oxygen (% saturation)</div>
          </ChartFrame>
        </div>
      </div>

      <Section title="Reference oxygen trajectory" description="The same 48 h run, viewed as oxygen demand and oxygen supply." className="mt-8">
        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <ChartFrame title="OUR and DO over time" description="OUR rises with biomass and specific uptake; DO is the residual after transfer.">
            <LineChart
              data={reference.series}
              xKey="t"
              height={280}
              xFormatter={(value) => `${value} h`}
              series={[
                { key: "OUR", label: "OUR (mmol/L/h)", color: "#b45309" },
                { key: "DO", label: "DO (%)", color: "#0891b2" },
              ]}
            />
          </ChartFrame>
          <div className="space-y-4">
            <Callout tone="amber" title="What the map does not say">
              A high kLa does not guarantee a successful run. Feed rate, glucose accumulation, acetate and product
              inhibition can all move the operating point. The map is a boundary-finding tool, not a control recipe.
            </Callout>
            <div className="card p-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber" />
                <h3 className="text-sm font-semibold text-ink">Guardrail</h3>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                The reference run stays above {formatNumber(reference.final.do_min, 0)}% DO in the simulation. That is a
                model output, not a measured dissolved-oxygen profile. Real kLa and oxygen uptake vary with broth
                rheology, coalescence, salts and probe placement.
              </p>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Correlation parameters" description="The correlation is deliberately simple and fully exposed.">
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Term</th>
                  <th>Value</th>
                  <th>Meaning</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(oxygen.correlation).map(([key, value]) => (
                  <tr key={key}>
                    <td className="mono text-[11px] text-ink">{key}</td>
                    <td className="mono text-[11px] text-teal">{String(value)}</td>
                    <td className="text-[11px] text-muted">
                      {key === "form"
                        ? "power-law structure"
                        : key === "status"
                          ? "evidence boundary"
                          : "bench-scale reference or exponent"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <MethodNote title="Why quasi-steady oxygen?">
        The liquid-phase oxygen response time (1/kLa) is much shorter than the 0.1 h reporting interval at the kLa values
        used here. The model therefore solves the algebraic balance at each step. This is a modelling choice, not a claim
        that oxygen dynamics are instantaneous in a real bioreactor.
      </MethodNote>
    </div>
  );
}
