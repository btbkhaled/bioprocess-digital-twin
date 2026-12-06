from __future__ import annotations

import pytest

pytest.importorskip("torch")

from bioprocess_twin.anomaly import anomaly_benchmark
from bioprocess_twin.model import BioreactorParams


def test_anomaly_benchmark_returns_metrics_and_scores() -> None:
    params = BioreactorParams(
        mu_max=0.91705946,
        ks=0.10287902,
        y_xs=0.44978963,
        ki_a=8.63705041,
        acetate_exponent=0.25555363,
        y_as=0.64365073,
        qs_crit=1.178741,
        qa_max=0.75067615,
    )
    result = anomaly_benchmark(params, seed=4)
    assert 0.5 <= result["metrics"]["auroc"] <= 1.0
    assert 0.5 <= result["metrics"]["auprc"] <= 1.0
    assert len(result["scores"]) == result["n_normal"] + result["n_faulty"]
    assert len(result["fault_summary"]) == 6
    assert len(result["roc"]) > 3
