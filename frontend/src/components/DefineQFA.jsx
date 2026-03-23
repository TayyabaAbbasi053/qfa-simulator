import { useState } from 'react'

const API = '/api'

function buildEmptyMatrix(n) {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? '1' : '0'))
  )
}

function StepBar({ current }) {
  const steps = ['States & Alphabet', 'Accepting & Initial', 'Transition Matrices', 'Review']
  return (
    <div className="steps mb-24">
      {steps.map((s, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', flex: i < steps.length - 1 ? 1 : 0 }}>
          <div className={`step ${current === i ? 'active' : ''} ${current > i ? 'done' : ''}`}>
            <div className="step-circle">{current > i ? '✓' : i + 1}</div>
            <span className="step-label">{s}</span>
          </div>
          {i < steps.length - 1 && (
            <div className={`step-line ${current > i ? 'done' : ''}`} />
          )}
        </div>
      ))}
    </div>
  )
}

function Step1({ data, setData }) {
  const [stateInput, setStateInput] = useState('')
  const [symInput, setSymInput] = useState('')

  const addState = () => {
    const s = stateInput.trim()
    if (!s || data.states.includes(s)) return
    setData(d => ({ ...d, states: [...d.states, s] }))
    setStateInput('')
  }

  const removeState = (s) => {
    setData(d => ({
      ...d,
      states: d.states.filter(x => x !== s),
      initial_state: d.initial_state === s ? '' : d.initial_state,
      accepting_states: d.accepting_states.filter(x => x !== s),
    }))
  }

  const addSym = () => {
    const s = symInput.trim()
    if (!s || s.length !== 1 || data.alphabet.includes(s)) return
    setData(d => ({ ...d, alphabet: [...d.alphabet, s] }))
    setSymInput('')
  }

  const removeSym = (s) => {
    setData(d => ({ ...d, alphabet: d.alphabet.filter(x => x !== s) }))
  }

  return (
    <div>
      <div className="form-group">
        <label className="form-label">QFA Name (optional)</label>
        <input
          className="form-input"
          style={{ maxWidth: 300 }}
          value={data.name || ''}
          placeholder="e.g. mod-3 counter"
          onChange={e => setData(d => ({ ...d, name: e.target.value }))}
        />
      </div>

      <div className="form-group">
        <label className="form-label">States Q</label>
        <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
          <input
            className="form-input"
            style={{ maxWidth: 160 }}
            value={stateInput}
            placeholder="e.g. q0"
            onChange={e => setStateInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addState()}
          />
          <button className="btn btn-outline btn-sm" onClick={addState}>Add State</button>
        </div>
        <div className="chips-list">
          {data.states.length === 0
            ? <span className="text-muted" style={{ fontSize: 12 }}>No states yet. Add at least 1.</span>
            : data.states.map(s => (
              <span key={s} className="chip">
                {s}
                <span className="chip-remove" onClick={() => removeState(s)}>×</span>
              </span>
            ))
          }
        </div>
        <p className="form-hint">Press Enter or click Add State. Use labels like q0, q1 …</p>
      </div>

      <div className="form-group">
        <label className="form-label">Input Alphabet Σ</label>
        <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
          <input
            className="form-input"
            style={{ maxWidth: 100 }}
            value={symInput}
            placeholder="a"
            maxLength={1}
            onChange={e => setSymInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addSym()}
          />
          <button className="btn btn-outline btn-sm" onClick={addSym}>Add Symbol</button>
        </div>
        <div className="chips-list">
          {data.alphabet.length === 0
            ? <span className="text-muted" style={{ fontSize: 12 }}>No symbols yet.</span>
            : data.alphabet.map(s => (
              <span key={s} className="chip">
                {s}
                <span className="chip-remove" onClick={() => removeSym(s)}>×</span>
              </span>
            ))
          }
        </div>
        <p className="form-hint">Single characters only (a–z, 0–9).</p>
      </div>
    </div>
  )
}

