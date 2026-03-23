import { useState } from 'react'
import DefineQFA from './components/DefineQFA.jsx'
import VisualizeQFA from './components/VisualizeQFA.jsx'
import TestWords from './components/TestWords.jsx'

const TABS = [
  { id: 'define',    label: 'Define QFA',  num: '01', desc: 'Build your automaton' },
  { id: 'visualize', label: 'Visualize',    num: '02', desc: 'State diagram' },
  { id: 'test',      label: 'Test Words',   num: '03', desc: 'Language membership' },
]

const EMPTY_QFA = {
  name: '',
  states: [],
  alphabet: [],
  initial_state: '',
  accepting_states: [],
  transitions: {},
}

export default function App() {
  const [activeTab, setActiveTab] = useState('define')
  const [qfa, setQfa] = useState(EMPTY_QFA)
  const [qfaReady, setQfaReady] = useState(false)

  const handleQfaCreated = (newQfa) => {
    setQfa(newQfa)
    setQfaReady(true)
    setActiveTab('visualize')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <div className="topbar-brand">QFA Simulator Engine</div>
          <div className="topbar-sub">Quantum Finite Automata · Language Recognition</div>
        </div>
        {qfaReady && (
          <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:12, opacity:0.7 }}>
            <span style={{ fontFamily:'var(--mono)', background:'rgba(255,255,255,0.15)', padding:'3px 8px', borderRadius:3 }}>
              {qfa.name || 'Unnamed QFA'}
            </span>
            <span>{qfa.states.length} states · |Σ|={qfa.alphabet.length}</span>
          </div>
        )}
      </header>

      <div className="main-layout">
        <nav className="sidebar">
          {TABS.map((tab) => (
            <div
              key={tab.id}
              className={`sidebar-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => (qfaReady || tab.id === 'define') && setActiveTab(tab.id)}
              style={{ cursor: !qfaReady && tab.id !== 'define' ? 'not-allowed' : 'pointer', opacity: !qfaReady && tab.id !== 'define' ? 0.35 : 1 }}
            >
              <span className="sidebar-num">{tab.num}</span>
              <div>
                <div>{tab.label}</div>
                <div style={{ fontSize: 10, color: 'var(--fg-muted)', fontWeight: 400 }}>{tab.desc}</div>
              </div>
            </div>
          ))}

          <div className="sidebar-divider" />

          {qfaReady && (
            <div
              className="sidebar-item"
              onClick={() => { setQfa(EMPTY_QFA); setQfaReady(false); setActiveTab('define') }}
              style={{ color: '#c00000', opacity: 0.8 }}
            >
              <span className="sidebar-num">↩</span>
              <div style={{ fontSize: 12 }}>Reset QFA</div>
            </div>
          )}
        </nav>

        <main className="content-area">
          {activeTab === 'define' && (
            <DefineQFA existingQfa={qfa} onCreated={handleQfaCreated} />
          )}
          {activeTab === 'visualize' && qfaReady && (
            <VisualizeQFA qfa={qfa} />
          )}
          {activeTab === 'test' && qfaReady && (
            <TestWords qfa={qfa} />
          )}
        </main>
      </div>
    </div>
  )
}