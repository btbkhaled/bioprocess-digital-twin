"""Mechanistic model of an aerobic *E. coli* fed-batch bioreactor.

The model is deliberately small enough to audit. It couples
Monod growth, acetate overflow/consumption, a Luedeking-Piret product
module, volume dilution and a quasi-steady oxygen transfer balance.

State variables
---------------
X : biomass (g DW / L)
S : glucose (g / L)
A : acetate (g / L)
P : recombinant product (g / L) -- illustrative module
V : liquid volume (L)
DO : dissolved oxygen (% of saturation) -- algebraic, not integrated

The growth/substrate/acetate block is calibrated against the open
*E. coli* batch data from Millard et al. (2021). The product block is
explicitly illustrative and is not presented as a validated titer.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any

import numpy as np

# Glucose and acetate molar masses (g / mol)
GLUCOSE_MW = 180.156
ACETATE_MW = 60.052


@dataclass
class BioreactorParams:
    """Kinetic and operating parameters.

    Parameters with ``source="literature"`` or ``source="fitted"`` are
    documented in ``docs/parameter_provenance.md``. Product parameters are
    illustrative.
    """

    # Growth and substrate
    mu_max: float = 0.72  # 1/h
    ks: float = 0.08  # g/L
    y_xs: float = 0.42  # g DW / g glucose
    ki_a: float = 4.0  # g/L
    acetate_exponent: float = 1.0  # dimensionless
    ms: float = 0.02  # g glucose / g DW / h

    # Acetate overflow and re-consumption
    y_as: float = 0.18  # g acetate / g glucose above threshold
    qs_crit: float = 0.65  # g glucose / g DW / h
    qa_max: float = 0.25  # g acetate / g DW / h
    ka: float = 0.5  # g/L

    # Maintenance and death
    kd: float = 0.01  # 1/h

    # Oxygen transfer
    y_os: float = 1.05  # g DW / g O2
    mo2: float = 0.02  # g O2 / g DW / h
    c_star: float = 0.21  # mmol O2 / L at 37 C
    kla_ref: float = 1200.0  # 1/h at reference conditions
    rpm_ref: float = 450.0
    vvm_ref: float = 1.0
    kla_rpm_exp: float = 1.5
    kla_vvm_exp: float = 0.5
    kla_min: float = 40.0
    kla_max: float = 3000.0
    do_min: float = 0.0
    do_k: float = 10.0  # % saturation at which growth is half-maximal

    # Illustrative recombinant product module
    alpha: float = 0.015  # g product / g DW
    beta: float = 0.0025  # g product / g DW / h
    kdeg: float = 0.003  # 1/h

    # Feed
    feed_glucose: float = 300.0  # g/L
    v_max: float = 2.5  # L

    extra: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def acetate_g_l(mmol: float | np.ndarray) -> float | np.ndarray:
    return np.asarray(mmol) * ACETATE_MW / 1000.0


def glucose_g_l(mmol: float | np.ndarray) -> float | np.ndarray:
    return np.asarray(mmol) * GLUCOSE_MW / 1000.0


def kla_from_operation(
    rpm: float | np.ndarray,
    vvm: float | np.ndarray,
    p: BioreactorParams,
) -> float | np.ndarray:
    """Empirical volumetric oxygen transfer coefficient.

    A power-law correlation of the form commonly used for stirred tanks
    (Van't Riet, 1979) is used with local reference values. The exponents
    and reference kLa are illustrative for a 2 L bench bioreactor and are
    not a scale-up claim.
    """

    rpm = np.asarray(rpm, dtype=float)
    vvm = np.asarray(vvm, dtype=float)
    value = p.kla_ref * (rpm / p.rpm_ref) ** p.kla_rpm_exp * (vvm / p.vvm_ref) ** p.kla_vvm_exp
    return np.clip(value, p.kla_min, p.kla_max)


def growth_rate(
    S: np.ndarray,
    A: np.ndarray,
    p: BioreactorParams,
    do: np.ndarray | float | None = 100.0,
) -> np.ndarray:
    """Monod growth with acetate inhibition and an oxygen-limitation term.

    ``do=None`` disables the oxygen term, as used for the batch calibration
    where dissolved oxygen was maintained above 20%.
    """

    S = np.maximum(S, 0.0)
    A = np.maximum(A, 0.0)
    inhibition = 1.0 / (1.0 + (A / max(p.ki_a, 1e-9)) ** max(p.acetate_exponent, 1e-6))
    if do is None:
        oxygen = 1.0
    else:
        do_array = np.clip(np.asarray(do, dtype=float), 0.0, 100.0)
        oxygen = do_array / (p.do_k + do_array)
    return p.mu_max * S / (p.ks + S) * inhibition * oxygen


def specific_rates(
    X: np.ndarray,
    S: np.ndarray,
    A: np.ndarray,
    p: BioreactorParams,
    do: np.ndarray | float | None = 100.0,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Return mu, qS, qA_prod, qA_cons (1/h and g/gDW/h)."""

    mu = growth_rate(S, A, p, do)
    q_s = mu / max(p.y_xs, 1e-9) + p.ms
    q_a_prod = p.y_as * np.maximum(0.0, q_s - p.qs_crit)
    q_a_cons = p.qa_max * np.maximum(A, 0.0) / (p.ka + np.maximum(A, 0.0)) * (p.ks / (p.ks + np.maximum(S, 0.0)))
    return mu, q_s, q_a_prod, q_a_cons


def oxygen_uptake(X: np.ndarray, q_s: np.ndarray, p: BioreactorParams) -> np.ndarray:
    """Specific oxygen uptake rate (mmol O2 / g DW / h)."""

    q_o2_g = q_s / max(p.y_os, 1e-9) + p.mo2
    return q_o2_g / 0.032 * 1000.0 / 1000.0  # g O2 -> mol -> mmol, per g DW


def dissolved_oxygen(
    X: np.ndarray,
    q_s: np.ndarray,
    kla: np.ndarray,
    p: BioreactorParams,
) -> np.ndarray:
    """Quasi-steady dissolved oxygen (% saturation)."""

    our = oxygen_uptake(X, q_s, p) * np.maximum(X, 0.0)  # mmol/L/h
    equilibrium = 100.0 * (1.0 - our / np.maximum(kla * p.c_star, 1e-9))
    return np.clip(equilibrium, 0.0, 100.0)


def batch_rhs(t: float, y: np.ndarray, p: BioreactorParams) -> list[float]:
    """Batch ODE right-hand side used for calibration."""

    X, S, A = np.maximum(y, 0.0)
    # The batch calibration data were collected with DO > 20%; use a
    # non-limiting oxygen term so the calibration is not penalised by an
    # arbitrary 100% saturation factor.
    mu, q_s, q_a_prod, q_a_cons = specific_rates(np.array([X]), np.array([S]), np.array([A]), p, None)
    m, qs, qap, qac = float(mu[0]), float(q_s[0]), float(q_a_prod[0]), float(q_a_cons[0])
    return [(m - p.kd) * X, -qs * X, (qap - qac) * X]


def _feed_rate(
    t: float,
    profile: int,
    f0: float,
    mu_set: float,
    t_start: float,
    f_max: float,
    period: float = 2.0,
    duty: float = 0.25,
) -> float:
    if t < t_start:
        return 0.0
    if profile == 0:
        return 0.0
    if profile == 1:
        return min(f0, f_max)
    if profile == 2:
        return min(f0 * np.exp(mu_set * (t - t_start)), f_max)
    if profile == 3:
        return f0 if ((t - t_start) % period) < duty * period else 0.0
    raise ValueError(f"Unknown feed profile: {profile}")


def simulate_fedbatch(
    p: BioreactorParams | None = None,
    *,
    t_end: float = 48.0,
    dt: float = 0.1,
    x0: float = 0.6,
    s0: float = 12.0,
    a0: float = 0.0,
    product0: float = 0.0,
    volume0: float = 1.0,
    profile: int = 2,
    f0: float = 0.008,
    mu_set: float = 0.18,
    t_start: float = 6.0,
    f_max: float = 0.05,
    rpm: float = 450.0,
    vvm: float = 1.0,
    feed_glucose: float | None = None,
    period: float = 2.0,
    duty: float = 0.25,
) -> dict[str, np.ndarray]:
    """Integrate a single fed-batch trajectory with RK4."""

    p = p or BioreactorParams()
    feed_glucose = p.feed_glucose if feed_glucose is None else feed_glucose
    kla = float(kla_from_operation(rpm, vvm, p))
    n = max(2, int(np.ceil(t_end / dt)) + 1)
    t = np.linspace(0.0, t_end, n)
    Y = np.zeros((n, 5), dtype=float)
    Y[0] = [x0, s0, a0, product0, volume0]
    do = np.zeros(n, dtype=float)

    def rhs(ti: float, yi: np.ndarray) -> np.ndarray:
        X, S, A, P, V = np.maximum(yi, 0.0)
        V = max(float(V), 1e-9)
        F = _feed_rate(ti, profile, f0, mu_set, t_start, f_max, period, duty)
        D = F / V
        _mu0, q_s0, _, _ = specific_rates(np.array([X]), np.array([S]), np.array([A]), p, 100.0)
        do_now = float(dissolved_oxygen(np.array([X]), q_s0, np.array([kla]), p)[0])
        mu, q_s, q_a_prod, q_a_cons = specific_rates(np.array([X]), np.array([S]), np.array([A]), p, do_now)
        m, qs, qap, qac = float(mu[0]), float(q_s[0]), float(q_a_prod[0]), float(q_a_cons[0])
        q_p = p.alpha * m + p.beta
        dX = (m - p.kd - D) * X
        dS = -qs * X + D * (feed_glucose - S)
        dA = (qap - qac) * X - D * A
        dP = q_p * X - p.kdeg * P - D * P
        dV = F
        return np.array([dX, dS, dA, dP, dV])

    for i in range(n - 1):
        ti = t[i]
        yi = Y[i]
        k1 = rhs(ti, yi)
        k2 = rhs(ti + dt / 2, yi + dt * k1 / 2)
        k3 = rhs(ti + dt / 2, yi + dt * k2 / 2)
        k4 = rhs(ti + dt, yi + dt * k3)
        Y[i + 1] = np.maximum(yi + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4), 0.0)

    X, S, A, P, V = Y.T
    # Recompute DO and flows on the saved grid for consistent exports.
    _, q_s, _, _ = specific_rates(X, S, A, p)
    do = dissolved_oxygen(X, q_s, np.full(n, kla), p)
    feed = np.array([_feed_rate(float(ti), profile, f0, mu_set, t_start, f_max, period, duty) for ti in t])
    return {
        "t": t,
        "X": X,
        "S": S,
        "A": A,
        "P": P,
        "V": V,
        "DO": do,
        "F": feed,
        "kla": np.full(n, kla),
        "mu": growth_rate(S, A, p),
        "our": oxygen_uptake(X, q_s, p) * X,
    }


