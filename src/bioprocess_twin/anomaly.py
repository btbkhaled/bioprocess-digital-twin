"""Synthetic batch-fault benchmark and autoencoder anomaly detector."""

from __future__ import annotations

from typing import Any

import numpy as np
import torch
from scipy.stats import qmc
from sklearn.decomposition import PCA
from sklearn.metrics import average_precision_score, roc_auc_score, roc_curve

from .model import BioreactorParams, simulate_many

VARIABLES = ["X", "S", "A", "P", "DO", "F"]
FAULTS = {
    1: "feed pump drift",
    2: "aeration loss",
    3: "temperature / physiology shift",
    4: "contamination-like growth",
    5: "DO sensor bias",
}
N_TIME = 96


def _sample_design(n: int, seed: int) -> dict[str, np.ndarray]:
    sampler = qmc.LatinHypercube(d=6, scramble=True, seed=seed)
    unit = sampler.random(n)
    return {
        "mu_max": qmc.scale(unit[:, 0:1], [0.78], [1.02]).ravel(),
        "y_xs": qmc.scale(unit[:, 1:2], [0.38], [0.52]).ravel(),
        "kla_ref": qmc.scale(unit[:, 2:3], [700.0], [1600.0]).ravel(),
        "f0": qmc.scale(unit[:, 3:4], [0.00035], [0.0009]).ravel(),
        "mu_set": qmc.scale(unit[:, 4:5], [0.10], [0.22]).ravel(),
        "s0": qmc.scale(unit[:, 5:6], [9.0], [15.0]).ravel(),
    }


def _simulate(design: dict[str, np.ndarray], fault_type: np.ndarray | None = None, fault_start: np.ndarray | None = None) -> dict[str, np.ndarray]:
    params = {
        "mu_max": design["mu_max"],
        "y_xs": design["y_xs"],
        "kla_ref": design["kla_ref"],
    }
    return simulate_many(
        params,
        t_end=48.0,
        dt=0.02,
        profile=2,
        f0=design["f0"],
        mu_set=design["mu_set"],
        t_start=6.0,
        f_max=0.02,
        rpm=700.0,
        vvm=2.0,
        s0=design["s0"],
        fault_type=fault_type,
        fault_start=fault_start,
    )


def _to_tensor(result: dict[str, np.ndarray], rng: np.random.Generator) -> tuple[np.ndarray, list[np.ndarray]]:
    """Resample to 96 points, add measurement noise, return (n, 6, 96)."""

    index = np.linspace(0, result["X"].shape[1] - 1, N_TIME).round().astype(int)
    stack = []
    series = []
    for name in VARIABLES:
        values = result[name][:, index].copy()
        if name == "DO":
            values += rng.normal(0.0, 1.5, size=values.shape)
        elif name == "F":
            values *= 1.0 + rng.normal(0.0, 0.02, size=values.shape)
        else:
            values *= 1.0 + rng.normal(0.0, 0.03, size=values.shape)
        values = np.clip(values, 0.0, None)
        stack.append(values)
        series.append(values)
    return np.stack(stack, axis=1), series


def _train_autoencoder(
    train: np.ndarray,
    validation: np.ndarray,
    *,
    seed: int = 2026,
    epochs: int = 180,
) -> tuple[torch.nn.Module, dict[str, list[float]], int]:
    torch.manual_seed(seed)
    device = torch.device("cpu")
    n_features = train.shape[1]
    model = torch.nn.Sequential(
        torch.nn.Linear(n_features, 128),
        torch.nn.ReLU(),
        torch.nn.Dropout(0.10),
        torch.nn.Linear(128, 32),
        torch.nn.ReLU(),
        torch.nn.Linear(32, 128),
        torch.nn.ReLU(),
        torch.nn.Linear(128, n_features),
    ).to(device)
    optimizer = torch.optim.Adam(model.parameters(), lr=1e-3, weight_decay=1e-4)
    loss_fn = torch.nn.MSELoss()
    x_train = torch.tensor(train, dtype=torch.float32, device=device)
    x_val = torch.tensor(validation, dtype=torch.float32, device=device)
    history: dict[str, list[float]] = {"train": [], "validation": []}
    best_state = {key: value.clone() for key, value in model.state_dict().items()}
    best_val = float("inf")
    best_epoch = 0
    patience = 25
    for epoch in range(epochs):
        model.train()
        permutation = torch.randperm(len(x_train), device=device)
        epoch_loss = 0.0
        for start in range(0, len(x_train), 16):
            batch = x_train[permutation[start : start + 16]]
            optimizer.zero_grad()
            reconstruction = model(batch)
            loss = loss_fn(reconstruction, batch)
            loss.backward()
            optimizer.step()
            epoch_loss += float(loss.item()) * len(batch)
        model.eval()
        with torch.no_grad():
            validation_loss = float(loss_fn(model(x_val), x_val).item())
        history["train"].append(round(epoch_loss / len(x_train), 6))
        history["validation"].append(round(validation_loss, 6))
        if validation_loss < best_val - 1e-7:
            best_val = validation_loss
            best_epoch = epoch
            best_state = {key: value.clone() for key, value in model.state_dict().items()}
        if epoch - best_epoch > patience:
            break
    model.load_state_dict(best_state)
    model.eval()
    return model, history, best_epoch


