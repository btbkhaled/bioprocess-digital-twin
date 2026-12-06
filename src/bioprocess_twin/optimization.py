"""Latin-hypercube process design search and Pareto export."""

from __future__ import annotations

from typing import Any

import numpy as np
from scipy.stats import qmc

from .model import BioreactorParams, simulate_fedbatch, simulate_many

VARIABLES = [
    {"key": "f0", "label": "Initial feed", "unit": "L/h", "low": 0.0002, "high": 0.0015},
    {"key": "mu_set", "label": "Feed ramp", "unit": "1/h", "low": 0.05, "high": 0.30},
    {"key": "t_start", "label": "Feed start", "unit": "h", "low": 3.0, "high": 10.0},
    {"key": "rpm", "label": "Agitation", "unit": "rpm", "low": 350.0, "high": 800.0},
    {"key": "vvm", "label": "Aeration", "unit": "vvm", "low": 0.6, "high": 2.0},
    {"key": "feed_glucose", "label": "Feed glucose", "unit": "g/L", "low": 200.0, "high": 500.0},
]

CONSTRAINTS = {"acetate_max": 2.0, "do_min": 20.0, "volume_max": 2.0, "glucose_end_max": 5.0}


def _round(value: float, digits: int = 4) -> float:
    return round(float(value), digits)


def _design_matrix(n: int, seed: int) -> np.ndarray:
    sampler = qmc.LatinHypercube(d=len(VARIABLES), scramble=True, seed=seed)
    unit = sampler.random(n)
    low = np.array([item["low"] for item in VARIABLES])
    high = np.array([item["high"] for item in VARIABLES])
    return qmc.scale(unit, low, high)


def _evaluate(params: BioreactorParams, designs: np.ndarray, dt: float = 0.02) -> dict[str, np.ndarray]:
    arrays = {item["key"]: designs[:, index] for index, item in enumerate(VARIABLES)}
    base = {
        "mu_max": np.full(len(designs), params.mu_max),
        "ks": np.full(len(designs), params.ks),
        "y_xs": np.full(len(designs), params.y_xs),
        "ki_a": np.full(len(designs), params.ki_a),
        "acetate_exponent": np.full(len(designs), params.acetate_exponent),
        "y_as": np.full(len(designs), params.y_as),
        "qs_crit": np.full(len(designs), params.qs_crit),
        "qa_max": np.full(len(designs), params.qa_max),
    }
    return simulate_many(
        base,
        t_end=48.0,
        dt=dt,
        profile=2,
        f0=arrays["f0"],
        mu_set=arrays["mu_set"],
        t_start=arrays["t_start"],
        f_max=np.maximum(arrays["f0"] * 30.0, 0.01),
        rpm=arrays["rpm"],
        vvm=arrays["vvm"],
        feed_glucose=arrays["feed_glucose"],
    )


def _pareto(designs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    ordered = sorted(designs, key=lambda item: (-item["titer"], item["acetate_max"]))
    front: list[dict[str, Any]] = []
    best_acetate = float("inf")
    for item in ordered:
        if item["acetate_max"] < best_acetate - 1e-9:
            front.append(item)
            best_acetate = item["acetate_max"]
    return front


def optimize(params: BioreactorParams, n_designs: int = 600, seed: int = 2026) -> dict[str, Any]:
    designs = _design_matrix(n_designs, seed)
    result = _evaluate(params, designs)
    final = result["final"]
    records: list[dict[str, Any]] = []
    for index, design in enumerate(designs):
        record = {item["key"]: _round(float(design[j]), 6) for j, item in enumerate(VARIABLES)}
        record.update(
            {
                "titer": _round(float(final["titer"][index]), 3),
                "productivity": _round(float(final["productivity"][index]), 4),
                "biomass": _round(float(final["X"][index]), 2),
                "acetate_max": _round(float(final["A_max"][index]), 3),
                "do_min": _round(float(final["DO_min"][index]), 1),
                "volume": _round(float(final["V"][index]), 3),
                "glucose_end": _round(float(final["S"][index]), 2),
            }
        )
        record["feasible"] = (
            record["acetate_max"] <= CONSTRAINTS["acetate_max"]
            and record["do_min"] >= CONSTRAINTS["do_min"]
            and record["volume"] <= CONSTRAINTS["volume_max"]
            and record["glucose_end"] <= CONSTRAINTS["glucose_end_max"]
        )
        # Balanced score rewards titer and penalises residual glucose / acetate / low DO.
        record["score"] = _round(
            record["titer"]
            - 0.08 * max(0.0, record["glucose_end"] - 1.0)
            - 0.25 * max(0.0, record["acetate_max"] - 1.0)
            - 0.02 * max(0.0, 25.0 - record["do_min"]),
            3,
        )
        records.append(record)

    feasible = [item for item in records if item["feasible"]]
    if not feasible:
        feasible = sorted(records, key=lambda item: item["score"], reverse=True)[:50]
    best = max(feasible, key=lambda item: item["score"])
    pareto = _pareto(feasible)[:40]

    best_trajectory = simulate_fedbatch(
        params,
        t_end=48.0,
        dt=0.01,
        profile=2,
        f0=best["f0"],
        mu_set=best["mu_set"],
        t_start=best["t_start"],
        f_max=max(best["f0"] * 30.0, 0.01),
        rpm=best["rpm"],
        vvm=best["vvm"],
        feed_glucose=best["feed_glucose"],
    )
    step = 50
    trajectory = [
        {
            "t": _round(best_trajectory["t"][i], 3),
            "X": _round(best_trajectory["X"][i], 4),
            "S": _round(best_trajectory["S"][i], 4),
            "A": _round(best_trajectory["A"][i], 4),
            "P": _round(best_trajectory["P"][i], 4),
            "DO": _round(best_trajectory["DO"][i], 2),
            "F": _round(best_trajectory["F"][i], 5),
            "V": _round(best_trajectory["V"][i], 4),
        }
        for i in range(0, len(best_trajectory["t"]), step)
    ]

    # Keep the browser payload small while preserving the shape of the design cloud.
    sampled = sorted(records, key=lambda item: item["titer"], reverse=True)[:400]
    return {
        "n_designs": n_designs,
        "method": "Latin hypercube design search with a feasibility filter; not a proof of global optimality.",
        "variables": VARIABLES,
        "constraints": CONSTRAINTS,
        "designs": sampled,
        "top": sorted(records, key=lambda item: item["score"], reverse=True)[:12],
        "pareto": pareto,
        "best": best,
        "trajectory": trajectory,
        "summary": {
            "feasible": len(feasible),
            "total": len(records),
            "best_titer": max(item["titer"] for item in records),
            "best_score": best["score"],
            "median_titer": _round(float(np.median([item["titer"] for item in records])), 3),
        },
    }
