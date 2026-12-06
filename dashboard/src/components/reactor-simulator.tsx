"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Play, AlertTriangle, CheckCircle2 } from "lucide-react";

import { LineChart } from "@/components/charts/line-chart";
import { MiniStat } from "@/components/ui";
import { model } from "@/lib/data";
import { cn, formatNumber } from "@/lib/utils";

const P = model.parameters;
const D = model.defaults;

type Controls = {
  f0: number;
  muSet: number;
  fMax: number;
  rpm: number;
  vvm: number;
  feedGlucose: number;
};

const REFERENCE: Controls = {
  f0: D.f0 ?? 0.0005,
  muSet: D.mu_set ?? 0.15,
  fMax: D.f_max ?? 0.012,
  rpm: D.rpm ?? 700,
  vvm: D.vvm ?? 2.0,
  feedGlucose: 300,
};

const PRESETS: Array<{ label: string; controls: Controls; tone: string }> = [
  { label: "Reference", controls: REFERENCE, tone: "teal" },
  {
    label: "High feed",
    controls: { ...REFERENCE, f0: 0.0011, muSet: 0.24, fMax: 0.03 },
    tone: "amber",
  },
  {
    label: "Low oxygen",
    controls: { ...REFERENCE, rpm: 380, vvm: 0.65 },
    tone: "danger",
  },
  {
    label: "Batch",
    controls: { ...REFERENCE, f0: 0, fMax: 0 },
    tone: "ink",
  },
];

function clip(value: number, low: number, high: number) {
  return Math.min(high, Math.max(low, value));
}

