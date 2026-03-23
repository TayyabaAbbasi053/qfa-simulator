import numpy as np
from typing import Dict, List, Any


def parse_complex(s: str) -> complex:
    s = s.strip().replace(" ", "").replace("−", "-")
    if not s or s == "0":
        return complex(0)
    s_j = s.replace("i", "j")
    if s_j == "j":
        return 1j
    if s_j == "-j":
        return -1j
    try:
        return complex(s_j)
    except ValueError:
        raise ValueError(
            f"Cannot parse '{s}' as a complex number. "
            "Valid formats: '1', '-0.5', '0.707i', '0.5+0.5i'"
        )


def validate_transition_matrices(matrices, n):
    errors = {}
    for symbol, rows in matrices.items():
        if len(rows) != n:
            errors[symbol] = f"Expected {n} rows, got {len(rows)}."
            continue
        bad_col = next((i for i, row in enumerate(rows) if len(row) != n), None)
        if bad_col is not None:
            errors[symbol] = f"Row {bad_col} must have {n} elements."
            continue
        try:
            M = np.array(
                [[parse_complex(cell) for cell in row] for row in rows],
                dtype=complex,
            )
        except ValueError as exc:
            errors[symbol] = str(exc)
            continue
        product = M.conj().T @ M
        deviation = float(np.linalg.norm(product - np.eye(n)))
        if not np.allclose(product, np.eye(n), atol=1e-4):
            errors[symbol] = (
                f"Matrix is not unitary (deviation = {deviation:.5f}). "
                "Columns must be orthonormal."
            )
    return errors


def _vec_to_list(psi, states):
    return [
        {
            "state": s,
            "real": float(psi[i].real),
            "imag": float(psi[i].imag),
            "probability": float(abs(psi[i]) ** 2),
        }
        for i, s in enumerate(states)
    ]


def simulate_word(states, initial_state, accepting_states, transitions_raw, word):
    n = len(states)
    state_idx = {s: i for i, s in enumerate(states)}
    transitions = {}
    for sym, rows in transitions_raw.items():
        transitions[sym] = np.array(
            [[parse_complex(cell) for cell in row] for row in rows], dtype=complex
        )
    psi = np.zeros(n, dtype=complex)
    psi[state_idx[initial_state]] = 1.0
    evolution = [
        {"step": 0, "symbol": None, "label": "Initial", "amplitudes": _vec_to_list(psi, states)}
    ]
    for step_num, sym in enumerate(word, start=1):
        if sym not in transitions:
            raise ValueError(f"Symbol '{sym}' is not in the alphabet.")
        psi = transitions[sym] @ psi
        evolution.append({
            "step": step_num,
            "symbol": sym,
            "label": f"After '{sym}'",
            "amplitudes": _vec_to_list(psi, states),
        })
    accept_prob = float(
        sum(abs(psi[state_idx[s]]) ** 2 for s in accepting_states if s in state_idx)
    )
    return {
        "word": word,
        "word_length": len(word),
        "accept_probability": accept_prob,
        "accept_percentage": round(accept_prob * 100, 4),
        "accepted": accept_prob >= 0.5,
        "evolution": evolution,
        "final_amplitudes": _vec_to_list(psi, states),
    }


def extract_diagram_edges(states, alphabet, transitions_raw, threshold=1e-6):
    edges = []
    for sym in alphabet:
        if sym not in transitions_raw:
            continue
        try:
            M = np.array(
                [[parse_complex(cell) for cell in row] for row in transitions_raw[sym]],
                dtype=complex,
            )
        except Exception:
            continue
        for i, s_to in enumerate(states):
            for j, s_from in enumerate(states):
                amp = M[i, j]
                if abs(amp) > threshold:
                    r, im = amp.real, amp.imag
                    if abs(im) < 1e-9:
                        amp_str = f"{r:.4g}"
                    elif abs(r) < 1e-9:
                        amp_str = f"{im:.4g}i"
                    else:
                        sign = "+" if im >= 0 else ""
                        amp_str = f"{r:.3g}{sign}{im:.3g}i"
                    edges.append({
                        "from": s_from,
                        "to": s_to,
                        "symbol": sym,
                        "amplitude": amp_str,
                        "magnitude": float(abs(amp)),
                        "self_loop": s_from == s_to,
                    })
    return edges