# BioNsight — technical report

**Snapshot:** 2026-12-06  
**Scope:** Research and teaching. No GMP, scale-up, clinical or regulatory claim.

## 1. Objective

Build an auditable digital twin of an aerobic *E. coli* fed-batch bioreactor that:

1. reproduces published batch growth, glucose and acetate data;
2. exposes oxygen-transfer and feed-rate trade-offs;
3. supports constrained process design exploration;
4. quantifies parameter sensitivity;
5. demonstrates synthetic fault detection;
6. labels every illustrative layer.

## 2. Data

The real anchor is Millard et al. (2021), *Control and regulation of acetate overflow in Escherichia coli*, eLife
10:e63661, DOI [10.7554/eLife.63661](https://doi.org/10.7554/eLife.63661). The repository includes three batch time
courses:

| Condition | Observations | Time window |
|---|---:|---:|
| 1 mM acetate | 12 | 0–4.25 h |
| 10 mM acetate | 11 | 0.08–4.83 h |
| 30 mM acetate | 15 | 0–5.72 h |

Biomass is in g DW/L; glucose and acetate are converted from mM to g/L using 180.156 and 60.052 g/mol. The raw files
are committed under `data/external/` with source, DOI and licence (article CC BY 4.0; code repository GPLv3).

## 3. Model

State variables: biomass `X`, glucose `S`, acetate `A`, product `P`, volume `V`; dissolved oxygen is algebraic.

```
μ = μmax · S/(Ks + S) · 1/(1 + (A/Ki)^n) · DO/(Kdo + DO)
qS = μ/Yxs + mS
qA+ = YAS · max(0, qS − qS,crit)
qA− = qA,max · A/(KA + A) · Ks/(Ks + S)
dX/dt = (μ − kd − F/V) · X
dS/dt = −qS·X + (F/V)(Sf − S)
dA/dt = (qA+ − qA−)·X − (F/V)·A
dP/dt = (αμ + β)·X − kdeg·P − (F/V)·P
dV/dt = F
DO = 100 · (1 − OUR/(kLa·C*))
OUR = (qS/Yos + mO2)·X
kLa = kLa,ref · (N/Nref)^1.5 · (Q/Qref)^0.5
```

The product module is illustrative. The kLa correlation is a bench-scale power law, clipped to 40–3000 h⁻¹.

## 4. Calibration and validation

Eight parameters were fitted by weighted least squares: μmax, Ks, Yxs, Ki, n, YAS, qS,crit and qA,max. Fixed:
mS = 0.02, kd = 0.01, KA = 0.5. Objective weights: relative biomass and glucose, absolute acetate with a 0.08 g/L
scale.

The 1 mM and 10 mM conditions are used for the training split; 30 mM is held out as a stress test. A separate
all-condition fit is reported for the final dashboard model.

| Condition | Biomass RMSE | Biomass R² | Glucose RMSE | Glucose R² | Acetate RMSE | Acetate R² |
|---|---:|---:|---:|---:|---:|---:|
| 1 mM | 0.016 | 0.996 | 0.038 | 0.996 | 0.007 | 0.984 |
| 10 mM | 0.020 | 0.997 | 0.096 | 0.984 | 0.019 | 0.094 |
| 30 mM | 0.049 | 0.984 | 0.054 | 0.994 | 0.024 | 0.812 |
| **30 mM holdout** | **0.066** | **0.957** | **0.058** | **0.992** | **0.064** | **−0.396** |

Acetate R² is unstable because the observed series has low variance; RMSE is the more informative metric. The
negative holdout R² is reported, not hidden.

### Parameters (all-condition fit)

| Parameter | Estimate |
|---|---:|
| μmax | 0.9171 h⁻¹ |
| Ks | 0.1029 g/L |
| Yxs | 0.4498 g/g |
| Ki acetate | 8.637 g/L |
| Acetate exponent n | 0.2556 |
| Y acetate | 0.6437 g/g |
| qS,crit | 1.1787 g/g/h |
| qA,max | 0.7507 g/g/h |

Approximate 95% intervals from the Gauss-Newton Jacobian are exported; some intervals are wide, which is expected for
a small batch calibration.

## 5. Scenarios

48 h, 700 rpm, 2 vvm, 0.01 h RK4 step, initial 12 g/L glucose, 1 L working volume.

| Scenario | Final biomass | Product | Peak acetate | Residual glucose | Volume | Min DO |
|---|---:|---:|---:|---:|---:|---:|
| Batch | 3.74 | 0.573 | 0.448 | 0.00 | 1.00 | 69.7% |
| Constant feed | 27.47 | 2.158 | 0.448 | 0.00 | 1.34 | 69.7% |
| Exponential feed | 29.65 | 1.789 | 0.448 | 0.00 | 1.33 | 69.7% |
| Pulse feed | 20.97 | 1.796 | 0.448 | 0.004 | 1.21 | 69.6% |
| Overfeed stress | 23.48 | 1.947 | 0.448 | 64.72 | 1.84 | 0.0% |

The product module is illustrative; the relative scenario ranking is a model output, not a measured process comparison.

## 6. Design search

600 Latin hypercube designs over initial feed, ramp, start time, agitation, aeration and feed glucose. Constraints:

- peak acetate ≤ 2.0 g/L
- minimum DO ≥ 20%
- final volume ≤ 2.0 L
- residual glucose ≤ 5.0 g/L

76 designs pass all four constraints. The balanced recipe reaches 2.89 g/L titre, 39.5 g DW/L biomass, 71% minimum DO,
1.46 L final volume and zero residual glucose. The search is not a proof of global optimality.

## 7. Global sensitivity

Saltelli/Jansen Sobol indices, 512 base samples (4,096 simulations), six parameters. The largest total-order effects on
titre are Yxs (ST ≈ 0.49) and Ks (ST ≈ 0.29). Peak acetate is dominated by Yxs (ST ≈ 1.06) with secondary contributions
from Y acetate and Ki acetate. Negative Monte Carlo first-order estimates are clipped to zero for display; the method
and raw estimator are documented.

## 8. Synthetic fault benchmark

A 6 × 96 batch (X, S, A, P, DO, F) is generated from the same model family with parameter variability. Normal batches:
80 train, 16 validation, 20 test. Faulty: 30 test batches across five fault families injected at 12–30 h:

1. feed pump drift
2. aeration loss
3. temperature / physiology shift
4. contamination-like growth
5. DO sensor bias

A PyTorch MLP autoencoder (576 → 128 → 32 → 128 → 576) is compared with a 12-component PCA reconstruction baseline.

| Metric | Autoencoder | PCA |
|---|---:|---:|
| AUROC | 0.947 | 0.952 |
| AUPRC | 0.973 | — |
| Sensitivity | 90.0% | — |
| Specificity | 95.0% | — |

PCA is competitive. That is reported as a finding, not hidden. The faults are synthetic and generated by the same
model family used for training; this is not an industrial monitoring validation.

## 9. Limitations

1. The 30 mM holdout exposes model misspecification under strong acetate loading.
2. No experimental product titre, Raman/off-gas or industrial batch data were used.
3. The kLa correlation is illustrative for a 2 L bench reactor.
4. The product parameters are illustrative.
5. The optimisation is a bounded design search, not a global optimum.
6. The fault benchmark is synthetic; real plant faults are richer and unlabelled.
7. No GMP, scale-up, regulatory, clinical or commercial claim is made.

## 10. Reproducibility

```bash
uv sync --extra dev --extra ml
uv run python -m bioprocess_twin.pipeline
cd dashboard && pnpm install && pnpm build
Rscript r/cross_check.R
```

CI runs Python lint/types/tests, the R/deSolve cross-check, the Next.js build/route smoke test and a Docker smoke test.
