# BioNsight — Bioprocess Digital Twin & Biomanufacturing

**Signature Project 06.** A mechanistic *E. coli* fed-batch digital twin with calibrated growth and acetate kinetics,
oxygen transfer, process design search, global sensitivity and a synthetic fault-detection benchmark.

> **Live dashboard:** <https://bioprocess-digital-twin.vercel.app>  
> **Repository:** <https://github.com/btbkhaled/bioprocess-digital-twin>

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)](https://nextjs.org)
[![Vercel](https://img.shields.io/badge/Vercel-deployed-000000?logo=vercel)](https://vercel.com)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)](https://www.python.org)
[![CI](https://github.com/btbkhaled/bioprocess-digital-twin/actions/workflows/ci.yml/badge.svg)](https://github.com/btbkhaled/bioprocess-digital-twin/actions/workflows/ci.yml)

![BioNsight overview](marketing/dashboard/overview.png)

> **Research and teaching use only.** No GMP, scale-up, clinical or regulatory claim is made.

## Headline results

| Metric | Value |
|---|---|
| Real experimental observations | **38** (3 acetate conditions) |
| Calibrated parameters | **8** |
| Biomass fit R² (1 mM) | **0.996** |
| 30 mM holdout biomass R² | **0.957** |
| Reference product titre | **1.79 g/L** (illustrative module) |
| Reference final biomass | **29.6 g DW/L** |
| Minimum DO | **69.7%** |
| Feasible designs | **76 / 600** |
| Autoencoder AUROC | **0.947** |
| PCA baseline AUROC | **0.952** |

## What is inside

- **Real experimental anchor** — three batch acetate conditions from Millard et al. (2021), 38 observations of biomass,
  glucose and acetate, committed with source and licence.
- **Calibrated kinetic core** — Monod growth with acetate inhibition, overflow, re-consumption, maintenance and death.
- **Oxygen transfer** — bench-scale kLa correlation and quasi-steady dissolved-oxygen balance.
- **Fed-batch scenarios** — batch, constant, exponential, pulse and overfeed stress.
- **Design search** — 600 Latin hypercube recipes with acetate, DO, volume and residual-glucose guardrails.
- **Global sensitivity** — Saltelli/Jansen Sobol indices for titre and peak acetate.
- **Fault benchmark** — PyTorch autoencoder vs PCA on five synthetic fault families.
- **Next.js dashboard** — nine static routes and a browser-side RK4 simulator.

## Stack note

The portfolio standard is a static **Next.js** dashboard rather than Streamlit; Recharts replaces Plotly, and SciPy handles the bounded design search. CasADi is not required for the published workflow.

## Dashboard routes

| Route | What it answers |
|---|---|
| `/` | What does the twin say, and what is calibrated? |
| `/bioreactor` | What happens when I change feed, rpm or aeration? |
| `/kinetics` | How well does the model fit real data? |
| `/oxygen` | Where does oxygen transfer become limiting? |
| `/fedbatch` | How do five feed strategies compare? |
| `/optimization` | Which recipes survive the guardrails? |
| `/anomaly` | Can a model detect a faulty batch? |
| `/sensitivity` | Which parameter uncertainty matters? |
| `/methods` | What are the equations, assumptions and limits? |

## Quick start

```bash
uv sync --extra dev --extra ml
uv run python -m bioprocess_twin.pipeline
cd dashboard && pnpm install && pnpm build
```

The pipeline writes browser-ready JSON to `dashboard/src/data/` and a summary to `reports/pipeline_summary.json`.
The `ml` extra is only needed to rebuild the PyTorch anomaly benchmark; the committed dashboard data does not require it.

## Evidence tiers

| Tier | Meaning |
|---|---|
| **REAL** | Millard et al. (2021) batch time courses; 1/10/30 mM acetate. |
| **CALIBRATED** | Growth, glucose and acetate block fitted by weighted least squares. |
| **ILLUSTRATIVE** | Recombinant product module, kLa correlation, fed-batch recipes, fault library. |
| **SYNTHETIC** | Autoencoder training and test batches, including five injected fault families. |

## Why this project exists

A digital twin is only useful if it is honest about where the physics ends and the scenario begins. This project keeps
the calibrated block small and auditable, holds out the strongest acetate condition as a stress test, and labels the
product module, oxygen correlation and fault library as illustrative. The dashboard is a decision-support prototype,
not a process validation.

## Repository map

```text
src/bioprocess_twin/
  model.py           ODE model, kLa correlation, single and vectorised RK4
  calibration.py     weighted least squares + holdout + covariance
  simulate.py        scenarios, oxygen envelopes, overview
  optimization.py    Latin hypercube design search + Pareto
  sensitivity.py     Saltelli/Jansen Sobol indices
  anomaly.py         synthetic fault benchmark + PyTorch autoencoder
  export_dashboard.py
  pipeline.py
tests/               model, calibration, optimisation, sensitivity and anomaly tests
r/cross_check.R      independent R/deSolve integration
dashboard/           Next.js 16 static dashboard
docs/                technical report, parameter provenance, acceptance
marketing/           screenshots, demo script, social card
```

## Key limitations

- The 30 mM holdout is a stress test; the model is weaker under strong acetate loading than under training conditions.
- No experimental product titres, Raman/off-gas data or industrial batch records were used.
- The optimisation is a design search, not a proof of global optimality or a GMP validation.
- The fault detector is trained and tested on synthetic faults from the same model family.
- The kLa correlation is illustrative for a 2 L bench reactor, not a scale-up claim.
- No GMP, regulatory, clinical or commercial claim is made.

## Citation and licence

Code: MIT. Experimental data: Millard et al. (2021), eLife, CC BY 4.0. See `docs/parameter_provenance.md`,
`docs/technical_report.md` and `CITATION.cff`.
