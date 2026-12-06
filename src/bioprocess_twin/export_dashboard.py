"""Write browser-ready JSON artefacts for the Next.js dashboard."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .data import data_manifest
from .model import BioreactorParams
from .simulate import build_overview


def _write(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, separators=(",", ":"), allow_nan=False), encoding="utf-8")
    print(f"[export] {path.name}: {path.stat().st_size / 1024 / 1024:.2f} MB")


def export_all(root: Path, payloads: dict[str, Any], params: BioreactorParams, calibration: dict[str, Any], scenarios: dict[str, Any]) -> None:
    dashboard = root / "dashboard" / "src" / "data"
    reports = root / "reports"
    for name, payload in payloads.items():
        _write(dashboard / f"{name}.json", payload)

    overview = build_overview(params, scenarios, calibration)
    overview["manifest"] = data_manifest(root)
    _write(dashboard / "overview.json", overview)

    _write(
        dashboard / "model.json",
        {
            "parameters": params.to_dict(),
            "defaults": {
                "t_end": 48.0,
                "dt": 0.05,
                "x0": 0.6,
                "s0": 12.0,
                "a0": 0.0,
                "volume0": 1.0,
                "profile": 2,
                "f0": 0.0005,
                "mu_set": 0.15,
                "t_start": 6.0,
                "f_max": 0.012,
                "rpm": 700.0,
                "vvm": 2.0,
            },
        },
    )

    summary = {
        "calibration": calibration,
        "scenarios": {item["key"]: item["final"] for item in scenarios["scenarios"]},
        "optimization": payloads["optimization"]["summary"],
        "sensitivity": payloads["sensitivity"]["outputs"]["titer"],
        "anomaly": payloads["anomaly"]["metrics"],
    }
    _write(reports / "pipeline_summary.json", summary)