function simulate(controls: Controls, tEnd = 48, dt = 0.01) {
  const n = Math.ceil(tEnd / dt) + 1;
  const t = Array.from({ length: n }, (_, index) => index * dt);
  const y = new Float64Array(n * 5);
  y[0] = D.x0 ?? 0.6;
  y[1] = D.s0 ?? 12;
  y[2] = D.a0 ?? 0;
  y[3] = 0;
  y[4] = D.volume0 ?? 1;
  const kla = clip(
    (P.kla_ref ?? 1200) * Math.pow(controls.rpm / (P.rpm_ref ?? 450), P.kla_rpm_exp ?? 1.5) * Math.pow(controls.vvm / (P.vvm_ref ?? 1), P.kla_vvm_exp ?? 0.5),
    P.kla_min ?? 40,
    P.kla_max ?? 3000,
  );

  const feed = (time: number) => {
    if (time < (D.t_start ?? 6) || controls.fMax <= 0) return 0;
    return Math.min(controls.f0 * Math.exp(controls.muSet * (time - (D.t_start ?? 6))), controls.fMax);
  };

  const rates = (time: number, state: Float64Array, offset: number) => {
    const X = Math.max(0, state[offset] ?? 0);
    const S = Math.max(0, state[offset + 1] ?? 0);
    const A = Math.max(0, state[offset + 2] ?? 0);
    const product = Math.max(0, state[offset + 3] ?? 0);
    const V = Math.max(1e-9, state[offset + 4] ?? 1);
    const mu0 =
      (P.mu_max ?? 0.917) *
      (S / ((P.ks ?? 0.103) + S)) *
      (1 / (1 + Math.pow(A / (P.ki_a ?? 8.64), P.acetate_exponent ?? 0.256)));
    const qs0 = mu0 / (P.y_xs ?? 0.45) + (P.ms ?? 0.02);
    const qo20 = (qs0 / (P.y_os ?? 1.05) + (P.mo2 ?? 0.02)) / 32 * 1000;
    const doGuess = clip(100 * (1 - (qo20 * X) / Math.max(kla * (P.c_star ?? 0.21), 1e-9)), 0, 100);
    const mu = mu0 * (doGuess / ((P.do_k ?? 10) + doGuess));
    const qs = mu / (P.y_xs ?? 0.45) + (P.ms ?? 0.02);
    const qaProd = (P.y_as ?? 0.644) * Math.max(0, qs - (P.qs_crit ?? 1.179));
    const qaCons = (P.qa_max ?? 0.751) * (A / ((P.ka ?? 0.5) + A)) * ((P.ks ?? 0.103) / ((P.ks ?? 0.103) + S));
    const qp = (P.alpha ?? 0.015) * mu + (P.beta ?? 0.0025);
    const F = feed(time);
    const D = F / V;
    return {
      dX: (mu - (P.kd ?? 0.01) - D) * X,
      dS: -qs * X + D * (controls.feedGlucose - S),
      dA: (qaProd - qaCons) * X - D * A,
      dP: qp * X - (P.kdeg ?? 0.003) * product - D * product,
      dV: F,
      F,
      DO: doGuess,
      OUR: qo20 * X,
    };
  };

  for (let index = 0; index < n - 1; index += 1) {
    const offset = index * 5;
    const time = index * dt;
    const k1 = rates(time, y, offset);
    const state2 = new Float64Array(5);
    for (let j = 0; j < 5; j += 1) state2[j] = (y[offset + j] ?? 0) + (dt / 2) * (j === 0 ? k1.dX : j === 1 ? k1.dS : j === 2 ? k1.dA : j === 3 ? k1.dP : k1.dV);
    const k2 = rates(time + dt / 2, state2, 0);
    const state3 = new Float64Array(5);
    for (let j = 0; j < 5; j += 1) state3[j] = (y[offset + j] ?? 0) + (dt / 2) * (j === 0 ? k2.dX : j === 1 ? k2.dS : j === 2 ? k2.dA : j === 3 ? k2.dP : k2.dV);
    const k3 = rates(time + dt / 2, state3, 0);
    const state4 = new Float64Array(5);
    for (let j = 0; j < 5; j += 1) state4[j] = (y[offset + j] ?? 0) + dt * (j === 0 ? k3.dX : j === 1 ? k3.dS : j === 2 ? k3.dA : j === 3 ? k3.dP : k3.dV);
    const k4 = rates(time + dt, state4, 0);
    for (let j = 0; j < 5; j += 1) {
      const derivative = (j === 0 ? k1.dX : j === 1 ? k1.dS : j === 2 ? k1.dA : j === 3 ? k1.dP : k1.dV);
      const d2 = (j === 0 ? k2.dX : j === 1 ? k2.dS : j === 2 ? k2.dA : j === 3 ? k2.dP : k2.dV);
      const d3 = (j === 0 ? k3.dX : j === 1 ? k3.dS : j === 2 ? k3.dA : j === 3 ? k3.dP : k3.dV);
      const d4 = (j === 0 ? k4.dX : j === 1 ? k4.dS : j === 2 ? k4.dA : j === 3 ? k4.dP : k4.dV);
      y[(index + 1) * 5 + j] = Math.max(0, (y[offset + j] ?? 0) + (dt / 6) * (derivative + 2 * d2 + 2 * d3 + d4));
    }
  }

  const rows = [];
  let doMin = 100;
  let aMax = 0;
  for (let index = 0; index < n; index += 1) {
    const offset = index * 5;
    const state = new Float64Array(5);
    for (let j = 0; j < 5; j += 1) state[j] = y[offset + j] ?? 0;
    const r = rates(index * dt, state, 0);
    doMin = Math.min(doMin, r.DO);
    aMax = Math.max(aMax, state[2] ?? 0);
    if (index % 50 === 0) {
      rows.push({
        t: Number((index * dt).toFixed(2)),
        X: Number((state[0] ?? 0).toFixed(3)),
        S: Number((state[1] ?? 0).toFixed(3)),
        A: Number((state[2] ?? 0).toFixed(3)),
        P: Number((state[3] ?? 0).toFixed(3)),
        V: Number((state[4] ?? 0).toFixed(3)),
        DO: Number(r.DO.toFixed(1)),
        F: Number((r.F * 1000).toFixed(3)),
        OUR: Number(r.OUR.toFixed(1)),
      });
    }
  }
  const last = rows[rows.length - 1];
  return {
    rows,
    summary: {
      titer: last?.P ?? 0,
      biomass: last?.X ?? 0,
      acetate: aMax,
      doMin,
      volume: last?.V ?? 1,
      glucose: last?.S ?? 0,
    },
    kla,
  };
}

