"""Scenario, oxygen-transfer and process-summary exports."""

from __future__ import annotations

from typing import Any

import numpy as np

from .model import BioreactorParams, kla_from_operation, simulate_fedbatch

SCENARIOS = [
    {
        "key": "batch",
        "label": "Batch",
        "description": "No feed after the initial charge. Growth stops when glucose is exhausted.",
        "profile": 0,
        "f0": 0.0,
        "mu_set": 0.0,
        "t_start": 0.0,
        "f_max": 0.0,
        "rpm": 700.0,
        "vvm": 2.0,
    },
    {
        "key": "constant",
        "label": "Constant feed",
        "description": "A fixed pump rate from hour 6. Simple, but glucose can accumulate if demand falls.",
        "profile": 1,
        "f0": 0.008,
        "mu_set": 0.0,
        "t_start": 6.0,
        "f_max": 0.008,
        "rpm": 700.0,
        "vvm": 2.0,
    },
    {
        "key": "exponential",
        "label": "Exponential feed",
        "description": "Feed ramps with a target specific rate and is capped by the pump. The reference recipe.",
        "profile": 2,
        "f0": 0.0005,
        "mu_set": 0.15,
        "t_start": 6.0,
        "f_max": 0.012,
        "rpm": 700.0,
        "vvm": 2.0,
    },
    {
        "key": "pulse",
        "label": "Pulse feed",
        "description": "Discrete feed pulses. Useful for exposing substrate and oxygen oscillations.",
        "profile": 3,
        "f0": 0.02,
        "mu_set": 0.0,
        "t_start": 6.0,
        "f_max": 0.02,
        "rpm": 700.0,
        "vvm": 2.0,
    },
    {
        "key": "overfeed",
        "label": "Overfeed stress",
        "description": "The pump outruns demand. Glucose accumulates, volume grows and downstream load rises.",
        "profile": 2,
        "f0": 0.0005,
        "mu_set": 0.22,
        "t_start": 6.0,
        "f_max": 0.03,
        "rpm": 700.0,
        "vvm": 2.0,
    },
]


def _round(value: float, digits: int = 4) -> float:
    return round(float(value), digits)


def _series(result: dict[str, np.ndarray], step: int = 50) -> list[dict[str, float]]:
    """Downsample a trajectory for the browser."""

    rows: list[dict[str, float]] = []
    for index in range(0, len(result["t"]), step):
        rows.append(
            {
                "t": _round(result["t"][index], 3),
                "X": _round(result["X"][index], 4),
                "S": _round(result["S"][index], 4),
                "A": _round(result["A"][index], 4),
                "P": _round(result["P"][index], 4),
                "V": _round(result["V"][index], 4),
                "DO": _round(result["DO"][index], 2),
                "F": _round(result["F"][index], 5),
                "OUR": _round(result["our"][index], 2),
            }
        )
    return rows


def build_scenarios(params: BioreactorParams, t_end: float = 48.0, dt: float = 0.01) -> dict[str, Any]:
    exports: list[dict[str, Any]] = []
    for spec in SCENARIOS:
        result = simulate_fedbatch(
            params,
            t_end=t_end,
            dt=dt,
            profile=int(spec["profile"]),
            f0=float(spec["f0"]),
            mu_set=float(spec["mu_set"]),
            t_start=float(spec["t_start"]),
            f_max=float(spec["f_max"]),
            rpm=float(spec["rpm"]),
            vvm=float(spec["vvm"]),
        )
        final = {
            "biomass": _round(result["X"][-1], 2),
            "product": _round(result["P"][-1], 3),
            "acetate_max": _round(result["A"].max(), 3),
            "glucose_end": _round(result["S"][-1], 3),
            "volume_end": _round(result["V"][-1], 3),
            "do_min": _round(result["DO"].min(), 1),
            "productivity": _round(result["P"][-1] / t_end, 4),
        }
        exports.append(
            {
                "key": spec["key"],
                "label": spec["label"],
                "description": spec["description"],
                "operating": {
                    "profile": spec["profile"],
                    "f0": spec["f0"],
                    "mu_set": spec["mu_set"],
                    "t_start": spec["t_start"],
                    "f_max": spec["f_max"],
                    "rpm": spec["rpm"],
                    "vvm": spec["vvm"],
                },
                "final": final,
                "series": _series(result),
            }
        )
    return {
        "t_end": t_end,
        "dt": dt,
        "scenarios": exports,
        "reference": next(item for item in exports if item["key"] == "exponential"),
    }


