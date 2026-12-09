import { useEffect, useRef, useState } from 'react'
import { judge, offsideLine, secondLastDefender, type Ball, type Player } from './offside'

const W = 105, H = 68
const start: Player[] = [
  { id: 'A1', team: 'att', x: 70, y: 20, label: '9' },
  { id: 'A2', team: 'att', x: 84, y: 34, label: '10' },
  { id: 'A3', team: 'att', x: 62, y: 50, label: '7' },
  { id: 'D1', team: 'def', x: 98, y: 34, label: 'POR' },
  { id: 'D2', team: 'def', x: 80, y: 24, label: '4' },
  { id: 'D3', team: 'def', x: 78, y: 44, label: '5' },
  { id: 'D4', team: 'def', x: 66, y: 34, label: '3' },
]
const startBall: Ball = { x: 60, y: 34 }
const phases = [
  { icon: '⚽', title: 'Pase', hint: 'Se congela el instante del pase' },
  { icon: '🎯', title: 'Balón', hint: 'Seguimiento del balón' },
  { icon: '🦴', title: 'Jugadores', hint: 'Detección de puntos del cuerpo' },
  { icon: '📏', title: 'Línea', hint: 'Reconstrucción de la línea' },
  { icon: '⚖️', title: 'Resultado', hint: 'Decisión del análisis' },
]
const steps = [
  { icon: '📷', title: 'Captura', text: 'Cámaras alrededor del estadio registran a los jugadores' },
  { icon: '🦴', title: 'Cuerpo', text: 'La IA identifica puntos del cuerpo de cada jugador' },
  { icon: '⚽', title: 'Balón', text: 'Detecta el balón y el instante del pase' },
  { icon: '📏', title: 'Posiciones', text: 'Calcula posiciones y reconstruye la línea' },
  { icon: '🧑‍⚖️', title: 'Validación', text: 'Los árbitros confirman o corrigen' },
]
const body: [number, number][] = [[0, -2.5], [0, -1.6], [-1, -1.4], [1, -1.4], [0, -0.1], [-0.7, 1.4], [0.7, 1.4], [-0.9, 2.7], [0.9, 2.7]]
const bones: [number, number][] = [[0, 1], [1, 2], [1, 3], [1, 4], [4, 5], [4, 6], [5, 7], [6, 8]]

