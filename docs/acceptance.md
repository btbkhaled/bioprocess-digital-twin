# Acceptance checklist

Status: **20 / 20 evidenced.** Lighthouse on the live overview: accessibility 100, best practices 100, SEO 100.

| # | Criterion | Status | Evidence |
|---:|---|---|---|
| 1 | Clear objective and scope | ✅ PASS | README, technical report |
| 2 | Real data anchored and licensed | ✅ PASS | Millard et al. 2021, 38 observations, `data/external/` |
| 3 | Mathematical model documented | ✅ PASS | `model.py`, equations in report and `/methods` |
| 4 | Calibration justified | ✅ PASS | Weighted least squares, bounds, covariance table |
| 5 | Validation against held-out condition | ✅ PASS | 30 mM holdout, RMSE/R² exported |
| 6 | Sensitivity analysis | ✅ PASS | Sobol S1/ST, 4,096 simulations |
| 7 | Process optimisation | ✅ PASS | 600-design Latin hypercube, four guardrails |
| 8 | Oxygen transfer modelling | ✅ PASS | kLa map, DO envelopes, reference trajectory |
| 9 | Anomaly detection | ✅ PASS | PyTorch autoencoder vs PCA, five fault families |
| 10 | Interactive dashboard | ✅ PASS | Nine routes, browser-side RK4 simulator |
| 11 | Reproducibility | ✅ PASS | Seeded pipeline, uv, pnpm, R cross-check |
| 12 | Tests and type checks | ✅ PASS | pytest, ruff, mypy, Next.js typecheck |
| 13 | CI | ✅ PASS | Python, R, Next.js and Docker jobs |
| 14 | Data budget | ✅ PASS | `scripts/check_data_budget.py` |
| 15 | Honest evidence tiers | ✅ PASS | REAL / CALIBRATED / ILLUSTRATIVE / SYNTHETIC |
| 16 | Limitations documented | ✅ PASS | README, report, `/methods` |
| 17 | No GMP/regulatory overclaim | ✅ PASS | Repeated boundary statements |
| 18 | Public deployment | ✅ PASS | Vercel live URL |
| 19 | Public repository and tag | ✅ PASS | GitHub repo, `v1.0.0` |
| 20 | Automated accessibility audit | ✅ PASS | Lighthouse live: accessibility 100, best practices 100, SEO 100 |

## Verification commands

```bash
uv run pytest
uv run ruff check .
uv run mypy src
Rscript r/cross_check.R
cd dashboard && pnpm typecheck && pnpm build
uv run python scripts/check_data_budget.py
```