function Slider({
  label,
  unit,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format: (value: number) => string;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-[11px]">
        <span className="font-medium text-ink">{label}</span>
        <span className="mono text-[10px] text-muted">
          {format(value)} {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 w-full"
      />
    </label>
  );
}

export function ReactorSimulator() {
  const [controls, setControls] = useState<Controls>(REFERENCE);
  const [activePreset, setActivePreset] = useState("Reference");
  const result = useMemo(() => simulate(controls), [controls]);
  const healthy = result.summary.doMin >= 20 && result.summary.glucose <= 5;

  const update = (key: keyof Controls, value: number) => {
    setActivePreset("Custom");
    setControls((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
      <div className="card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="eyebrow">Operating panel</div>
            <h2 className="mt-1 text-sm font-semibold text-ink">Set the feed and oxygen envelope</h2>
          </div>
          <button
            type="button"
            className="btn h-8 px-2.5 text-[10px]"
            onClick={() => {
              setControls(REFERENCE);
              setActivePreset("Reference");
            }}
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setControls(preset.controls);
                setActivePreset(preset.label);
              }}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[10px] transition",
                activePreset === preset.label
                  ? "border-teal bg-tealsoft text-teal"
                  : "border-line bg-white text-muted hover:border-teal/40",
              )}
            >
              {preset.label}
            </button>
          ))}
          {activePreset === "Custom" ? <span className="chip chip-cyan">CUSTOM</span> : null}
        </div>

        <div className="mt-5 space-y-4">
          <Slider label="Initial feed" unit="mL/h" value={controls.f0 * 1000} min={0} max={1.5} step={0.01} onChange={(value) => update("f0", value / 1000)} format={(value) => value.toFixed(2)} />
          <Slider label="Feed ramp" unit="1/h" value={controls.muSet} min={0} max={0.35} step={0.005} onChange={(value) => update("muSet", value)} format={(value) => value.toFixed(3)} />
          <Slider label="Pump ceiling" unit="mL/h" value={controls.fMax * 1000} min={0} max={30} step={0.5} onChange={(value) => update("fMax", value / 1000)} format={(value) => value.toFixed(1)} />
          <Slider label="Agitation" unit="rpm" value={controls.rpm} min={300} max={850} step={10} onChange={(value) => update("rpm", value)} format={(value) => value.toFixed(0)} />
          <Slider label="Aeration" unit="vvm" value={controls.vvm} min={0.4} max={2.2} step={0.05} onChange={(value) => update("vvm", value)} format={(value) => value.toFixed(2)} />
          <Slider label="Feed glucose" unit="g/L" value={controls.feedGlucose} min={150} max={600} step={10} onChange={(value) => update("feedGlucose", value)} format={(value) => value.toFixed(0)} />
        </div>

        <div className={cn("mt-5 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-[11px] leading-relaxed", healthy ? "border-success/20 bg-successsoft/60 text-success" : "border-amber/25 bg-ambersoft/60 text-amber")}>
          {healthy ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
          <span>
            {healthy
              ? "The simulated run stays above 20% DO and below 5 g/L residual glucose at 48 h."
              : "This run crosses an operating guardrail: check minimum DO, residual glucose or acetate before comparing titres."}
          </span>
        </div>
      </div>

      <div className="min-w-0 space-y-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MiniStat label="Product titer" value={`${formatNumber(result.summary.titer, 2)} g/L`} tone="violet" />
          <MiniStat label="Biomass" value={`${formatNumber(result.summary.biomass, 1)} g/L`} tone="teal" />
          <MiniStat label="Peak acetate" value={`${formatNumber(result.summary.acetate, 2)} g/L`} tone="amber" />
          <MiniStat label="Min DO" value={`${formatNumber(result.summary.doMin, 0)} %`} tone={result.summary.doMin < 20 ? "danger" : "cyan"} />
        </div>

        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <h3 className="text-[12px] font-semibold text-ink">Biomass and product</h3>
              <p className="text-[10px] text-muted">48 h, RK4 at 0.01 h · kLa {formatNumber(result.kla, 0)} h⁻¹</p>
            </div>
            <Play className="h-3.5 w-3.5 text-teal" />
          </div>
          <div className="p-2">
            <LineChart
              data={result.rows}
              xKey="t"
              height={230}
              xFormatter={(value) => `${value} h`}
              series={[
                { key: "X", label: "Biomass (g/L)", color: "#0f766e" },
                { key: "P", label: "Product (g/L, illustrative)", color: "#6d28d9" },
              ]}
            />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="card overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <h3 className="text-[12px] font-semibold text-ink">Glucose and acetate</h3>
            </div>
            <div className="p-2">
              <LineChart
                data={result.rows}
                xKey="t"
                height={190}
                showLegend={false}
                series={[
                  { key: "S", label: "Glucose (g/L)", color: "#b45309" },
                  { key: "A", label: "Acetate (g/L)", color: "#b91c1c" },
                ]}
              />
            </div>
          </div>
          <div className="card overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <h3 className="text-[12px] font-semibold text-ink">Dissolved oxygen</h3>
            </div>
            <div className="p-2">
              <LineChart
                data={result.rows}
                xKey="t"
                height={190}
                showLegend={false}
                series={[{ key: "DO", label: "DO (%)", color: "#0891b2" }]}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
