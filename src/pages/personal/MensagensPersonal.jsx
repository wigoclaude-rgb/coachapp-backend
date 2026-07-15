import { useState, useEffect, useRef } from 'react'
import { collection, query, where, getDocs, orderBy, onSnapshot, addDoc } from 'firebase/firestore'
import { db } from '../../firebase'

export default function MensagensPersonal({ perfil }) {
  const [alunos, setAlunos] = useState([])
  const [alunoAtivo, setAlunoAtivo] = useState(null)

  useEffect(() => {
    carregarAlunos()
  }, [])

  const carregarAlunos = async () => {
    const q = query(
      collection(db, 'users'),
      where('personalId', '==', perfil.id),
      where('role', '==', 'aluno')
    )
    const snap = await getDocs(q)
    setAlunos(snap.docs.map(d => ({ id: d.id, ...d.data() })))
  }

  if (alunoAtivo) {
    return (
      <ChatIndividual
        perfil={perfil}
        aluno={alunoAtivo}
        voltar={() => setAlunoAtivo(null)}
      />
    )
  }

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '20px' }}>Mensagens</h2>

      {alunos.length === 0 && (
        <div className="card">
          <p className="texto-secundario">Cadastre alunos para começar a conversar.</p>
        </div>
      )}

      {alunos.map(aluno => (
        <div
          key={aluno.id}
          className="card"
          style={{ cursor: 'pointer' }}
          onClick={() => setAlunoAtivo(aluno)}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '15px', fontWeight: 600 }}>{aluno.nome}</p>
              <p className="texto-secundario" style={{ fontSize: '13px' }}>Toque para abrir a conversa</p>
            </div>
            <span style={{ color: 'var(--text-light)' }}>›</span>
          </div>
        </div>
      ))}
    </div>
  )
}

function ChatIndividual({ perfil, aluno, voltar }) {
  const [mensagens, setMensagens] = useState([])
  const [texto, setTexto] = useState('')
  const fimRef = useRef(null)

  const conversaId = `${perfil.id}_${aluno.id}`

  useEffect(() => {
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
      <button className="btn-link" onClick={voltar} style={{ alignSelf: 'flex-start', marginBottom: '12px' }}>
        ← Voltar
      </button>
      <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>{aluno.nome}</h2>

      <div style={{ flex: 1, overflowY: 'auto', marginBottom: '12px' }}>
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
