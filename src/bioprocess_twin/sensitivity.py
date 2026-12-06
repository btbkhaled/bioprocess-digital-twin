"""Global sensitivity analysis with Saltelli/Jansen Sobol estimators."""

from __future__ import annotations

from typing import Any

import numpy as np
from scipy.stats import qmc

from .model import BioreactorParams, simulate_many

FACTORS = [
    {"key": "mu_max", "label": "μmax", "unit": "1/h", "low": 0.70, "high": 1.10},
    {"key": "ks", "label": "Ks", "unit": "g/L", "low": 0.03, "high": 0.25},
    {"key": "y_xs", "label": "Yxs", "unit": "g/g", "low": 0.32, "high": 0.56},
    {"key": "ki_a", "label": "Ki acetate", "unit": "g/L", "low": 2.0, "high": 18.0},
    {"key": "y_as", "label": "Y acetate", "unit": "g/g", "low": 0.15, "high": 0.9},
    {"key": "qa_max", "label": "qA max", "unit": "g/g/h", "low": 0.15, "high": 1.4},
]


def _sobol_indices(f_a: np.ndarray, f_b: np.ndarray, f_ab: list[np.ndarray]) -> tuple[np.ndarray, np.ndarray]:
    stacked = np.concatenate([f_a, f_b])
    variance = float(np.var(stacked, ddof=1))
    if variance <= 0:
        return np.zeros(len(f_ab)), np.zeros(len(f_ab))
    first = np.array([np.mean(f_b * (f_ab_i - f_a)) / variance for f_ab_i in f_ab])
    total = np.array([np.mean((f_a - f_ab_i) ** 2) / (2.0 * variance) for f_ab_i in f_ab])
    return first, total


def sensitivity(params: BioreactorParams, n_base: int = 128, seed: int = 2026, dt: float = 0.02) -> dict[str, Any]:
    d = len(FACTORS)
    sampler = qmc.Sobol(d=d, scramble=True, seed=seed)
    base = sampler.random(n_base * 2)
    low = np.array([item["low"] for item in FACTORS])
    high = np.array([item["high"] for item in FACTORS])
    scaled = qmc.scale(base, low, high)
    a = scaled[:n_base]
    b = scaled[n_base:]
    ab_matrices = []
    for index in range(d):
        ab = a.copy()
        ab[:, index] = b[:, index]
        ab_matrices.append(ab)

    design = np.vstack([a, b, *ab_matrices])
    arrays = {item["key"]: design[:, index] for index, item in enumerate(FACTORS)}
    sim_params = {
        "mu_max": arrays["mu_max"],
        "ks": arrays["ks"],
        "y_xs": arrays["y_xs"],
        "ki_a": arrays["ki_a"],
        "acetate_exponent": np.full(len(design), params.acetate_exponent),
        "y_as": arrays["y_as"],
        "qs_crit": np.full(len(design), params.qs_crit),
        "qa_max": arrays["qa_max"],
    }
    result = simulate_many(
        sim_params,
        t_end=48.0,
        dt=dt,
        profile=2,
        f0=0.0006,
        mu_set=0.16,
        t_start=6.0,
        f_max=0.02,
        rpm=700.0,
        vvm=2.0,
    )
    outputs = {
        "titer": result["final"]["titer"],
        "acetate_max": result["final"]["A_max"],
        "do_min": result["final"]["DO_min"],
    }
    tables: dict[str, Any] = {}
    for name, values in outputs.items():
        f_a = values[:n_base]
        f_b = values[n_base : 2 * n_base]
        f_ab = [values[2 * n_base + i * n_base : 2 * n_base + (i + 1) * n_base] for i in range(d)]
        first, total = _sobol_indices(f_a, f_b, f_ab)
        # The Jansen estimator can return small negative first-order values
        # from Monte Carlo noise. Clip for display and keep total >= first.
        first = np.clip(first, 0.0, None)
        total = np.maximum(total, first)
        tables[name] = [
            {
                "key": item["key"],
                "label": item["label"],
                "s1": round(float(first[index]), 4),
                "st": round(float(total[index]), 4),
                "interaction": round(float(max(0.0, total[index] - first[index])), 4),
            }
            for index, item in enumerate(FACTORS)
        ]
    return {
        "n_base": n_base,
        "n_simulations": len(design),
        "method": (
            "Saltelli sampling with Jansen first-order and total-order Sobol estimators. "
            "Quasi-Monte Carlo, not a variance decomposition of experimental data."
        ),
        "factors": FACTORS,
        "outputs": tables,
        "design": [
            {"titer": round(float(v), 3), "acetate_max": round(float(a), 3)}
            for v, a in zip(outputs["titer"], outputs["acetate_max"], strict=True)
        ][:200],
    }
