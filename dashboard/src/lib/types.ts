export interface Kpi {
  label: string;
  value: number;
  unit: string;
  note: string;
}

export interface ScenarioFinal {
  biomass: number;
  product: number;
  acetate_max: number;
  glucose_end: number;
  volume_end: number;
  do_min: number;
  productivity: number;
}

export interface ScenarioSeriesPoint {
  t: number;
  X: number;
  S: number;
  A: number;
  P: number;
  V: number;
  DO: number;
  F: number;
  OUR: number;
}

export interface Scenario {
  key: string;
  label: string;
  description: string;
  operating: {
    profile: number;
    f0: number;
    mu_set: number;
    t_start: number;
    f_max: number;
    rpm: number;
    vvm: number;
  };
  final: ScenarioFinal;
  series: ScenarioSeriesPoint[];
}

export interface Overview {
  snapshot: string;
  title: string;
  kpis: Kpi[];
  headline: string;
  status: Record<string, string>;
  parameters: Record<string, number>;
  scenario_summary: Array<{ key: string; label: string; final: ScenarioFinal; description: string }>;
  calibration_headline: Record<string, number>;
  manifest: ManifestRow[];
}

export interface ManifestRow {
  label: string;
  file: string;
  rows: number;
  time_min_h: number;
  time_max_h: number;
  source: string;
  doi: string;
  license: string;
}

export interface MetricSet {
  rmse: number;
  mae: number;
  r2: number;
  bias: number;
  n: number;
}

export interface FitSeriesPoint {
  time: number;
  biomass_obs: number;
  biomass_pred: number;
  glucose_obs: number;
  glucose_pred: number;
  acetate_obs: number;
  acetate_pred: number;
}

export interface FitCondition {
  label: string;
  n: number;
  duration_h: number;
  metrics: Record<"biomass" | "glucose" | "acetate", MetricSet>;
  series: FitSeriesPoint[];
}

export interface ParameterRow {
  name: string;
  value: number;
  std_error: number;
  ci_low: number;
  ci_high: number;
}

export interface Kinetics {
  calibration: {
    parameters: Record<string, number>;
    parameter_table: ParameterRow[];
    train_parameters: Record<string, number>;
    train_parameter_table: ParameterRow[];
    calibration: FitCondition[];
    holdout: FitCondition;
    design: {
      fixed: Record<string, number>;
      bounds: Record<string, [number, number]>;
      objective: string;
      train_conditions: string[];
      holdout_condition: string;
      n_starts: Record<string, number | string>;
    };
    manifest: ManifestRow[];
  };
  equations: Array<{ label: string; expression: string; note: string }>;
  manifest: ManifestRow[];
}

export interface OxygenGridPoint {
  rpm: number;
  vvm: number;
  kla: number;
}

export interface DoEnvelope {
  kla: number;
  points: Array<{ our: number; do: number }>;
}

export interface Fedbatch {
  scenarios: {
    t_end: number;
    dt: number;
    scenarios: Scenario[];
    reference: Scenario;
  };
  oxygen: {
    rpm_values: number[];
    vvm_values: number[];
    grid: OxygenGridPoint[];
    do_envelopes: DoEnvelope[];
    reference_our: Array<{ t: number; our: number; do: number }>;
    correlation: Record<string, string | number>;
  };
}

export interface DesignRecord {
  f0: number;
  mu_set: number;
  t_start: number;
  rpm: number;
  vvm: number;
  feed_glucose: number;
  titer: number;
  productivity: number;
  biomass: number;
  acetate_max: number;
  do_min: number;
  volume: number;
  glucose_end: number;
  feasible: boolean;
  score: number;
}

export interface Optimization {
  n_designs: number;
  method: string;
  variables: Array<{ key: string; label: string; unit: string; low: number; high: number }>;
  constraints: Record<string, number>;
  designs: DesignRecord[];
  top: DesignRecord[];
  pareto: DesignRecord[];
  best: DesignRecord;
  trajectory: Array<{ t: number; X: number; S: number; A: number; P: number; DO: number; F: number; V: number }>;
  summary: { feasible: number; total: number; best_titer: number; best_score: number; median_titer: number };
}

export interface AnomalyScore {
  id: string;
  label: string;
  fault: string;
  ae_score: number;
  pca_score: number;
}

export interface Anomaly {
  n_normal: number;
  n_faulty: number;
  n_time: number;
  variables: string[];
  faults: Record<string, string>;
  metrics: Record<string, number>;
  roc: Array<{ fpr: number; tpr: number }>;
  scores: AnomalyScore[];
  fault_summary: Array<{ fault: string; n: number; mean_score: number }>;
  error_matrix: {
    normal: number[][];
    faulty: number[][];
    batches: string[];
    labels: string[];
  };
  examples: Array<{ id: string; label: string; series: Record<string, number[]> }>;
  training: {
    epochs: number;
    best_epoch: number;
    history: { train: number[]; validation: number[] };
  };
  model: Record<string, string | number>;
}

export interface SobolRow {
  key: string;
  label: string;
  s1: number;
  st: number;
  interaction: number;
}

export interface Sensitivity {
  n_base: number;
  n_simulations: number;
  method: string;
  factors: Array<{ key: string; label: string; unit: string; low: number; high: number }>;
  outputs: Record<string, SobolRow[]>;
  design: Array<{ titer: number; acetate_max: number }>;
}

export interface Methods {
  evidence_tiers: Array<{ tier: string; title: string; detail: string }>;
  assumptions: string[];
  limitations: string[];
  provenance: Array<{ name: string; what: string; url: string; license: string }>;
  reproducibility: string[];
  software: Record<string, string | string[]>;
  data_budget: string;
  snapshot: string;
  model_parameters: Record<string, number>;
  calibration_design: Record<string, unknown>;
  equations: Array<{ label: string; expression: string; note: string }>;
}

export interface ModelDefaults {
  parameters: Record<string, number>;
  defaults: Record<string, number>;
}
