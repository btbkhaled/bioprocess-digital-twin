"""Data loading and provenance helpers for the bioprocess twin."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd

from .model import ACETATE_MW, GLUCOSE_MW

CONDITIONS = {
    "1 mM acetate": "elife_1mM.tsv",
    "10 mM acetate": "elife_10mM.tsv",
    "30 mM acetate": "elife_30mM.tsv",
}


@dataclass(frozen=True)
class ConditionData:
    label: str
    path: Path
    time: np.ndarray
    biomass: np.ndarray
    glucose: np.ndarray
    acetate: np.ndarray
    acetate_enrichment: np.ndarray


def load_condition(label: str, path: Path) -> ConditionData:
    """Load one Millard et al. batch condition and convert to g/L."""

    frame = pd.read_csv(path, sep="\t")
    required = {"time", "Ace", "X", "Glc", "Ace_enr"}
    missing = required.difference(frame.columns)
    if missing:
        raise ValueError(f"{path} is missing columns: {sorted(missing)}")
    frame = frame.dropna(subset=["time", "Ace", "X", "Glc"]).sort_values("time")
    return ConditionData(
        label=label,
        path=path,
        time=frame["time"].to_numpy(dtype=float),
        biomass=frame["X"].to_numpy(dtype=float),
        glucose=frame["Glc"].to_numpy(dtype=float) * GLUCOSE_MW / 1000.0,
        acetate=frame["Ace"].to_numpy(dtype=float) * ACETATE_MW / 1000.0,
        acetate_enrichment=frame["Ace_enr"].to_numpy(dtype=float),
    )


def load_experimental_data(root: Path) -> dict[str, ConditionData]:
    external = root / "data" / "external"
    return {label: load_condition(label, external / filename) for label, filename in CONDITIONS.items()}


def data_manifest(root: Path) -> list[dict[str, object]]:
    """Return a compact manifest for the files used by the model."""

    rows: list[dict[str, object]] = []
    for label, filename in CONDITIONS.items():
        path = root / "data" / "external" / filename
        frame = pd.read_csv(path, sep="\t")
        rows.append(
            {
                "label": label,
                "file": f"data/external/{filename}",
                "rows": len(frame),
                "time_min_h": float(frame["time"].min()),
                "time_max_h": float(frame["time"].max()),
                "source": "Millard et al. 2021, eLife 10:e63661",
                "doi": "10.7554/eLife.63661",
                "license": "CC BY 4.0 (article); code repository GPLv3",
            }
        )
    return rows
