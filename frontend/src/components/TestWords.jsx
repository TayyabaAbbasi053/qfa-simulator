import { useState } from 'react'

const API = '/api'

function ProbBar({ pct, accepted }) {
  return (
    <div className="prob-bar-wrapper">
      <div className="prob-bar-label">
        <span style={{ fontSize: 12, color: 'var(--fg-muted)' }}>Acceptance probability</span>
        <span style={{ fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 14 }}>{pct.toFixed(4)}%</span>
      </div>
      <div className="prob-bar-track">
        <div className="prob-bar-fill" style={{ width: `${Math.min(100, pct)}%`, background: accepted ? '#111' : '#ccc' }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--fg-muted)', marginTop: 3 }}>
        <span>0%</span>
        <span style={{ color: accepted ? 'var(--success)' : 'var(--error)', fontWeight: 600 }}>Threshold: 50%</span>
        <span>100%</span>
      </div>
    </div>
  )
}

function EvolutionTable({ evolution, states, accepting_states }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="evo-table">
        <thead>
          <tr>
            <th>Step</th>
            <th>Symbol</th>
            {states.map(s => (
              <th key={s} style={{ color: accepting_states.includes(s) ? 'var(--fg)' : 'var(--fg-muted)' }}>
                {s}{accepting_states.includes(s) ? ' *' : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {evolution.map((step, idx) => (
            <tr key={idx} style={{ background: idx === evolution.length - 1 ? 'var(--surface)' : undefined }}>
              <td style={{ color: 'var(--fg-muted)' }}>{step.step}</td>
              <td>
                {step.symbol
                  ? <span style={{ fontWeight: 700 }}>'{step.symbol}'</span>
                  : <span style={{ color: 'var(--fg-muted)', fontSize: 11 }}>start</span>
                }
              </td>
              {step.amplitudes.map(({ state, real, imag, probability }) => (
                <td key={state}>
                  <div style={{ fontSize: 11 }}>
                    <div style={{ fontWeight: 600 }}>
                      {Math.abs(imag) < 1e-9 ? real.toFixed(4) : `${real.toFixed(3)}${imag >= 0 ? '+' : ''}${imag.toFixed(3)}i`}
                    </div>
                    <div style={{ color: 'var(--fg-muted)' }}>{(probability * 100).toFixed(2)}%</div>
                    <div style={{ marginTop: 2 }}>
                      <span className="prob-mini" style={{ width: Math.max(2, probability * 48) }} />
                    </div>
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ fontSize: 11, color: 'var(--fg-muted)', marginTop: 8 }}>* = accepting state · last row is final measurement</p>
    </div>
  )
}

function ResultCard({ result, qfa }) {
  const [showEvo, setShowEvo] = useState(false)
  return (
    <div className="card" style={{ borderColor: result.accepted ? 'var(--fg)' : 'var(--border)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ flexShrink: 0 }}>
          <div style={{ fontSize: 11, color: 'var(--fg-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Input word</div>
          <div style={{ fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 18 }}>"{result.word || 'ε'}"</div>
          <div style={{ fontSize: 11, color: 'var(--fg-muted)', marginTop: 2 }}>length {result.word_length}</div>
        </div>
        <div style={{ flexShrink: 0, textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: 'var(--fg-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Verdict</div>
          <span className={`result-badge ${result.accepted ? 'accepted' : 'rejected'}`} style={{ fontSize: 13, padding: '6px 14px' }}>
            {result.accepted ? '✓ ACCEPTED' : '✗ REJECTED'}
          </span>
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <ProbBar pct={result.accept_percentage} accepted={result.accepted} />
        </div>
      </div>

      <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {result.final_amplitudes.map(({ state, real, imag, probability }) => {
          const isAccepting = qfa.accepting_states.includes(state)
          return (
            <div key={state} style={{
              padding: '8px 14px', border: `1.5px solid ${isAccepting ? 'var(--fg)' : 'var(--border)'}`,
              borderRadius: 4, fontSize: 12, textAlign: 'center', minWidth: 90,
              background: isAccepting ? '#f8f8f8' : 'transparent'
            }}>
              <div style={{ fontFamily: 'var(--mono)', fontWeight: 700 }}>{state}</div>
              <div style={{ color: 'var(--fg-muted)', fontSize: 11 }}>
                {Math.abs(imag) < 1e-9 ? real.toFixed(4) : `${real.toFixed(3)}+${imag.toFixed(3)}i`}
              </div>
              <div style={{ fontWeight: 600, marginTop: 2 }}>{(probability * 100).toFixed(2)}%</div>
              {isAccepting && <div style={{ fontSize: 10, color: 'var(--success)' }}>accepting</div>}
            </div>
          )
        })}
      </div>

      <div style={{ marginTop: 12 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => setShowEvo(!showEvo)}>
          {showEvo ? '▲ Hide' : '▼ Show'} step-by-step evolution
        </button>
      </div>
      {showEvo && (
        <div style={{ marginTop: 12 }}>
          <EvolutionTable evolution={result.evolution} states={qfa.states} accepting_states={qfa.accepting_states} />
        </div>
      )}
    </div>
  )
}

export default function TestWords({ qfa }) {
  const [word, setWord] = useState('')
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [batchInput, setBatchInput] = useState('')
  const [batchResults, setBatchResults] = useState([])
  const [batchLoading, setBatchLoading] = useState(false)

  const simulate = async (w) => {
    const trimmed = w.trim()
    setError('')
    setLoading(true)
    const invalid = [...trimmed].filter(c => !qfa.alphabet.includes(c))
    if (trimmed.length > 0 && invalid.length > 0) {
      setError(`Word contains symbols not in alphabet {${qfa.alphabet.join(', ')}}: ${[...new Set(invalid)].join(', ')}`)
      setLoading(false)
      return
    }
    try {
      const res = await fetch(`${API}/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qfa, word: trimmed }),
      })
      if (!res.ok) {
        const err = await res.json()
        setError(err.detail || 'Simulation failed')
        setLoading(false)
        return
      }
      const data = await res.json()
      setResult(data)
      setHistory(h => [data, ...h].slice(0, 20))
    } catch {
      setError('Backend unreachable. Make sure the server is running on port 8000.')
    }
    setLoading(false)
  }

  const runBatch = async () => {
    const words = batchInput.split('\n').map(w => w.trim()).filter(Boolean)
    if (!words.length) return
    setBatchLoading(true)
    try {
      const res = await fetch(`${API}/simulate/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qfa, words }),
      })
      const data = await res.json()
      setBatchResults(data.results)
    } catch {
      setError('Batch simulation failed.')
    }
    setBatchLoading(false)
  }

  return (
    <div>
      <div className="section-header">
        <h2>Test Words</h2>
        <p>Check if a word belongs to the language of <strong>{qfa.name || 'QFA'}</strong>. Alphabet: <span className="mono">{'{'}{qfa.alphabet.join(', ')}{'}'}</span></p>
      </div>

      <div className="card mb-16">
        <div className="card-title">Single Word Test</div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <input
              className="form-input"
              style={{ fontFamily: 'var(--mono)', fontSize: 16, letterSpacing: '0.1em' }}
              value={word}
              placeholder={`Enter word over {${qfa.alphabet.join(', ')}} or leave empty for ε`}
              onChange={e => setWord(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && simulate(word)}
            />
            <p className="form-hint mt-4">Press Enter or click Simulate. Leave blank to test the empty word ε.</p>
          </div>
          <button className="btn btn-primary btn-lg" onClick={() => simulate(word)} disabled={loading}>
            {loading ? 'Simulating…' : 'Simulate →'}
          </button>
        </div>
        {error && <div className="alert alert-error mt-16">{error}</div>}
      </div>

      {result && <ResultCard result={result} qfa={qfa} />}

      <div className="card mt-16 mb-16">
        <div className="card-title">Batch Test</div>
        <p style={{ fontSize: 12, color: 'var(--fg-muted)', marginBottom: 12 }}>Enter one word per line.</p>
        <textarea
          className="form-input"
          style={{ fontFamily: 'var(--mono)', fontSize: 13, minHeight: 100, resize: 'vertical' }}
          value={batchInput}
          placeholder={`${qfa.alphabet[0] ?? 'a'}\n${qfa.alphabet[0] ?? 'a'}${qfa.alphabet[0] ?? 'a'}\n${qfa.alphabet[0] ?? 'a'}${qfa.alphabet[0] ?? 'a'}${qfa.alphabet[0] ?? 'a'}`}
          onChange={e => setBatchInput(e.target.value)}
        />
        <div style={{ marginTop: 10 }}>
          <button className="btn btn-outline" onClick={runBatch} disabled={batchLoading}>
            {batchLoading ? 'Running…' : 'Run Batch'}
          </button>
        </div>
        {batchResults.length > 0 && (
          <div style={{ marginTop: 16, overflowX: 'auto' }}>
            <table className="evo-table">
              <thead>
                <tr><th>Word</th><th>Length</th><th>Acceptance %</th><th>Verdict</th></tr>
              </thead>
              <tbody>
                {batchResults.map((r, i) => (
                  <tr key={i} style={{ cursor: 'pointer' }} onClick={() => { if (!r.error) setResult(r) }}>
                    <td><span className="mono" style={{ fontWeight: 700 }}>"{r.word || 'ε'}"</span></td>
                    <td>{r.word_length ?? '—'}</td>
                    <td>
                      {r.error ? <span className="text-error">{r.error}</span> : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 80, height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${r.accept_percentage}%`, background: 'var(--fg)' }} />
                          </div>
                          <span className="mono" style={{ fontSize: 11 }}>{r.accept_percentage?.toFixed(2)}%</span>
                        </div>
                      )}
                    </td>
                    <td>
                      {r.error ? '—' : (
                        <span style={{ fontWeight: 700, color: r.accepted ? 'var(--success)' : 'var(--error)', fontSize: 12 }}>
                          {r.accepted ? '✓ ACCEPT' : '✗ REJECT'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p style={{ fontSize: 11, color: 'var(--fg-muted)', marginTop: 6 }}>Click a row to see its full evolution above.</p>
          </div>
        )}
      </div>

      {history.length > 1 && (
        <div className="card">
          <div className="card-title">Test History ({history.length})</div>
          <div className="history-list">
            {history.map((r, i) => (
              <div key={i} className="history-item" onClick={() => setResult(r)}>
                <span className="history-word">"{r.word || 'ε'}"</span>
                <div style={{ flex: 1, maxWidth: 160 }}>
                  <div style={{ height: 3, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${r.accept_percentage}%`, background: 'var(--fg)' }} />
                  </div>
                </div>
                <span className={`result-badge ${r.accepted ? 'accepted' : 'rejected'}`} style={{ fontSize: 10 }}>
                  {r.accepted ? '✓' : '✗'}
                </span>
                <span className="history-pct mono">{r.accept_percentage.toFixed(2)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}