def simulate_many(
    params: dict[str, np.ndarray],
    *,
    t_end: float = 48.0,
    dt: float = 0.25,
    profile: int | np.ndarray = 2,
    f0: float | np.ndarray = 0.008,
    mu_set: float | np.ndarray = 0.18,
    t_start: float | np.ndarray = 6.0,
    f_max: float | np.ndarray = 0.05,
    rpm: float | np.ndarray = 450.0,
    vvm: float | np.ndarray = 1.0,
    feed_glucose: float | np.ndarray = 300.0,
    x0: float | np.ndarray = 0.6,
    s0: float | np.ndarray = 12.0,
    a0: float | np.ndarray = 0.0,
    fault_type: np.ndarray | None = None,
    fault_start: np.ndarray | None = None,
) -> dict[str, np.ndarray]:
    """Vectorised RK4 over a batch of parameter sets.

    Returns arrays shaped ``(n_batch, n_time)`` plus final summaries.
    Fault injection is used only by the synthetic anomaly-detection
    benchmark and never by the mechanistic validation.
    """

    keys = list(params)
    n_batch = len(params[keys[0]])
    n_time = max(2, int(np.ceil(t_end / dt)) + 1)
    t = np.linspace(0.0, t_end, n_time)
    Y = np.zeros((n_batch, n_time, 5), dtype=float)
    Y[:, 0, 0] = x0
    Y[:, 0, 1] = s0
    Y[:, 0, 2] = a0
    Y[:, 0, 3] = 0.0
    Y[:, 0, 4] = 1.0

    profile_arr = np.full(n_batch, profile) if np.isscalar(profile) else np.asarray(profile)
    f0_arr = np.full(n_batch, f0, dtype=float) if np.isscalar(f0) else np.asarray(f0, dtype=float)
    mu_set_arr = np.full(n_batch, mu_set, dtype=float) if np.isscalar(mu_set) else np.asarray(mu_set, dtype=float)
    t_start_arr = np.full(n_batch, t_start, dtype=float) if np.isscalar(t_start) else np.asarray(t_start, dtype=float)
    f_max_arr = np.full(n_batch, f_max, dtype=float) if np.isscalar(f_max) else np.asarray(f_max, dtype=float)
    rpm_arr = np.full(n_batch, rpm, dtype=float) if np.isscalar(rpm) else np.asarray(rpm, dtype=float)
    vvm_arr = np.full(n_batch, vvm, dtype=float) if np.isscalar(vvm) else np.asarray(vvm, dtype=float)
    sf_arr = np.full(n_batch, feed_glucose, dtype=float) if np.isscalar(feed_glucose) else np.asarray(feed_glucose, dtype=float)
    x0_arr = np.full(n_batch, x0, dtype=float) if np.isscalar(x0) else np.asarray(x0, dtype=float)
    s0_arr = np.full(n_batch, s0, dtype=float) if np.isscalar(s0) else np.asarray(s0, dtype=float)
    a0_arr = np.full(n_batch, a0, dtype=float) if np.isscalar(a0) else np.asarray(a0, dtype=float)
    Y[:, 0, 0] = x0_arr
    Y[:, 0, 1] = s0_arr
    Y[:, 0, 2] = a0_arr

    # Pack parameters into arrays; missing keys use dataclass defaults.
    defaults = BioreactorParams()
    p_arr = {k: np.asarray(v, dtype=float) for k, v in params.items()}
    for k in [
        "mu_max", "ks", "y_xs", "ki_a", "acetate_exponent", "ms", "y_as", "qs_crit",
        "qa_max", "ka", "kd", "y_os", "mo2", "c_star", "do_k", "kla_ref", "kla_rpm_exp",
        "kla_vvm_exp", "kla_min", "kla_max", "alpha", "beta", "kdeg", "feed_glucose",
    ]:
        if k not in p_arr:
            p_arr[k] = np.full(n_batch, float(getattr(defaults, k)))

    kla = np.clip(
        p_arr["kla_ref"] * (rpm_arr / defaults.rpm_ref) ** p_arr["kla_rpm_exp"] * (vvm_arr / defaults.vvm_ref) ** p_arr["kla_vvm_exp"],
        p_arr["kla_min"],
        p_arr["kla_max"],
    )
    fault_type_arr = np.zeros(n_batch, dtype=int) if fault_type is None else np.asarray(fault_type, dtype=int)
    fault_start_arr = np.full(n_batch, 1e9, dtype=float) if fault_start is None else np.asarray(fault_start, dtype=float)

    def feed_vec(ti: float) -> np.ndarray:
        active = ti >= t_start_arr
        f = np.zeros(n_batch, dtype=float)
        const = active & (profile_arr == 1)
        expo = active & (profile_arr == 2)
        pulse = active & (profile_arr == 3)
        f[const] = np.minimum(f0_arr[const], f_max_arr[const])
        f[expo] = np.minimum(f0_arr[expo] * np.exp(mu_set_arr[expo] * (ti - t_start_arr[expo])), f_max_arr[expo])
        if np.any(pulse):
            f[pulse] = np.where(((ti - t_start_arr[pulse]) % 2.0) < 0.5, f0_arr[pulse], 0.0)
        # fault 1: feed pump drift
        drift = (fault_type_arr == 1) & (ti >= fault_start_arr)
        f[drift] *= 1.5
        return f

    def rhs_vec(ti: float, yi: np.ndarray) -> np.ndarray:
        X = np.maximum(yi[:, 0], 0.0)
        S = np.maximum(yi[:, 1], 0.0)
        A = np.maximum(yi[:, 2], 0.0)
        P = np.maximum(yi[:, 3], 0.0)
        V = np.maximum(yi[:, 4], 1e-9)
        F = feed_vec(ti)
        D = F / V
        mu0 = p_arr["mu_max"] * S / (p_arr["ks"] + S) / (1.0 + (A / np.maximum(p_arr["ki_a"], 1e-9)) ** np.maximum(p_arr["acetate_exponent"], 1e-6))
        q_s0 = mu0 / np.maximum(p_arr["y_xs"], 1e-9) + p_arr["ms"]
        q_o2_0 = (q_s0 / np.maximum(p_arr["y_os"], 1e-9) + p_arr["mo2"]) / 32.0 * 1000.0
        do_now = np.clip(100.0 * (1.0 - q_o2_0 * X / np.maximum(kla * p_arr["c_star"], 1e-9)), 0.0, 100.0)
        mu = mu0 * do_now / (p_arr["do_k"] + do_now)
        # fault 3: temperature / physiology shift
        mu = np.where((fault_type_arr == 3) & (ti >= fault_start_arr), mu * 0.72, mu)
        q_s = mu / np.maximum(p_arr["y_xs"], 1e-9) + p_arr["ms"]
        q_a_prod = p_arr["y_as"] * np.maximum(0.0, q_s - p_arr["qs_crit"])
        q_a_cons = p_arr["qa_max"] * A / (p_arr["ka"] + A) * (p_arr["ks"] / (p_arr["ks"] + S))
        q_p = p_arr["alpha"] * mu + p_arr["beta"]
        dX = (mu - p_arr["kd"] - D) * X
        # fault 4: contamination-like extra biomass
        dX = np.where((fault_type_arr == 4) & (ti >= fault_start_arr), dX + 0.018 * X, dX)
        dS = -q_s * X + D * (sf_arr - S)
        dA = (q_a_prod - q_a_cons) * X - D * A
        dP = q_p * X - p_arr["kdeg"] * P - D * P
        dV = F
        return np.column_stack([dX, dS, dA, dP, dV])

    for i in range(n_time - 1):
        ti = t[i]
        yi = Y[:, i, :]
        k1 = rhs_vec(ti, yi)
        k2 = rhs_vec(ti + dt / 2, yi + dt * k1 / 2)
        k3 = rhs_vec(ti + dt / 2, yi + dt * k2 / 2)
        k4 = rhs_vec(ti + dt, yi + dt * k3)
        Y[:, i + 1, :] = np.maximum(yi + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4), 0.0)

    X = Y[:, :, 0]
    S = Y[:, :, 1]
    A = Y[:, :, 2]
    P = Y[:, :, 3]
    V = Y[:, :, 4]
    mu0 = (
        p_arr["mu_max"][:, None]
        * S
        / (p_arr["ks"][:, None] + S)
        / (1.0 + (A / np.maximum(p_arr["ki_a"][:, None], 1e-9)) ** np.maximum(p_arr["acetate_exponent"][:, None], 1e-6))
    )
    q_s0 = mu0 / np.maximum(p_arr["y_xs"][:, None], 1e-9) + p_arr["ms"][:, None]
    q_o2_0 = (q_s0 / np.maximum(p_arr["y_os"][:, None], 1e-9) + p_arr["mo2"][:, None]) / 32.0 * 1000.0
    do_guess = np.clip(100.0 * (1.0 - q_o2_0 * X / np.maximum(kla[:, None] * p_arr["c_star"][:, None], 1e-9)), 0.0, 100.0)
    mu = mu0 * do_guess / (p_arr["do_k"][:, None] + do_guess)
    q_s = mu / np.maximum(p_arr["y_xs"][:, None], 1e-9) + p_arr["ms"][:, None]
    q_o2 = (q_s / np.maximum(p_arr["y_os"][:, None], 1e-9) + p_arr["mo2"][:, None]) / 32.0 * 1000.0  # mmol O2/gDW/h
    our = q_o2 * X
    do = np.clip(100.0 * (1.0 - our / np.maximum(kla[:, None] * p_arr["c_star"][:, None], 1e-9)), 0.0, 100.0)
    # fault 2: aeration loss
    do = np.where(
        (fault_type_arr[:, None] == 2) & (t[None, :] >= fault_start_arr[:, None]),
        np.clip(do * 0.45, 0.0, 100.0),
        do,
    )
    # fault 5: dissolved-oxygen sensor bias
    do = np.where(
        (fault_type_arr[:, None] == 5) & (t[None, :] >= fault_start_arr[:, None]),
        np.clip(do - 18.0, 0.0, 100.0),
        do,
    )
    feed = np.array([feed_vec(float(ti)) for ti in t]).T

    return {
        "t": t,
        "X": X,
        "S": S,
        "A": A,
        "P": P,
        "V": V,
        "DO": do,
        "F": feed,
        "kla": kla,
        "mu": mu,
        "our": our,
        "final": {
            "X": X[:, -1],
            "S": S[:, -1],
            "A": A[:, -1],
            "P": P[:, -1],
            "V": V[:, -1],
            "DO_min": do.min(axis=1),
            "A_max": A.max(axis=1),
            "titer": P[:, -1],
            "productivity": P[:, -1] / t_end,
        },
    }
