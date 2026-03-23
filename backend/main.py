from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator
from typing import Dict, List, Optional

from qfa_engine import (
    validate_transition_matrices,
    simulate_word,
    extract_diagram_edges,
)

app = FastAPI(title="QFA Simulator Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class QFADefinition(BaseModel):
    name: Optional[str] = "My QFA"
    states: List[str]
    alphabet: List[str]
    initial_state: str
    accepting_states: List[str]
    transitions: Dict[str, List[List[str]]]

    @field_validator("states")
    @classmethod
    def states_not_empty(cls, v):
        if not v:
            raise ValueError("Must define at least one state.")
        return v

    @field_validator("alphabet")
    @classmethod
    def alphabet_not_empty(cls, v):
        if not v:
            raise ValueError("Alphabet cannot be empty.")
        return v


class SimulateRequest(BaseModel):
    qfa: QFADefinition
    word: str


class BatchSimulateRequest(BaseModel):
    qfa: QFADefinition
    words: List[str]


@app.get("/api/health")
def health():
    return {"status": "ok", "engine": "QFA Simulator v1.0"}


@app.post("/api/validate")
def validate_qfa(qfa: QFADefinition):
    errors = {}
    n = len(qfa.states)

    if len(set(qfa.states)) != n:
        errors["states"] = "State names must be unique."

    if len(set(qfa.alphabet)) != len(qfa.alphabet):
        errors["alphabet"] = "Alphabet symbols must be unique."

    if qfa.initial_state not in qfa.states:
        errors["initial_state"] = f"'{qfa.initial_state}' is not in the states list."

    bad_accept = [s for s in qfa.accepting_states if s not in qfa.states]
    if bad_accept:
        errors["accepting_states"] = f"These states are not defined: {bad_accept}"

    missing = [sym for sym in qfa.alphabet if sym not in qfa.transitions]
    if missing:
        errors["transitions_missing"] = f"No transition matrix for: {missing}"

    matrix_errors = validate_transition_matrices(qfa.transitions, n)
    errors.update(matrix_errors)

    return {
        "valid": len(errors) == 0,
        "errors": errors,
        "summary": {
            "num_states": n,
            "alphabet": qfa.alphabet,
            "num_accepting": len(qfa.accepting_states),
            "accepting_states": qfa.accepting_states,
            "initial_state": qfa.initial_state,
        },
    }


@app.post("/api/simulate")
def simulate(req: SimulateRequest):
    qfa = req.qfa
    word = req.word
    invalid = [c for c in word if c not in qfa.alphabet]
    if invalid:
        raise HTTPException(
            status_code=400,
            detail=f"Word contains symbols not in alphabet: {list(set(invalid))}",
        )
    try:
        result = simulate_word(
            states=qfa.states,
            initial_state=qfa.initial_state,
            accepting_states=qfa.accepting_states,
            transitions_raw=qfa.transitions,
            word=word,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return result


@app.post("/api/simulate/batch")
def simulate_batch(req: BatchSimulateRequest):
    qfa = req.qfa
    results = []
    for word in req.words:
        invalid = [c for c in word if c not in qfa.alphabet]
        if invalid:
            results.append({"word": word, "error": f"Invalid symbols: {list(set(invalid))}"})
            continue
        try:
            r = simulate_word(
                states=qfa.states,
                initial_state=qfa.initial_state,
                accepting_states=qfa.accepting_states,
                transitions_raw=qfa.transitions,
                word=word,
            )
            results.append(r)
        except ValueError as exc:
            results.append({"word": word, "error": str(exc)})
    return {"results": results}


@app.post("/api/diagram")
def get_diagram(qfa: QFADefinition):
    edges = extract_diagram_edges(qfa.states, qfa.alphabet, qfa.transitions)
    return {
        "states": qfa.states,
        "initial_state": qfa.initial_state,
        "accepting_states": qfa.accepting_states,
        "alphabet": qfa.alphabet,
        "edges": edges,
    }