from __future__ import annotations

from pathlib import Path

import numpy as np

from bioprocess_twin.calibration import (
    LOWER,
    PARAM_NAMES,
    UPPER,
    evaluate,
    metrics,
    params_from_vector,
    simulate_condition,
)
from bioprocess_twin.data import load_experimental_data

ROOT = Path(__file__).resolve().parents[1]


def test_experimental_data_loads_and_has_expected_units() -> None:
    conditions = load_experimental_data(ROOT)
    assert set(conditions) == {"1 mM acetate", "10 mM acetate", "30 mM acetate"}
    for condition in conditions.values():
        assert len(condition.time) >= 10
        assert np.all(np.diff(condition.time) > 0)
        assert condition.biomass.min() > 0
        assert condition.glucose.max() < 5.0
        assert condition.acetate.max() < 5.0


def test_simulate_condition_returns_observed_grid() -> None:
    condition = load_experimental_data(ROOT)["1 mM acetate"]
    vector = np.array([0.91705946, 0.10287902, 0.44978963, 8.63705041, 0.25555363, 0.64365073, 1.178741, 0.75067615])
    predicted = simulate_condition(condition, params_from_vector(vector))
    assert predicted.shape == (len(condition.time), 3)
    assert np.all(np.isfinite(predicted))
    assert np.all(predicted >= 0)
    assert np.allclose(predicted[0], [condition.biomass[0], condition.glucose[0], condition.acetate[0]])


def test_metrics_are_exact_for_identity() -> None:
    values = np.array([1.0, 2.0, 3.0, 4.0])
    result = metrics(values, values)
    assert result["rmse"] == 0.0
    assert result["r2"] == 1.0


def test_evaluate_returns_series_and_metrics() -> None:
    condition = load_experimental_data(ROOT)["10 mM acetate"]
    vector = np.array([0.91705946, 0.10287902, 0.44978963, 8.63705041, 0.25555363, 0.64365073, 1.178741, 0.75067615])
    result = evaluate(condition, params_from_vector(vector))
    assert result["label"] == "10 mM acetate"
    assert len(result["series"]) == len(condition.time)
    for metric in result["metrics"].values():
        assert np.isfinite(metric["rmse"])
        assert metric["rmse"] >= 0


def test_parameter_bounds_are_consistent() -> None:
    assert len(PARAM_NAMES) == len(LOWER) == len(UPPER)
    assert np.all(UPPER > LOWER)
