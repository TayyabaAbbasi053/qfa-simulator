import { useState, useEffect } from 'react'

const API = '/api'
const W = 720, H = 480
const R = 34
const SELF_LOOP_R = 22

function circlePositions(n, cx, cy, radius) {
  if (n === 1) return [{ x: cx, y: cy }]
  return Array.from({ length: n }, (_, i) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2
    return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) }
  })
}

function arcPath(x1, y1, x2, y2, bend = 0.15) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
  const dx = x2 - x1, dy = y2 - y1
  const len = Math.sqrt(dx * dx + dy * dy) || 1
  const cx = mx - dy / len * len * bend
  const cy = my + dx / len * len * bend
  return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`
}

function arrowEnd(x1, y1, x2, y2, offset = R + 4) {
  const dx = x2 - x1, dy = y2 - y1
  const len = Math.sqrt(dx * dx + dy * dy) || 1
  return { x: x2 - (dx / len) * offset, y: y2 - (dy / len) * offset }
}

function midQuadratic(x1, y1, x2, y2, bend = 0.15) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
  const dx = x2 - x1, dy = y2 - y1
  const len = Math.sqrt(dx * dx + dy * dy) || 1
  const cx = mx - dy / len * len * bend
  const cy = my + dx / len * len * bend
  return { x: (x1 + 2 * cx + x2) / 4, y: (y1 + 2 * cy + y2) / 4 }
}

function groupEdges(edges) {
  const map = {}
  for (const e of edges) {
    const key = `${e.from}→${e.to}`
    if (!map[key]) map[key] = []
    map[key].push(e)
  }
  return map
}

function StateDiagram({ diagramData, highlightState }) {
  const { states, initial_state, accepting_states, edges } = diagramData
  const n = states.length
  const layoutR = Math.min(W, H) * 0.34
  const positions = circlePositions(n, W / 2, H / 2, layoutR)
  const posMap = Object.fromEntries(states.map((s, i) => [s, positions[i]]))
  const grouped = groupEdges(edges)

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="diagram-svg" style={{ maxWidth: W }}>
      <defs>
        <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L0,6 L8,3 z" fill="#111" />
        </marker>
      </defs>

      {Object.entries(grouped).map(([key, group]) => {
        const [from, to] = key.split('→')
        const p1 = posMap[from], p2 = posMap[to]
        if (!p1 || !p2) return null
        const label = group.map(e => `${e.symbol}:${e.amplitude}`).join(', ')
        const hasReverse = !!grouped[`${to}→${from}`]
        const bend = hasReverse ? 0.28 : 0.15

        if (from === to) {
          const angle = Math.atan2(p1.y - H / 2, p1.x - W / 2)
          const startAngle = angle - 0.6, endAngle = angle + 0.6
          const sx = p1.x + Math.cos(startAngle) * R
          const sy = p1.y + Math.sin(startAngle) * R
          const tx = p1.x + Math.cos(endAngle) * R
          const ty = p1.y + Math.sin(endAngle) * R
          const r = SELF_LOOP_R
          const path = `M ${sx} ${sy} C ${sx + Math.cos(angle)*r*2} ${sy + Math.sin(angle)*r*2}, ${tx + Math.cos(angle)*r*2} ${ty + Math.sin(angle)*r*2}, ${tx} ${ty}`
          const lx = p1.x + Math.cos(angle) * (R + r * 2)
          const ly = p1.y + Math.sin(angle) * (R + r * 2)
          return (
            <g key={key}>
              <path d={path} fill="none" stroke="#111" strokeWidth="1.5" markerEnd="url(#arrow)" />
              <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize="10" fontFamily="var(--mono)" fill="#111">{label}</text>
            </g>
          )
        }

        const { x: ex, y: ey } = arrowEnd(p1.x, p1.y, p2.x, p2.y)
        const midPt = midQuadratic(p1.x, p1.y, p2.x, p2.y, bend)
        const path = arcPath(p1.x, p1.y, ex, ey, bend)
        return (
          <g key={key}>
            <path d={path} fill="none" stroke="#111" strokeWidth="1.5" markerEnd="url(#arrow)" />
            <text x={midPt.x} y={midPt.y - 8} textAnchor="middle" fontSize="10" fontFamily="var(--mono)" fill="#111">{label}</text>
          </g>
        )
      })}

      {initial_state && posMap[initial_state] && (() => {
        const p = posMap[initial_state]
        const angle = Math.atan2(H / 2 - p.y, W / 2 - p.x) + Math.PI
        const ax = p.x + Math.cos(angle) * (R + 28)
        const ay = p.y + Math.sin(angle) * (R + 28)
        const { x: ex, y: ey } = arrowEnd(ax, ay, p.x, p.y, R + 4)
        return (
          <g>
            <line x1={ax} y1={ay} x2={ex} y2={ey} stroke="#111" strokeWidth="1.5" markerEnd="url(#arrow)" />
            <text x={ax} y={ay - 10} textAnchor="middle" fontSize="10" fontFamily="var(--mono)" fill="#555">start</text>
          </g>
        )
      })()}

      {states.map((s, i) => {
        const { x, y } = positions[i]
        const isAccepting = accepting_states.includes(s)
        const isHighlighted = s === highlightState
        return (
          <g key={s}>
            {isAccepting && <circle cx={x} cy={y} r={R + 6} fill="none" stroke="#111" strokeWidth="1.5" />}
            <circle cx={x} cy={y} r={R} fill={isHighlighted ? '#111' : '#fff'} stroke="#111" strokeWidth="1.5" />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="12" fontWeight="700" fontFamily="var(--mono)" fill={isHighlighted ? '#fff' : '#111'}>{s}</text>
          </g>
        )
      })}
    </svg>
  )
}

export default function VisualizeQFA({ qfa }) {
  const [diagramData, setDiagramData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [highlightState, setHighlightState] = useState(null)

  useEffect(() => {
    setLoading(true)
    fetch(`${API}/diagram`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(qfa),
    })
      .then(r => r.json())
      .then(d => { setDiagramData(d); setLoading(false) })
      .catch(() => { setError('Failed to load diagram.'); setLoading(false) })
  }, [qfa])

  if (loading) return <div className="empty-state">Loading diagram…</div>
  if (error) return <div className="alert alert-error">{error}</div>
  if (!diagramData) return null

  return (
    <div>
      <div className="section-header">
        <h2>State Transition Diagram</h2>
        <p>Visual representation of <strong>{qfa.name || 'QFA'}</strong>. Double-circle = accepting state.</p>
      </div>

      <div className="diagram-container mb-16">
        <div className="diagram-controls">
          <span style={{ fontSize: 12, color: 'var(--fg-muted)' }}>
            {diagramData.states.length} states · {diagramData.edges.length} transitions
          </span>
        </div>
        <div style={{ padding: 16 }}>
          <StateDiagram diagramData={diagramData} highlightState={highlightState} />
        </div>
      </div>

      <div className="card mb-16">
        <div className="card-title">Legend</div>
        <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap', fontSize: 12 }}>
          {[
            ['○', 'Non-accepting state'],
            ['◎', 'Accepting state (double circle)'],
            ['→ start', 'Initial state'],
            ['a:0.707', 'symbol : amplitude'],
          ].map(([sym, label]) => (
            <div key={label} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="mono" style={{ fontWeight: 700 }}>{sym}</span>
              <span className="text-muted">{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card mb-16">
        <div className="card-title">States</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {diagramData.states.map(s => (
            <div
              key={s}
              onMouseEnter={() => setHighlightState(s)}
              onMouseLeave={() => setHighlightState(null)}
              style={{
                padding: '8px 16px', border: '1.5px solid',
                borderColor: highlightState === s ? 'var(--fg)' : 'var(--border)',
                background: highlightState === s ? 'var(--fg)' : 'var(--bg)',
                color: highlightState === s ? 'var(--bg)' : 'var(--fg)',
                cursor: 'pointer', transition: 'all 0.15s',
                fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 600, borderRadius: 4
              }}
            >
              {s}
              {s === diagramData.initial_state && <span style={{ fontSize: 10, marginLeft: 6, opacity: 0.6 }}>init</span>}
              {diagramData.accepting_states.includes(s) && <span style={{ fontSize: 10, marginLeft: 6, color: highlightState === s ? 'rgba(255,255,255,0.7)' : 'var(--success)' }}>acc</span>}
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-title">Transitions ({diagramData.edges.length})</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="evo-table">
            <thead>
              <tr>
                <th>From</th><th>Symbol</th><th>To</th><th>Amplitude</th><th>|amp|²</th>
              </tr>
            </thead>
            <tbody>
              {diagramData.edges.map((e, i) => (
                <tr key={i}>
                  <td>{e.from}</td><td>{e.symbol}</td><td>{e.to}</td>
                  <td>{e.amplitude}</td>
                  <td>{(e.magnitude ** 2 * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}