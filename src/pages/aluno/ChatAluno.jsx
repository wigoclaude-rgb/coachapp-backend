import { useState, useEffect, useRef } from 'react'
import { collection, query, where, orderBy, onSnapshot, addDoc } from 'firebase/firestore'
import { db } from '../../firebase'

export default function ChatAluno({ perfil }) {
  const [mensagens, setMensagens] = useState([])
  const [texto, setTexto] = useState('')
  const fimRef = useRef(null)

  const conversaId = `${perfil.personalId}_${perfil.id}`

  useEffect(() => {
    // Escuta mensagens em tempo real
    const q = query(
      collection(db, 'mensagens'),
      where('conversaId', '==', conversaId),
      orderBy('timestamp', 'asc')
    )
    const unsubscribe = onSnapshot(q, (snap) => {
      setMensagens(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    })
    return () => unsubscribe()
  }, [])

  useEffect(() => {
    fimRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensagens])

  const enviar = async () => {
    if (!texto.trim()) return
    const msg = texto.trim()
    setTexto('')
    await addDoc(collection(db, 'mensagens'), {
      conversaId,
      de: perfil.id,
      texto: msg,
      timestamp: new Date().toISOString(),
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 180px)' }}>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '4px' }}>Conversa com seu Personal</h2>
      <p className="texto-secundario" style={{ marginBottom: '16px' }}>Tire dúvidas sobre seu treino</p>

      <div style={{ flex: 1, overflowY: 'auto', marginBottom: '12px' }}>
        {mensagens.length === 0 && (
          <p className="texto-secundario" style={{ textAlign: 'center', marginTop: '40px' }}>
            Nenhuma mensagem ainda. Diga "Olá, professor"!
          </p>
        )}
        {mensagens.map((m) => (
          <div key={m.id} className={`mensagem ${m.de === perfil.id ? 'mensagem-enviada' : 'mensagem-recebida'}`}>
            <p>{m.texto}</p>
            <p className="hora">
              {new Date(m.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        ))}
        <div ref={fimRef} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px' }}>
        <input
          className="input"
          type="text"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && enviar()}
          placeholder="Escreva sua mensagem..."
        />
        <button className="btn btn-primary btn-small" style={{ padding: '12px 20px' }} onClick={enviar}>
          Enviar
        </button>
      </div>
    </div>
  )
}
