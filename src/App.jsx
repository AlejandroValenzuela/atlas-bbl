import React, { useState, useEffect, useRef } from 'react'

const API = import.meta.env.VITE_ATLAS_API || ''

function Login({ onLogin }) {
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function entrar() {
    setErr(''); setBusy(true)
    try {
      const r = await fetch(API, {
        method: 'POST', headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ accion: 'login', usuario, clave })
      })
      const d = await r.json()
      if (d.ok && d.token) {
        sessionStorage.setItem('atlas_token', d.token)
        sessionStorage.setItem('atlas_nombre', d.nombre || '')
        onLogin(d.token, d.nombre)
      } else {
        setErr(d.error || 'No se pudo iniciar sesión')
      }
    } catch (e) {
      setErr('Error de conexión. Revisa la red e intenta otra vez.')
    }
    setBusy(false)
  }

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="brand"><span className="brand-name">ATLAS<span className="brand-dot">.</span></span></div>
        <div className="brand-sub">Inteligencia ejecutiva · BBL</div>
        <div className="field">
          <label>Usuario</label>
          <input value={usuario} onChange={e => setUsuario(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && entrar()} autoCapitalize="none" />
        </div>
        <div className="field">
          <label>Clave</label>
          <input type="password" value={clave} onChange={e => setClave(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && entrar()} />
        </div>
        <button className="btn" onClick={entrar} disabled={busy || !usuario || !clave}>
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
        {err && <div className="err">{err}</div>}
      </div>
    </div>
  )
}

const SUGERENCIAS = [
  '¿Cómo viene el pipeline esta semana?',
  '¿Cuál campaña tiene mejor costo por lead?',
  '¿Cuántos leads llevamos sin escalar?',
  '¿Qué proyecto se está consultando más?'
]

function Chat({ nombre, onLogout }) {
  const [mensajes, setMensajes] = useState([
    { role: 'assistant', content: `Hola${nombre ? ', ' + nombre : ''}. Soy ATLAS, pregúntame sobre pipeline, leads, campañas o calidad de atención.` }
  ])
  const [input, setInput] = useState('')
  const [pensando, setPensando] = useState(false)
  const [err, setErr] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [mensajes, pensando])

  async function enviar(texto) {
    const msg = (texto ?? input).trim()
    if (!msg || pensando) return
    setErr('')
    const nuevoHistorial = [...mensajes, { role: 'user', content: msg }]
    setMensajes(nuevoHistorial)
    setInput('')
    setPensando(true)
    try {
      const token = sessionStorage.getItem('atlas_token')
      const r = await fetch(API, {
        method: 'POST', headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ accion: 'pregunta', token, mensaje: msg, historial: nuevoHistorial.slice(-8) })
      })
      const d = await r.json()
      if (d.ok) {
        setMensajes(m => [...m, { role: 'assistant', content: d.respuesta }])
      } else {
        setErr(d.error || 'No se pudo obtener respuesta.')
      }
    } catch (e) {
      setErr('Error de conexión. Revisa la red e intenta otra vez.')
    }
    setPensando(false)
  }

  return (
    <div className="chat-wrap">
      <div className="chat-top">
        <span className="brand-name" style={{fontSize:'22px'}}>ATLAS<span className="brand-dot">.</span></span>
        <button className="logout" onClick={onLogout}>Cerrar sesión</button>
      </div>

      <div className="chat-body">
        {mensajes.map((m, i) => (
          <div key={i} className={`bubble-row ${m.role}`}>
            <div className={`bubble ${m.role}`}>{m.content}</div>
          </div>
        ))}
        {pensando && (
          <div className="bubble-row assistant">
            <div className="bubble assistant pensando">Revisando los datos…</div>
          </div>
        )}
        {err && <div className="err" style={{textAlign:'center', margin:'10px 0'}}>{err}</div>}
        <div ref={bottomRef} />
      </div>

      {mensajes.length < 2 && (
        <div className="sugerencias">
          {SUGERENCIAS.map((s, i) => (
            <button key={i} className="chip" onClick={() => enviar(s)}>{s}</button>
          ))}
        </div>
      )}

      <div className="chat-input-row">
        <input
          placeholder="Preguntale a ATLAS sobre el negocio…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && enviar()}
          disabled={pensando}
        />
        <button className="btn-send" onClick={() => enviar()} disabled={pensando || !input.trim()}>Enviar</button>
      </div>
    </div>
  )
}

export default function App() {
  const [token, setToken] = useState(sessionStorage.getItem('atlas_token'))
  const [nombre, setNombre] = useState(sessionStorage.getItem('atlas_nombre') || '')

  function logout() {
    sessionStorage.clear()
    setToken(null)
  }

  if (!token) return <Login onLogin={(t, n) => { setToken(t); setNombre(n) }} />
  return <Chat nombre={nombre} onLogout={logout} />
}
