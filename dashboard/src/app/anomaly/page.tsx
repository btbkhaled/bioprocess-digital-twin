"use client";

import { Activity, AlertTriangle, Bot, ScanSearch } from "lucide-react";

import { BarChart } from "@/components/charts/bar-chart";
import { Heatmap } from "@/components/charts/heatmap";
import { LineChart } from "@/components/charts/line-chart";
import { RocChart } from "@/components/charts/roc-chart";
import { ScatterChart } from "@/components/charts/scatter-chart";
import { Callout, ChartFrame, EvidenceBadge, MethodNote, MetricCard, PageHeader, Section } from "@/components/ui";
import { anomaly } from "@/lib/data";
import { formatNumber } from "@/lib/utils";


export default function AnomalyPage() {
  const metrics = anomaly.metrics;
  const scoreData = anomaly.scores.map((row) => ({
    ae_score: row.ae_score,
    pca_score: row.pca_score,
    id: row.id,
    fault: row.fault,
  }));
  const scoreColors = anomaly.scores.map((row) => (row.label === "faulty" ? "#b91c1c" : "#0f766e"));
  const faultBars = anomaly.fault_summary.map((row) => ({ fault: row.fault, score: row.mean_score }));
  const trainingRows = anomaly.training.history.train.map((value, index) => ({
    epoch: index + 1,
    train: value,
    validation: anomaly.training.history.validation[index] ?? 0,
  }));

  const errorValues: Record<string, Record<string, number>> = {};
  const errorRows: string[] = [];
  const errorBatches = anomaly.error_matrix.batches;
  const normalErrors = anomaly.error_matrix.normal;
  const faultyErrors = anomaly.error_matrix.faulty;
  [...normalErrors, ...faultyErrors].forEach((row, index) => {
    const id = errorBatches[index] ?? `B${index + 1}`;
    errorRows.push(id);
    errorValues[id] = {};
    anomaly.variables.forEach((variable, variableIndex) => {
      errorValues[id]![variable] = row[variableIndex] ?? 0;
    });
  });

  return (
    <div>
      <PageHeader
        eyebrow="Synthetic fault benchmark"
        title="Can the twin tell a normal batch from a bad one?"
        description="A PyTorch autoencoder is trained on normal simulated batches and tested against five injected fault families. A PCA reconstruction baseline keeps the comparison honest."
        badges={
          <>
            <EvidenceBadge tier="SYNTHETIC" label="fault library" />
            <span className="chip chip-cyan">80 train · 16 validation · 50 test</span>
            <span className="chip">6 channels · 96 time points</span>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Autoencoder AUROC" value={formatNumber(metrics.auroc ?? 0, 3)} note="normal vs faulty batches" tone="teal" />
        <MetricCard label="PCA AUROC" value={formatNumber(metrics.pca_auroc ?? 0, 3)} note="linear baseline remains competitive" tone="amber" />
        <MetricCard label="Sensitivity" value={`${formatNumber((metrics.sensitivity ?? 0) * 100, 0)}%`} note={`at Youden threshold ${formatNumber(metrics.threshold ?? 0, 3)}`} tone="violet" />
        <MetricCard label="Specificity" value={`${formatNumber((metrics.specificity ?? 0) * 100, 0)}%`} note="normal batches correctly cleared" tone="cyan" />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <ChartFrame title="ROC curve" description="Autoencoder reconstruction error as the anomaly score." source={`AUROC ${formatNumber(metrics.auroc ?? 0, 3)} · AUPRC ${formatNumber(metrics.auprc ?? 0, 3)}`}>
          <RocChart data={anomaly.roc} auc={metrics.auroc ?? 0} height={280} />
        </ChartFrame>
        <ChartFrame
          title="Autoencoder vs PCA"
          description="Each point is one test batch. The two scores are correlated; the linear baseline is not a straw man."
          source="standardised 6 × 96 batches · reconstruction MSE"
        >
          <ScatterChart
            data={scoreData}
            xKey="ae_score"
            yKey="pca_score"
            xLabel="autoencoder score"
            yLabel="PCA score"
            height={300}
            colors={scoreColors}
            xFormatter={(value) => formatNumber(value, 3)}
            yFormatter={(value) => formatNumber(value, 3)}
          />
          <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-muted">
            <span className="chip chip-teal">normal</span>
            <span className="chip chip-danger">faulty</span>
            <span className="chip">red point = injected fault</span>
          </div>
        </ChartFrame>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <ChartFrame title="Mean score by fault family" description="Aeration loss is the easiest signal; contamination-like growth is the hardest." source="30 faulty test batches · 6 per family">
          <BarChart
            data={faultBars}
            xKey="fault"
            layout="vertical"
            height={300}
            series={[{ key: "score", label: "mean score", color: "#b91c1c" }]}
            yFormatter={(value) => formatNumber(value, 2)}
          />
        </ChartFrame>
        <ChartFrame title="Training curve" description="Early stopping on the 16 normal validation batches." source={`best epoch ${anomaly.training.best_epoch} · ${anomaly.training.epochs} epochs`}>
          <LineChart
            data={trainingRows}
            xKey="epoch"
            height={300}
            xFormatter={(value) => `${value}`}
            series={[
              { key: "train", label: "train MSE", color: "#0f766e" },
              { key: "validation", label: "validation MSE", color: "#b45309" },
            ]}
          />
        </ChartFrame>
      </div>

      <Section title="Where the reconstruction error lives" description="Mean squared error per variable for each test batch. The heatmap makes the fault signature legible." className="mt-8">
        <ChartFrame
          title="Error by batch and channel"
          description="Aeration loss concentrates in DO; feed drift in glucose and acetate; sensor bias is a narrow DO signature."
          source="normalised reconstruction error · 50 test batches"
          footer={<span className="chip chip-violet">SYNTHETIC</span>}
        >
          <Heatmap rows={errorRows} columns={anomaly.variables} values={errorValues} format="decimal" color="#b91c1c" height={360} />
        </ChartFrame>
      </Section>

      <Section title="Example traces" description="Four normal and four faulty batches, shown as biomass and dissolved oxygen.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {anomaly.examples.slice(0, 8).map((example) => {
            const rows = (example.series.X ?? []).map((value, index) => ({
              t: index * 1,
              X: value,
              DO: example.series.DO?.[index] ?? 0,
            }));
            return (
              <div key={example.id} className="card p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="mono text-[10px] text-muted">{example.id}</span>
                  <span className={example.label === "faulty" ? "chip chip-danger" : "chip chip-teal"}>{example.label}</span>
                </div>
                <LineChart
                  data={rows}
                  xKey="t"
                  height={130}
                  showLegend={false}
                  series={[
                    { key: "X", label: "X", color: "#0f766e" },
                    { key: "DO", label: "DO", color: "#0891b2", dashed: true },
                  ]}
                />
              </div>
            );
          })}
        </div>
      </Section>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Callout tone="teal" title="Why the linear baseline matters">
          PCA is competitive on this benchmark. That is a useful result: a more complex model is not automatically better.
          The dashboard reports both rather than hiding the baseline.
        </Callout>
        <Callout tone="amber" title="Synthetic does not mean solved">
          The faults are injected by the same model family used to generate training data. Real plant faults are richer,
          unlabelled and often evolve slowly. This is a method demonstration, not a validated monitoring system.
        </Callout>
        <div className="card p-4">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-violet" />
            <h3 className="text-sm font-semibold text-ink">Model card</h3>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">{String(anomaly.model.architecture)}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            <span className="chip mono">{String(anomaly.model.parameters)} params</span>
            <span className="chip">{String(anomaly.model.training_batches)} train</span>
            <span className="chip">{String(anomaly.model.test_faulty)} faulty tests</span>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <MethodNote title="How the fault benchmark is built">
          A 6-variable batch (X, S, A, P, DO, F) is resampled to 96 points. Normal batches vary μmax, Yxs, kLa, feed and
          initial glucose. Faults are injected after 12–30 h: feed pump drift, aeration loss, temperature/physiology shift,
          contamination-like growth and DO sensor bias. The autoencoder never sees a faulty batch during training.
        </MethodNote>
      </div>
    </div>
  );
}
