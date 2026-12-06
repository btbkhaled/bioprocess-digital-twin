from __future__ import annotations

import numpy as np

from bioprocess_twin.model import BioreactorParams
from bioprocess_twin.optimization import optimize
from bioprocess_twin.sensitivity import sensitivity


def params() -> BioreactorParams:
    return BioreactorParams(
        mu_max=0.91705946,
        ks=0.10287902,
        y_xs=0.44978963,
        ki_a=8.63705041,
        acetate_exponent=0.25555363,
        y_as=0.64365073,
        qs_crit=1.178741,
        qa_max=0.75067615,
    )


def test_design_search_returns_valid_records() -> None:
    result = optimize(params(), n_designs=24, seed=3)
    assert result["n_designs"] == 24
    assert len(result["designs"]) > 0
    assert len(result["top"]) > 0
    assert result["best"]["feasible"] is True
    assert result["summary"]["total"] == 24
    for key in ["titer", "acetate_max", "do_min", "volume", "glucose_end"]:
        assert np.isfinite(result["best"][key])


def test_sensitivity_indices_are_finite_and_non_negative() -> None:
    result = sensitivity(params(), n_base=8, seed=7)
    assert result["n_simulations"] == 8 * (6 + 2)
    for output in ["titer", "acetate_max"]:
        rows = result["outputs"][output]
        assert len(rows) == 6
        for row in rows:
            assert np.isfinite(row["s1"])
            assert np.isfinite(row["st"])
            assert row["s1"] >= 0
            assert row["st"] >= row["s1"] - 1e-9