function Step2({ data, setData }) {
  return (
    <div>
      <div className="form-group">
        <label className="form-label">Initial State q₀</label>
        <select
          className="form-input"
          style={{ maxWidth: 200 }}
          value={data.initial_state}
          onChange={e => setData(d => ({ ...d, initial_state: e.target.value }))}
        >
          <option value="">— select —</option>
          {data.states.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <p className="form-hint">The QFA starts in this state with amplitude 1.</p>
      </div>

      <div className="form-group">
        <label className="form-label">Accepting States F ⊆ Q</label>
        <p className="form-hint mb-8">A word is accepted if total probability of ending in these states is ≥ 50%.</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {data.states.map(s => (
            <label key={s} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '8px 12px', border: `1px solid ${data.accepting_states.includes(s) ? 'var(--fg)' : 'var(--border)'}`, borderRadius: 'var(--radius)', userSelect: 'none' }}>
              <input
                type="checkbox"
                checked={data.accepting_states.includes(s)}
                onChange={e => setData(d => ({
                  ...d,
                  accepting_states: e.target.checked
                    ? [...d.accepting_states, s]
                    : d.accepting_states.filter(x => x !== s)
                }))}
                style={{ width: 14, height: 14 }}
              />
              <span className="mono" style={{ fontWeight: 600 }}>{s}</span>
              {data.accepting_states.includes(s) && <span style={{ fontSize: 11, color: 'var(--success)', marginLeft: 'auto' }}>accepting</span>}
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}

function MatrixEditor({ symbol, states, matrix, onChange, error }) {
  const n = states.length
  return (
    <div className="card mb-16">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div>
          <span className="card-title" style={{ marginBottom: 0 }}>U({symbol})</span>
          <span style={{ fontSize: 12, color: 'var(--fg-muted)', marginLeft: 8 }}>matrix for symbol <strong className="mono">'{symbol}'</strong></span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => onChange(buildEmptyMatrix(n))}>Reset to Identity</button>
      </div>
      {error && <div className="alert alert-error mb-16" style={{ fontSize: 12 }}>{error}</div>}
      <p className="form-hint mb-8">Formats: <span className="mono">1</span>, <span className="mono">0.707</span>, <span className="mono">0.5+0.5i</span>, <span className="mono">-0.707i</span></p>
      <div className="matrix-wrapper">
        <div className="matrix-grid" style={{ gridTemplateColumns: `40px ${'auto '.repeat(n).trim()}` }}>
          <div className="matrix-col-label" />
          {states.map(s => <div key={s} className="matrix-col-label">{s}</div>)}
          {states.map((rowState, i) => (
            <>
              <div key={`row-${i}`} className="matrix-row-label">{rowState}</div>
              {states.map((_, j) => (
                <input
                  key={`${i}-${j}`}
                  className={`matrix-cell ${error ? 'error' : ''}`}
                  value={matrix[i]?.[j] ?? '0'}
                  onChange={e => {
                    const newM = matrix.map(r => [...r])
                    newM[i][j] = e.target.value
                    onChange(newM)
                  }}
                  placeholder="0"
                />
              ))}
            </>
          ))}
        </div>
      </div>
    </div>
  )
}

function Step3({ data, setData, matrixErrors }) {
  const n = data.states.length
  const updateMatrix = (sym, newMatrix) => {
    setData(d => ({ ...d, transitions: { ...d.transitions, [sym]: newMatrix } }))
  }
  return (
    <div>
      <div className="alert alert-info mb-24">
        <strong>Transition matrices:</strong> For each symbol, define a <strong>{n}×{n}</strong> unitary matrix.
        Entry U[i][j] = amplitude from state j → state i. Must satisfy U†U = I.
        A permutation matrix (one 1 per row/col) gives classical DFA behaviour.
      </div>
      {data.alphabet.map(sym => (
        <MatrixEditor
          key={sym}
          symbol={sym}
          states={data.states}
          matrix={data.transitions[sym] || buildEmptyMatrix(n)}
          onChange={m => updateMatrix(sym, m)}
          error={matrixErrors[sym]}
        />
      ))}
    </div>
  )
}

function Step4({ data, validationResult }) {
  return (
    <div>
      {validationResult && !validationResult.valid && (
        <div className="alert alert-error mb-16">
          <strong>Validation failed.</strong>
          <ul style={{ marginTop: 8, paddingLeft: 20 }}>
            {Object.entries(validationResult.errors).map(([k, v]) => (
              <li key={k}><strong>{k}</strong>: {v}</li>
            ))}
          </ul>
        </div>
      )}
      {validationResult && validationResult.valid && (
        <div className="alert alert-success mb-16">✓ QFA is valid and all matrices are unitary.</div>
      )}
      <div className="card">
        <div className="card-title">Summary</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <tbody>
            {[
              ['Name', data.name || '—'],
              ['States |Q|', `${data.states.length}: ${data.states.join(', ')}`],
              ['Alphabet Σ', `{${data.alphabet.join(', ')}}`],
              ['Initial State', data.initial_state || '—'],
              ['Accepting States', data.accepting_states.length > 0 ? data.accepting_states.join(', ') : 'none'],
            ].map(([label, val]) => (
              <tr key={label} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '8px 0', fontWeight: 600, color: 'var(--fg-muted)', fontSize: 11, textTransform: 'uppercase', width: 160 }}>{label}</td>
                <td style={{ padding: '8px 0', fontFamily: 'var(--mono)' }}>{val}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function DefineQFA({ existingQfa, onCreated }) {
  const [step, setStep] = useState(0)
  const [data, setData] = useState(() => {
    if (existingQfa && existingQfa.states.length > 0) return existingQfa
    return { name: '', states: [], alphabet: [], initial_state: '', accepting_states: [], transitions: {} }
  })
  const [matrixErrors, setMatrixErrors] = useState({})
  const [validationResult, setValidationResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [stepError, setStepError] = useState('')

  const validateStep = () => {
    if (step === 0) {
      if (data.states.length < 1) return 'Add at least 1 state.'
      if (data.alphabet.length < 1) return 'Add at least 1 alphabet symbol.'
    }
    if (step === 1) {
      if (!data.initial_state) return 'Select an initial state.'
      if (data.accepting_states.length === 0) return 'Select at least one accepting state.'
    }
    return ''
  }

  const ensureMatrices = () => {
    const n = data.states.length
    const t = { ...data.transitions }
    for (const sym of data.alphabet) {
      if (!t[sym] || t[sym].length !== n) t[sym] = buildEmptyMatrix(n)
    }
    setData(d => ({ ...d, transitions: t }))
    return t
  }

  const next = async () => {
    const err = validateStep()
    if (err) { setStepError(err); return }
    setStepError('')
    if (step === 1) ensureMatrices()
    if (step === 2) {
      setLoading(true)
      try {
        const res = await fetch(`${API}/validate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        })
        const result = await res.json()
        const mErr = {}
        for (const [k, v] of Object.entries(result.errors || {})) {
          if (data.alphabet.includes(k)) mErr[k] = v
        }
        setMatrixErrors(mErr)
        if (Object.keys(mErr).length > 0) {
          setStepError('Fix the invalid matrices above before continuing.')
          setLoading(false)
          return
        }
        setValidationResult(result)
      } catch {
        setStepError('Backend unreachable. Make sure the server is running on port 8000.')
        setLoading(false)
        return
      }
      setLoading(false)
    }
    setStep(s => s + 1)
  }

  const finish = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = await res.json()
      setValidationResult(result)
      if (result.valid) onCreated(data)
    } catch {
      setStepError('Backend unreachable.')
    }
    setLoading(false)
  }

  return (
    <div>
      <div className="section-header">
        <h2>Define Your QFA</h2>
        <p>Build your Quantum Finite Automaton step by step.</p>
      </div>
      <StepBar current={step} />
      {stepError && <div className="alert alert-error mb-16">{stepError}</div>}
      {step === 0 && <Step1 data={data} setData={setData} />}
      {step === 1 && <Step2 data={data} setData={setData} />}
      {step === 2 && <Step3 data={data} setData={setData} matrixErrors={matrixErrors} />}
      {step === 3 && <Step4 data={data} validationResult={validationResult} />}
      <div style={{ display: 'flex', gap: 12, marginTop: 32, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
        {step > 0 && (
          <button className="btn btn-outline" onClick={() => { setStep(s => s - 1); setStepError('') }}>← Back</button>
        )}
        {step < 3 && (
          <button className="btn btn-primary" onClick={next} disabled={loading}>
            {loading ? 'Validating…' : 'Continue →'}
          </button>
        )}
        {step === 3 && (
          <button className="btn btn-primary btn-lg" onClick={finish} disabled={loading || (validationResult && !validationResult.valid)}>
            {loading ? 'Creating…' : '✓ Create QFA & Visualize →'}
          </button>
        )}
      </div>
    </div>
  )
}