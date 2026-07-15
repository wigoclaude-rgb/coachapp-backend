import { useState, useEffect } from 'react'
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore'
import { db } from '../../firebase'

export default function DashboardAluno({ perfil, irPara }) {
  const [execucoesSemana, setExecucoesSemana] = useState([])
  const [treino, setTreino] = useState(null)
  const [ultimaMensagem, setUltimaMensagem] = useState(null)

  const diasSemana = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab', 'Dom']

  useEffect(() => {
    carregarDados()
  }, [])

  const inicioDaSemana = () => {
    const hoje = new Date()
    const dia = hoje.getDay() // 0 = domingo
    const diff = dia === 0 ? 6 : dia - 1 // segunda como início
    const segunda = new Date(hoje)
    segunda.setDate(hoje.getDate() - diff)
    segunda.setHours(0, 0, 0, 0)
    return segunda
  }

  const carregarDados = async () => {
    try {
      // Execuções da semana
      const qExec = query(
        collection(db, 'execucoes'),
        where('alunoId', '==', perfil.id)
      )
      const execSnap = await getDocs(qExec)
      const segunda = inicioDaSemana()
      const daSemana = execSnap.docs
        .map(d => d.data())
        .filter(e => new Date(e.data) >= segunda)
      setExecucoesSemana(daSemana)

      // Treino ativo do aluno
      const qTreino = query(
        collection(db, 'treinos'),
        where('alunoId', '==', perfil.id),
        where('ativo', '==', true)
      )
      const treinoSnap = await getDocs(qTreino)
      if (!treinoSnap.empty) {
        setTreino({ id: treinoSnap.docs[0].id, ...treinoSnap.docs[0].data() })
      }

      // Última mensagem do personal
      const qMsg = query(
        collection(db, 'mensagens'),
        where('conversaId', '==', `${perfil.personalId}_${perfil.id}`),
        orderBy('timestamp', 'desc'),
        limit(1)
      )
      const msgSnap = await getDocs(qMsg)
      if (!msgSnap.empty) {
        setUltimaMensagem(msgSnap.docs[0].data())
      }
    } catch (e) {
      console.error('Erro ao carregar dashboard:', e)
    }
  }

  // Marca os dias da semana em que houve execução
  const diasTreinados = () => {
    const marcados = new Array(7).fill(false)
    execucoesSemana.forEach(e => {
      const d = new Date(e.data)
      const idx = d.getDay() === 0 ? 6 : d.getDay() - 1
      marcados[idx] = true
    })
    return marcados
  }

  const marcados = diasTreinados()
  const totalTreinado = marcados.filter(Boolean).length

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 600 }}>Olá, {perfil.nome?.split(' ')[0]}</h2>
        {treino && <p className="texto-secundario">Sua série: {treino.nome}</p>}
      </div>

      {/* Desempenho da semana */}
      <div className="card card-destaque">
        <div className="card-titulo">Desempenho esta semana</div>
        <div className="semana-grid">
          {diasSemana.map((dia, idx) => (
            <div key={dia}>
              <div className="dia-label">{dia}</div>
              <div className={`dia-check ${marcados[idx] ? 'feito' : ''}`}>
                {marcados[idx] ? '✓' : ''}
              </div>
            </div>
          ))}
        </div>
        <p style={{ fontSize: '14px', fontWeight: 600 }}>
          Treinos realizados: <span className="texto-destaque">{totalTreinado} de 7</span>
        </p>
      </div>

      {/* Treino de hoje */}
      <div className="card card-destaque">
        <div className="card-titulo">Treino de hoje</div>
        {treino ? (
          <>
            <p className="texto-secundario">{new Date().toLocaleDateString('pt-BR', { weekday: 'long' })}</p>
            <p style={{ fontSize: '16px', fontWeight: 600, margin: '4px 0 14px' }}>{treino.nome}</p>
            <button className="btn btn-primary" onClick={() => irPara('treino')}>
              Ver treino completo
            </button>
          </>
        ) : (
          <p className="texto-secundario">Seu personal ainda não criou um treino para você.</p>
        )}
      </div>

      {/* Última mensagem */}
      <div className="card card-destaque">
        <div className="card-titulo">Última mensagem</div>
        {ultimaMensagem ? (
          <div style={{ background: '#F8F8F8', padding: '12px', borderRadius: '8px', marginBottom: '14px' }}>
            <p className="texto-secundario" style={{ marginBottom: '4px' }}>
              {new Date(ultimaMensagem.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </p>
            <p style={{ fontSize: '14px' }}>{ultimaMensagem.texto}</p>
          </div>
        ) : (
          <p className="texto-secundario" style={{ marginBottom: '14px' }}>Nenhuma mensagem ainda.</p>
        )}
        <button className="btn btn-primary" onClick={() => irPara('chat')}>
          Abrir chat
        </button>
      </div>
    </div>
  )
}