def _scores(model: torch.nn.Module, data: np.ndarray) -> np.ndarray:
    with torch.no_grad():
        tensor = torch.tensor(data, dtype=torch.float32)
        reconstruction = model(tensor)
        return ((reconstruction - tensor) ** 2).mean(dim=1).numpy()


def _round(value: float, digits: int = 5) -> float:
    return round(float(value), digits)


def anomaly_benchmark(params: BioreactorParams, seed: int = 2026) -> dict[str, Any]:
    rng = np.random.default_rng(seed)
    normal_design = _sample_design(120, seed)
    normal_result = _simulate(normal_design)
    normal_tensor, _ = _to_tensor(normal_result, rng)

    faulty_design = _sample_design(30, seed + 1)
    fault_type = np.repeat(np.arange(1, 6), 6)
    fault_start = rng.uniform(12.0, 30.0, size=len(fault_type))
    faulty_result = _simulate(faulty_design, fault_type=fault_type, fault_start=fault_start)
    faulty_tensor, _faulty_series = _to_tensor(faulty_result, rng)

    # Normalise on training statistics only.
    train_raw = normal_tensor[:80]
    test_normal_raw = normal_tensor[80:100]
    # Normalise each variable over batch and time. Per-time standardisation
    # would explode when a signal is identically zero for long stretches
    # (for example the feed flow before induction).
    mean = train_raw.mean(axis=(0, 2), keepdims=True)
    std = train_raw.std(axis=(0, 2), keepdims=True) + 1e-6
    train = np.clip((train_raw - mean) / std, -10.0, 10.0).reshape(80, -1)
    val = np.clip((normal_tensor[80:96] - mean) / std, -10.0, 10.0).reshape(16, -1)
    test_normal = np.clip((test_normal_raw - mean) / std, -10.0, 10.0).reshape(20, -1)
    test_faulty = np.clip((faulty_tensor - mean) / std, -10.0, 10.0).reshape(len(faulty_tensor), -1)

    model, history, best_epoch = _train_autoencoder(train, val, seed=seed)
    score_normal = _scores(model, test_normal)
    score_faulty = _scores(model, test_faulty)
    labels = np.concatenate([np.zeros(len(score_normal)), np.ones(len(score_faulty))])
    scores = np.concatenate([score_normal, score_faulty])

    # PCA reconstruction baseline.
    pca = PCA(n_components=12, random_state=seed).fit(train)
    pca_normal = np.mean((pca.inverse_transform(pca.transform(test_normal)) - test_normal) ** 2, axis=1)
    pca_faulty = np.mean((pca.inverse_transform(pca.transform(test_faulty)) - test_faulty) ** 2, axis=1)
    pca_scores = np.concatenate([pca_normal, pca_faulty])

    auroc = float(roc_auc_score(labels, scores))
    auprc = float(average_precision_score(labels, scores))
    pca_auroc = float(roc_auc_score(labels, pca_scores))
    fpr, tpr, thresholds = roc_curve(labels, scores)
    # Youden's J threshold.
    best_index = int(np.argmax(tpr - fpr))
    threshold = float(thresholds[best_index])
    predictions = scores >= threshold
    tp = int(np.sum(predictions & (labels == 1)))
    tn = int(np.sum(~predictions & (labels == 0)))
    fp = int(np.sum(predictions & (labels == 0)))
    fn = int(np.sum(~predictions & (labels == 1)))
    sensitivity = tp / max(1, tp + fn)
    specificity = tn / max(1, tn + fp)

    # Per-variable errors for the test set.
    def variable_errors(raw: np.ndarray, scaled: np.ndarray) -> list[list[float]]:
        with torch.no_grad():
            tensor = torch.tensor(scaled, dtype=torch.float32)
            reconstruction = model(tensor).numpy()
        errors = (reconstruction - scaled) ** 2
        errors = errors.reshape(len(raw), len(VARIABLES), N_TIME)
        return np.mean(errors, axis=2).round(4).tolist()

    normal_errors = variable_errors(test_normal_raw, test_normal)
    faulty_errors = variable_errors(faulty_tensor, test_faulty)
    test_labels = ["normal"] * len(score_normal) + [FAULTS[int(item)] for item in fault_type]

    score_rows = []
    for index, (label, fault, score, pca_score) in enumerate(zip(labels, test_labels, scores, pca_scores, strict=True)):
        score_rows.append(
            {
                "id": f"B{index + 1:03d}",
                "label": "faulty" if label else "normal",
                "fault": fault,
                "ae_score": _round(float(score), 5),
                "pca_score": _round(float(pca_score), 5),
            }
        )

    fault_summary = []
    for fault in ["normal", *FAULTS.values()]:
        subset = [row["ae_score"] for row in score_rows if row["fault"] == fault]
        if subset:
            fault_summary.append({"fault": fault, "n": len(subset), "mean_score": _round(float(np.mean(subset)), 5)})

    example_indices = list(range(0, 4)) + list(range(len(score_normal), len(score_normal) + 4))
    examples = []
    for index in example_indices:
        source = test_normal_raw[index] if index < len(score_normal) else faulty_tensor[index - len(score_normal)]
        examples.append(
            {
                "id": f"B{index + 1:03d}",
                "label": "normal" if index < len(score_normal) else "faulty",
                "series": {
                    name: [_round(float(value), 4) for value in source[var_index, ::2]]
                    for var_index, name in enumerate(VARIABLES)
                },
            }
        )

    return {
        "n_normal": len(score_normal),
        "n_faulty": len(score_faulty),
        "n_time": N_TIME,
        "variables": VARIABLES,
        "faults": FAULTS,
        "metrics": {
            "auroc": _round(auroc, 4),
            "auprc": _round(auprc, 4),
            "pca_auroc": _round(pca_auroc, 4),
            "threshold": _round(threshold, 5),
            "sensitivity": _round(sensitivity, 4),
            "specificity": _round(specificity, 4),
            "normal_mean": _round(float(np.mean(score_normal)), 5),
            "faulty_mean": _round(float(np.mean(score_faulty)), 5),
            "normal_p95": _round(float(np.quantile(score_normal, 0.95)), 5),
            "faulty_median": _round(float(np.median(score_faulty)), 5),
        },
        "roc": [
            {"fpr": _round(float(x), 4), "tpr": _round(float(y), 4)}
            for x, y in list(zip(fpr, tpr, strict=True))[:: max(1, len(fpr) // 60)]
        ],
        "scores": score_rows,
        "fault_summary": fault_summary,
        "error_matrix": {
            "normal": normal_errors,
            "faulty": faulty_errors,
            "batches": [row["id"] for row in score_rows],
            "labels": test_labels,
        },
        "examples": examples,
        "training": {
            "epochs": len(history["train"]),
            "best_epoch": int(best_epoch),
            "history": history,
        },
        "model": {
            "architecture": "6 × 96 → 128 → 32 → 128 → 6 × 96 MLP autoencoder",
            "parameters": int(sum(p.numel() for p in model.parameters())),
            "normalisation": "per-feature training mean/std",
            "training_batches": 80,
            "validation_batches": 16,
            "test_normal": 20,
            "test_faulty": 30,
            "status": "synthetic fault benchmark; not a validated industrial monitoring system",
        },
    }
