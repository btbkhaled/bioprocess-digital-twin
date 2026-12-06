from __future__ import annotations

import numpy as np

from bioprocess_twin.model import BioreactorParams, growth_rate, kla_from_operation, simulate_fedbatch, simulate_many


def calibrated_params() -> BioreactorParams:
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


def test_growth_is_monotone_in_substrate_and_inhibited_by_acetate() -> None:
    params = calibrated_params()
    low = growth_rate(np.array([0.1]), np.array([0.0]), params)
    high = growth_rate(np.array([5.0]), np.array([0.0]), params)
    inhibited = growth_rate(np.array([5.0]), np.array([10.0]), params)
    assert float(high[0]) > float(low[0])
    assert float(inhibited[0]) < float(high[0])


def test_kla_increases_with_agitation_and_aeration() -> None:
    params = calibrated_params()
    base = float(kla_from_operation(450, 1.0, params))
    faster = float(kla_from_operation(700, 1.0, params))
    more_air = float(kla_from_operation(450, 2.0, params))
    assert faster > base
    assert more_air > base
    assert 40.0 <= base <= 3000.0


def test_reference_fedbatch_is_physical_and_bounded() -> None:
    result = simulate_fedbatch(
        calibrated_params(),
        t_end=48.0,
        dt=0.02,
        profile=2,
        f0=0.0005,
        mu_set=0.15,
        t_start=6.0,
        f_max=0.012,
        rpm=700.0,
        vvm=2.0,
    )
    for key in ["X", "S", "A", "P", "V", "DO", "F"]:
        assert np.all(np.isfinite(result[key]))
        assert np.all(result[key] >= 0.0)
    assert 5.0 < result["X"][-1] < 60.0
    assert 0.0 <= result["P"][-1] < 10.0
    assert 0.0 <= result["DO"].min() <= 100.0
    assert result["V"][-1] <= 2.5


def test_batch_consumes_glucose_and_produces_biomass() -> None:
    result = simulate_fedbatch(calibrated_params(), t_end=48.0, dt=0.02, profile=0)
    assert result["S"][-1] < result["S"][0]
    assert result["X"][-1] > result["X"][0]


def test_vectorised_matches_single_simulation() -> None:
    params = calibrated_params()
    vectors = {
        "mu_max": np.array([params.mu_max]),
        "ks": np.array([params.ks]),
        "y_xs": np.array([params.y_xs]),
        "ki_a": np.array([params.ki_a]),
        "acetate_exponent": np.array([params.acetate_exponent]),
        "y_as": np.array([params.y_as]),
        "qs_crit": np.array([params.qs_crit]),
        "qa_max": np.array([params.qa_max]),
    }
    many = simulate_many(
        vectors,
        t_end=24.0,
        dt=0.05,
        profile=2,
        f0=0.0005,
        mu_set=0.15,
        t_start=6.0,
        f_max=0.012,
        rpm=700.0,
        vvm=2.0,
    )
    single = simulate_fedbatch(
        params,
        t_end=24.0,
        dt=0.05,
        profile=2,
        f0=0.0005,
        mu_set=0.15,
        t_start=6.0,
        f_max=0.012,
        rpm=700.0,
        vvm=2.0,
    )
    assert np.allclose(many["X"][0], single["X"], rtol=1e-2, atol=1e-1)
    assert np.allclose(many["P"][0], single["P"], rtol=1e-2, atol=2e-2)


def test_oxygen_limitation_reduces_growth() -> None:
    params = calibrated_params()
    well_aerated = simulate_fedbatch(params, t_end=24.0, dt=0.05, profile=1, f0=0.008, t_start=6.0, f_max=0.008, rpm=700.0, vvm=2.0)
    poorly_aerated = simulate_fedbatch(params, t_end=24.0, dt=0.05, profile=1, f0=0.008, t_start=6.0, f_max=0.008, rpm=350.0, vvm=0.6)
    assert poorly_aerated["DO"].min() <= well_aerated["DO"].min()
    assert poorly_aerated["X"][-1] <= well_aerated["X"][-1] * 1.02