export default function App() {
  const [players, setPlayers] = useState<Player[]>(start)
  const [ball, setBall] = useState<Ball>(startBall)
  const [skeleton, setSkeleton] = useState(true)
  const [lines, setLines] = useState(true)
  const [selected, setSelected] = useState<string | null>(null)
  const [dragging, setDragging] = useState<string | null>(null)
  const [stage, setStage] = useState(-1) // -1 en vivo; 0-3 simulando; 4 resultado
  const [playing, setPlaying] = useState(false)
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<string | null>(null)

  const defenders = players.filter(p => p.team === 'def')
  const attackers = players.filter(p => p.team === 'att')
  const line = offsideLine(defenders, ball)
  const last2 = secondLastDefender(defenders)
  const verdicts = judge(attackers, line)
  const advanced = attackers.reduce((a, b) => (b.x > a.x ? b : a))
  const focus = attackers.find(a => a.id === selected) ?? advanced
  const fv = verdicts.find(v => v.id === focus.id)!
  const anyOff = verdicts.some(v => v.offside)
  const busy = stage >= 0 && stage < 4
  const live = !busy
  const showSkel = skeleton && (live || stage >= 2)
  const showLine = lines && (live || stage >= 3)

  useEffect(() => {
    if (!busy || !playing) return
    const t = setTimeout(() => setStage(s => s + 1), 1600)
    return () => clearTimeout(t)
  }, [stage, playing, busy])

  function startSim() { setSelected(null); setStage(0); setPlaying(true) }
  function reset() { setPlayers(start); setBall(startBall); setSelected(null); setStage(-1); setPlaying(false) }
  function toggleSim() { busy ? setPlaying(p => !p) : startSim() }

  function toPitch(e: React.PointerEvent) {
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse())
    return { x: Math.min(W, Math.max(0, pt.x)), y: Math.min(H, Math.max(0, pt.y)) }
  }
  function move(e: React.PointerEvent) {
    if (!drag.current) return
    const p = toPitch(e)
    if (drag.current === 'ball') setBall(p)
    else setPlayers(ps => ps.map(q => (q.id === drag.current ? { ...q, ...p } : q)))
  }
  function grab(id: string) {
    return (e: React.PointerEvent) => {
      if (busy) return
      drag.current = id; setDragging(id); if (id !== 'ball') setSelected(id)
      ;(e.target as Element).setPointerCapture(e.pointerId)
    }
  }
  const release = () => { drag.current = null; setDragging(null) }

  const sel = players.find(p => p.id === (dragging ?? selected))
  const meter = Math.max(-100, Math.min(100, (fv.marginCm / 300) * 100))
  const phaseState = (i: number) => (live ? 'live' : i < stage ? 'done' : i === stage ? 'active' : 'wait')
  const analysisStatus = busy ? (playing ? `Fase ${stage + 1}/5 · ${phases[stage].title}` : 'En pausa') : stage === 4 ? 'Análisis completo' : 'En vivo'

  return (
    <main>
      <header>
        <span className="badge"><i /> VAR · IA</span>
        <h1>Fuera de juego semiautomático</h1>
        <p>Simulador interactivo: mueve a los jugadores, analiza la jugada y mira cómo la IA reconstruye la línea.</p>
      </header>

      <div className="layout">
        <section>
          <div className="pitch">
            <svg ref={svg} viewBox="-3 -3 111 74" onPointerMove={move} onPointerUp={release} onPointerCancel={release}>
              <defs>
                <radialGradient id="light" cx="50%" cy="50%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity=".12" /><stop offset="1" stopColor="#000" stopOpacity=".35" /></radialGradient>
              </defs>
              <rect x="-3" y="-3" width="111" height="74" fill="#0b2a17" />
              {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 10.5} y="0" width="10.5" height={H} fill={i % 2 ? '#1f7a3f' : '#238446'} />)}
              <rect width={W} height={H} fill="url(#light)" />
              <g className="marks">
                <rect width={W} height={H} /><line x1={W / 2} y1="0" x2={W / 2} y2={H} />
                <circle cx={W / 2} cy={H / 2} r="9.15" /><circle cx={W / 2} cy={H / 2} r=".4" className="dot" />
                {[0, 1].map(f => (
                  <g key={f} transform={f ? '' : `translate(${W},0) scale(-1,1)`}>
                    <rect x="88.5" y="13.84" width="16.5" height="40.32" /><rect x="99.5" y="24.84" width="5.5" height="18.32" />
                    <circle cx="94" cy="34" r=".4" className="dot" /><path d="M88.5 26.69 A9.15 9.15 0 0 0 88.5 41.31" />
                    <rect x="105" y="30.34" width="1.6" height="7.32" />
                  </g>
                ))}
              </g>

              {showLine && (
                <g className={stage === 3 ? 'line draw' : 'line'}>
                  <rect x={line - 0.7} y="0" width="1.4" height={H} className="band" />
                  <line x1={line} y1="0" x2={line} y2={H} className="core" />
                  <text x={line - 1.2} y="3.2" textAnchor="end">LÍNEA DE FUERA DE JUEGO</text>
                  <circle cx={last2.x} cy={last2.y} r="3" className="last2" />
                  <text x={last2.x} y={last2.y - 4} textAnchor="middle" className="t2">PENÚLTIMO DEFENSOR</text>
                  <line x1={focus.x} y1={focus.y + 3.4} x2={line} y2={focus.y + 3.4} className={'cmp ' + (fv.offside ? 'bad' : 'ok')} />
                  <text x={(focus.x + line) / 2} y={focus.y + 6.2} textAnchor="middle" className={'cm ' + (fv.offside ? 'bad' : 'ok')}>{Math.abs(fv.marginCm)} cm</text>
                </g>
              )}

              {stage === 0 && <circle cx={ball.x} cy={ball.y} r="1" className="pulse" />}
              {stage >= 1 && busy && <circle cx={ball.x} cy={ball.y} r="1" className="ghost" style={{ transform: `translate(${focus.x - ball.x}px, ${focus.y - ball.y}px)` }} />}

              {players.map(p => {
                const v = verdicts.find(v => v.id === p.id)
                const isSel = p.id === (dragging ?? selected)
                const att = p.team === 'att'
                const cls = ['player', att ? 'att' : 'def', att && (v!.offside ? 'bad' : 'ok'), isSel && 'sel', dragging === p.id && 'drag'].filter(Boolean).join(' ')
                return (
                  <g key={p.id} className={cls} onPointerDown={grab(p.id)}>
                    {showSkel && (
                      <g className="skel">
                        {bones.map(([a, b], i) => <line key={i} x1={p.x + body[a][0]} y1={p.y + body[a][1]} x2={p.x + body[b][0]} y2={p.y + body[b][1]} />)}
                        {body.map(([dx, dy], i) => <circle key={i} cx={p.x + dx} cy={p.y + dy} r=".3" />)}
                      </g>
                    )}
                    {(isSel || (!live && stage >= 2)) && <circle cx={p.x} cy={p.y} r="3" className="track" />}
                    <circle cx={p.x} cy={p.y} r="1.8" className="shirt" />
                    <text x={p.x} y={p.y + 0.75} textAnchor="middle" className="num">{p.label}</text>
                    {isSel && <text x={p.x} y={p.y - 4.3} textAnchor="middle" className="ai">IA · identificando posición</text>}
                  </g>
                )
              })}
              <g className={'ball' + (dragging === 'ball' ? ' drag' : '')} onPointerDown={grab('ball')}>
                <circle cx={ball.x} cy={ball.y} r="2.4" className="hit" />
                <circle cx={ball.x} cy={ball.y} r="1.05" className="b" />
                <circle cx={ball.x} cy={ball.y} r=".4" className="b2" />
              </g>
              {stage === 4 && (
                <g className="result"><rect x="27" y="26" width="51" height="16" rx="2" className={anyOff ? 'bad' : 'ok'} />
                  <text x={W / 2} y="36.2" textAnchor="middle">{anyOff ? 'FUERA DE JUEGO' : 'HABILITADO'}</text></g>
              )}
            </svg>
            <div className="hud">{busy ? phases[stage].hint : sel ? `Jugador ${sel.label} · x ${sel.x.toFixed(1)} m · y ${sel.y.toFixed(1)} m` : 'Arrastra jugadores o el balón · clic en un jugador para seguirlo'}</div>
          </div>

          <div className="controls">
            <button className="primary" onClick={toggleSim}>{busy ? (playing ? '⏸ Pausar' : '▶ Reanudar') : stage === 4 ? '↻ Analizar de nuevo' : '▶ Analizar jugada'}</button>
            <button onClick={reset}>⟲ Reiniciar jugada</button>
            <label className="sw"><input type="checkbox" checked={skeleton} onChange={e => setSkeleton(e.target.checked)} /> Puntos corporales</label>
            <label className="sw"><input type="checkbox" checked={lines} onChange={e => setLines(e.target.checked)} /> Líneas de análisis</label>
            <span className={'rec ' + (busy && playing ? 'on' : '')}><i /> {busy ? (playing ? 'Reproduciendo' : 'Pausado') : 'En vivo'}</span>
          </div>
          <div className="timeline">{phases.map((f, i) => <div key={f.title} className={'ph ' + phaseState(i)}><span>{f.icon}</span>{f.title}</div>)}</div>
        </section>

        <aside>
          <div className="card">
            <h2>Estado de la jugada</h2>
            <div className={'verdict ' + (fv.offside ? 'bad' : 'ok')}><i />{fv.offside ? 'FUERA DE JUEGO' : 'HABILITADO'}</div>
            <p className="row"><b>Jugador analizado</b><span>Delantero {focus.label}</span></p>
            <p className="row"><b>Distancia a la línea</b><span className={fv.offside ? 'bad' : 'ok'}>{fv.offside ? '+' : '−'}{Math.abs(fv.marginCm)} cm</span></p>
            <div className="meter"><em /><u style={{ left: `${50 + meter / 2}%` }} className={fv.offside ? 'bad' : 'ok'} /></div>
            <div className="scale"><small>habilitado</small><small>adelantado</small></div>
            <p className="row"><b>Penúltimo defensor</b><span>{last2.label}</span></p>
          </div>
          <div className="card">
            <h2>Análisis de IA</h2>
            {[['🦴', 'Seguimiento de jugadores', 2], ['📍', 'Puntos corporales', 2], ['🎯', 'Posición del balón', 1], ['📏', 'Reconstrucción de la línea', 3]].map(([ic, t, ph]) => (
              <p key={t as string} className={'ai-row ' + (live ? 'live' : stage > (ph as number) ? 'done' : stage === ph ? 'active' : 'wait')}><span>{ic}</span>{t}<i /></p>
            ))}
          </div>
          <div className="card">
            <h2>Información del sistema</h2>
            <div className="tiles">
              <div><strong>12</strong><small>cámaras (sistema real)</small></div>
              <div><strong>29</strong><small>puntos por jugador (real)</small></div>
              <div><strong>{players.length}+1</strong><small>seguidos en la demo</small></div>
              <div><strong className="st">{analysisStatus}</strong><small>estado del análisis</small></div>
            </div>
          </div>
        </aside>
      </div>

      <section className="how">
        <h2>¿Cómo funciona?</h2>
        <div className="flow">{steps.map((s, i) => (
          <div key={s.title} className={'step ' + (!live && stage >= 0 && i === Math.min(stage, 4) ? 'hot' : '')}>
            <div className="ic">{s.icon}</div><b>{i + 1}. {s.title}</b><p>{s.text}</p>
          </div>))}
        </div>
      </section>
    </main>
  )
}