def build_oxygen(params: BioreactorParams, reference_series: list[dict[str, float]]) -> dict[str, Any]:
    rpm_values = [300, 400, 500, 600, 700, 800]
    vvm_values = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0]
    grid: list[dict[str, float]] = []
    for rpm in rpm_values:
        for vvm in vvm_values:
            grid.append({"rpm": rpm, "vvm": vvm, "kla": _round(float(kla_from_operation(rpm, vvm, params)), 1)})

    # DO envelopes for representative kLa values at the reference OUR profile.
    envelopes: list[dict[str, Any]] = []
    our_values = np.linspace(0.0, 180.0, 37)
    for kla in [150.0, 400.0, 900.0, 1800.0, 3000.0]:
        do = np.clip(100.0 * (1.0 - our_values / (kla * params.c_star)), 0.0, 100.0)
        envelopes.append(
            {
                "kla": kla,
                "points": [{"our": _round(our, 2), "do": _round(float(value), 2)} for our, value in zip(our_values, do, strict=True)],
            }
        )

    return {
        "rpm_values": rpm_values,
        "vvm_values": vvm_values,
        "grid": grid,
        "do_envelopes": envelopes,
        "reference_our": [{"t": row["t"], "our": row["OUR"], "do": row["DO"]} for row in reference_series],
        "correlation": {
            "form": "kLa = kLa_ref · (N/N_ref)^1.5 · (Q/Q_ref)^0.5",
            "kla_ref": params.kla_ref,
            "rpm_ref": params.rpm_ref,
            "vvm_ref": params.vvm_ref,
            "kla_min": params.kla_min,
            "kla_max": params.kla_max,
            "status": "illustrative bench-scale correlation, not a scale-up claim",
        },
    }


def build_overview(params: BioreactorParams, scenarios: dict[str, Any], calibration: dict[str, Any]) -> dict[str, Any]:
    reference = scenarios["reference"]
    holdout = calibration["holdout"]
    holdout_metrics = holdout["metrics"]
    return {
        "snapshot": "2026-12-06",
        "title": "BioNsight / bioprocess digital twin",
        "kpis": [
            {
                "label": "Reference product titer",
                "value": reference["final"]["product"],
                "unit": "g/L",
                "note": "48 h exponential-feed scenario; product module is illustrative",
            },
            {
                "label": "Final biomass",
                "value": reference["final"]["biomass"],
                "unit": "g DW/L",
                "note": "oxygen-limited Monod model with acetate overflow",
            },
            {
                "label": "Minimum dissolved oxygen",
                "value": reference["final"]["do_min"],
                "unit": "%",
                "note": "quasi-steady oxygen transfer, kLa from rpm and vvm",
            },
            {
                "label": "30 mM holdout RMSE",
                "value": holdout_metrics["biomass"]["rmse"],
                "unit": "g/L",
                "note": "independent condition held out from calibration",
            },
        ],
        "headline": "A mechanistic bioreactor twin with an explicit boundary between calibrated kinetics and illustrative product formation.",
        "status": {
            "real_data": "Three batch conditions from Millard et al. (2021), 38 observations.",
            "calibrated": "Growth, glucose and acetate parameters fitted by weighted least squares.",
            "illustrative": "Recombinant product module, kLa correlation and fault library.",
            "not_claimed": "No GMP, scale-up, clinical or regulatory claim.",
        },
        "parameters": params.to_dict(),
        "scenario_summary": [
            {"key": item["key"], "label": item["label"], "final": item["final"], "description": item["description"]}
            for item in scenarios["scenarios"]
        ],
        "calibration_headline": {
            "biomass_r2": calibration["calibration"][0]["metrics"]["biomass"]["r2"],
            "glucose_r2": calibration["calibration"][0]["metrics"]["glucose"]["r2"],
            "acetate_r2": calibration["calibration"][0]["metrics"]["acetate"]["r2"],
            "holdout_r2": holdout_metrics["biomass"]["r2"],
        },
    }
