import { useState, useEffect, useRef } from 'react'
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore'
import { db } from '../../firebase'

// Formata segundos em MM:SS
const fmt = (s) => {
  const m = Math.floor(s / 60).toString().padStart(2, '0')
  const seg = (s % 60).toString().padStart(2, '0')
  return `${m}:${seg}`
}

export default function TreinoAluno({ perfil, voltar }) {
  const [treino, setTreino] = useState(null)
  const [exercicioAtivo, setExercicioAtivo] = useState(null)
  const [seriesFeitas, setSeriesFeitas] = useState({}) // { exercicioIdx: [{peso, reps}] }
  const [tempoTreino, setTempoTreino] = useState(0)
  const [treinoIniciado, setTreinoIniciado] = useState(false)
  const [descansando, setDescansando] = useState(false)
  const [tempoDescanso, setTempoDescanso] = useState(0)
  const [pesoInput, setPesoInput] = useState('')
  const [repsInput, setRepsInput] = useState('')
  const [salvo, setSalvo] = useState(false)
  const intervalRef = useRef(null)
  const descansoRef = useRef(null)

  useEffect(() => {
    carregarTreino()
    return () => {
      clearInterval(intervalRef.current)
      clearInterval(descansoRef.current)
    }
  }, [])

  // Cronômetro total do treino
  useEffect(() => {
    if (treinoIniciado) {
      intervalRef.current = setInterval(() => setTempoTreino(t => t + 1), 1000)
    }
    return () => clearInterval(intervalRef.current)
  }, [treinoIniciado])

  // Cronômetro regressivo de descanso
  useEffect(() => {
    if (descansando && tempoDescanso > 0) {
      descansoRef.current = setInterval(() => {
        setTempoDescanso(t => {
          if (t <= 1) {
            clearInterval(descansoRef.current)
            setDescansando(false)
            return 0
          }
          return t - 1
        })
      }, 1000)
    }
    return () => clearInterval(descansoRef.current)
  }, [descansando])

  const carregarTreino = async () => {
    const q = query(
      collection(db, 'treinos'),
      where('alunoId', '==', perfil.id),
      where('ativo', '==', true)
    )
    const snap = await getDocs(q)
    if (!snap.empty) {
      setTreino({ id: snap.docs[0].id, ...snap.docs[0].data() })
    }
  }

  const iniciarExercicio = (idx) => {
    setExercicioAtivo(idx)
    setSalvo(false)
    if (!treinoIniciado) setTreinoIniciado(true)
    const ex = treino.exercicios[idx]
    const feitas = seriesFeitas[idx] || []
    // Peso mínimo: peso base ou último peso usado (nunca diminui)
    const ultimoPeso = feitas.length > 0 ? feitas[feitas.length - 1].peso : ex.pesoBase
    setPesoInput(String(ultimoPeso))
    setRepsInput(String(ex.reps))
  }

  const marcarSerie = () => {
    const idx = exercicioAtivo
    const ex = treino.exercicios[idx]
    const feitas = seriesFeitas[idx] || []
    const pesoMinimo = feitas.length > 0 ? feitas[feitas.length - 1].peso : ex.pesoBase
    const peso = parseFloat(pesoInput)
    const reps = parseInt(repsInput)

    // REGRA: peso nunca diminui
    if (isNaN(peso) || peso < pesoMinimo) {
      alert(`O peso não pode ser menor que ${pesoMinimo} kg. Só o seu personal pode reduzir a carga.`)
      setPesoInput(String(pesoMinimo))
      return
    }
    if (isNaN(reps) || reps < 1) {
      alert('Informe as repetições feitas.')
      return
    }

    const novasFeitas = [...feitas, { peso, reps, tempo: tempoTreino }]
    setSeriesFeitas({ ...seriesFeitas, [idx]: novasFeitas })
    setPesoInput(String(peso))

    // Se ainda tem séries, inicia o descanso
    if (novasFeitas.length < ex.series) {
      setTempoDescanso(ex.descanso || 60)
      setDescansando(true)
    }
  }

  const pularDescanso = () => {
    clearInterval(descansoRef.current)
    setDescansando(false)
    setTempoDescanso(0)
  }

  const salvarExecucao = async () => {
    try {
      const exerciciosSalvos = Object.entries(seriesFeitas).map(([idx, series]) => ({
        nome: treino.exercicios[idx].nome,
        series,
      }))
      await addDoc(collection(db, 'execucoes'), {
        alunoId: perfil.id,
        personalId: perfil.personalId,
        treinoId: treino.id,
        treinoNome: treino.nome,
        exercicios: exerciciosSalvos,
        duracaoSegundos: tempoTreino,
        data: new Date().toISOString(),
      })
      setSalvo(true)
      setTreinoIniciado(false)
      clearInterval(intervalRef.current)
    } catch (e) {
      alert('Erro ao salvar. Tente novamente.')
    }
  }

  if (!treino) {
    return (
      <div>
        <button className="btn-link" onClick={voltar} style={{ marginBottom: '20px' }}>← Voltar</button>
        <div className="card">
          <p className="texto-secundario">Seu personal ainda não criou um treino para você.</p>
        </div>
      </div>
    )
  }

  if (salvo) {
    return (
      <div>
        <div className="card card-destaque" style={{ textAlign: 'center', padding: '32px 20px' }}>
          <p style={{ fontSize: '18px', fontWeight: 700, color: 'var(--primary)', marginBottom: '8px' }}>
            Treino salvo
          </p>
          <p className="texto-secundario">Duração total: {fmt(tempoTreino)}</p>
          <button className="btn btn-primary" style={{ marginTop: '20px' }} onClick={voltar}>
            Voltar ao início
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <button className="btn-link" onClick={voltar} style={{ marginBottom: '20px' }}>← Voltar</button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 600 }}>{treino.nome}</h2>
          <p className="texto-secundario">{new Date().toLocaleDateString('pt-BR', { weekday: 'long' })}</p>
        </div>
        {treinoIniciado && (
          <div style={{ textAlign: 'right' }}>
            <p className="texto-secundario" style={{ fontSize: '11px' }}>TEMPO DE TREINO</p>
            <p className="texto-destaque" style={{ fontSize: '20px', fontVariantNumeric: 'tabular-nums' }}>{fmt(tempoTreino)}</p>
          </div>
        )}
      </div>

      {/* Lista de exercícios */}
      {treino.exercicios.map((ex, idx) => {
        const feitas = seriesFeitas[idx] || []
        const concluido = feitas.length >= ex.series
        const ativo = exercicioAtivo === idx

        return (
          <div key={idx} className={`card ${ativo ? 'card-destaque' : ''}`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{ex.nome}</h3>
                <p className="texto-secundario">{ex.series} séries × {ex.reps} repetições</p>
                <p className="texto-secundario">Peso base: {ex.pesoBase} kg | Descanso: {ex.descanso || 60}s</p>
                {feitas.length > 0 && (
                  <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--primary)', marginTop: '4px' }}>
                    {feitas.length} de {ex.series} séries feitas
                  </p>
                )}
              </div>
              {concluido ? (
                <span className="badge badge-ok">Concluído</span>
              ) : (
                !ativo && (
                  <button className="btn btn-primary btn-small" onClick={() => iniciarExercicio(idx)}>
                    {feitas.length > 0 ? 'Continuar' : 'Iniciar'}
                  </button>
                )
              )}
            </div>

            {/* Painel de marcação do exercício ativo */}
            {ativo && !concluido && (
              <div style={{ marginTop: '16px', borderTop: '1px solid #EEE', paddingTop: '16px' }}>
                {descansando ? (
                  <div className="cronometro-descanso">
                    <p className="texto-secundario" style={{ marginBottom: '8px' }}>DESCANSO (definido pelo seu personal)</p>
                    <p className="cronometro">{fmt(tempoDescanso)}</p>
                    <button className="btn-link" style={{ marginTop: '12px' }} onClick={pularDescanso}>
                      Pular descanso e iniciar próxima série
                    </button>
                  </div>
                ) : (
                  <>
                    <p style={{ fontSize: '14px', fontWeight: 700, marginBottom: '12px' }}>
                      Série {feitas.length + 1} de {ex.series}
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                      <div>
                        <label className="label">Peso (kg)</label>
                        <input
                          className="input"
                          type="number"
                          value={pesoInput}
                          onChange={(e) => setPesoInput(e.target.value)}
                        />
                        <p className="texto-secundario" style={{ fontSize: '11px', marginTop: '4px' }}>
                          Mínimo: {feitas.length > 0 ? feitas[feitas.length - 1].peso : ex.pesoBase} kg
                        </p>
                      </div>
                      <div>
                        <label className="label">Repetições</label>
                        <input
                          className="input"
                          type="number"
                          value={repsInput}
                          onChange={(e) => setRepsInput(e.target.value)}
                        />
                      </div>
                    </div>
                    <button className="btn btn-primary" onClick={marcarSerie}>
                      Marcar série como feita
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )
      })}

      {/* Salvar treino completo */}
      {Object.keys(seriesFeitas).length > 0 && !descansando && (
        <button className="btn btn-primary" style={{ marginTop: '8px' }} onClick={salvarExecucao}>
          Finalizar e salvar treino
        </button>
      )}
    </div>
  )
}
