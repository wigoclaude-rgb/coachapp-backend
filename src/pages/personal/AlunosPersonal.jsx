import { useState, useEffect } from 'react'
import {
  collection, query, where, getDocs, addDoc, doc, updateDoc, setDoc
} from 'firebase/firestore'
import { initializeApp } from 'firebase/app'
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth'
import { db, auth } from '../../firebase'

export default function AlunosPersonal({ perfil }) {
  const [alunos, setAlunos] = useState([])
  const [tela, setTela] = useState('lista') // lista | novo | detalhes
  const [alunoSelecionado, setAlunoSelecionado] = useState(null)
  const [busca, setBusca] = useState('')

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

  const abrirDetalhes = (aluno) => {
    setAlunoSelecionado(aluno)
    setTela('detalhes')
  }

  if (tela === 'novo') {
    return <NovoAluno perfil={perfil} voltar={() => { setTela('lista'); carregarAlunos() }} />
  }

  if (tela === 'detalhes' && alunoSelecionado) {
    return (
      <DetalhesAluno
        perfil={perfil}
        aluno={alunoSelecionado}
        voltar={() => { setTela('lista'); carregarAlunos() }}
      />
    )
  }

  const alunosFiltrados = alunos.filter(a =>
    a.nome?.toLowerCase().includes(busca.toLowerCase())
  )

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '4px' }}>Seus alunos</h2>
      <p className="texto-secundario" style={{ marginBottom: '16px' }}>{alunos.length} aluno(s)</p>

      <input
        className="input"
        placeholder="Buscar aluno..."
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        style={{ marginBottom: '16px' }}
      />

      {alunosFiltrados.map(aluno => (
        <div key={aluno.id} className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{aluno.nome}</h3>
              <p className="texto-secundario">{aluno.email}</p>
              <span className={`badge ${aluno.status === 'bloqueado' ? 'badge-vencido' : 'badge-ok'}`} style={{ marginTop: '6px' }}>
                {aluno.status === 'bloqueado' ? 'Bloqueado' : 'Ativo'}
              </span>
            </div>
            <button className="btn btn-primary btn-small" onClick={() => abrirDetalhes(aluno)}>
              Detalhes
            </button>
          </div>
        </div>
      ))}

      {alunos.length === 0 && (
        <div className="card">
          <p className="texto-secundario">Você ainda não tem alunos. Cadastre o primeiro!</p>
        </div>
      )}

      <button className="btn btn-primary" onClick={() => setTela('novo')}>
        + Novo aluno
      </button>
    </div>
  )
}

/* ============ CADASTRO DE NOVO ALUNO ============ */
function NovoAluno({ perfil, voltar }) {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [nascimento, setNascimento] = useState('')
  const [senhaTemp, setSenhaTemp] = useState('')
  const [frequencia, setFrequencia] = useState('mensal')
  const [diaVencimento, setDiaVencimento] = useState('')
  const [valor, setValor] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  const cadastrar = async () => {
    setErro('')
    if (!nome || !email || !senhaTemp || !valor || !diaVencimento) {
      setErro('Preencha nome, email, senha temporária, valor e dia de vencimento.')
      return
    }
    setEnviando(true)
    try {
      // Cria o login do aluno em uma instância secundária
      // (para não deslogar o personal)
      const appSecundario = initializeApp(auth.app.options, 'secundario-' + Date.now())
      const authSecundario = getAuth(appSecundario)

      const cred = await createUserWithEmailAndPassword(authSecundario, email.trim(), senhaTemp)

      // Perfil do aluno no Firestore
      await setDoc(doc(db, 'users', cred.user.uid), {
        nome: nome.trim(),
        email: email.trim(),
        telefone,
        nascimento,
        role: 'aluno',
        personalId: perfil.id,
        status: 'ativo',
        criadoEm: new Date().toISOString(),
        pagamento: { frequencia, diaVencimento, valor: parseFloat(valor) },
      })

      // Primeira cobrança
      const hoje = new Date()
      let vencimento = new Date(hoje.getFullYear(), hoje.getMonth(), parseInt(diaVencimento))
      if (vencimento < hoje) vencimento.setMonth(vencimento.getMonth() + 1)
      await addDoc(collection(db, 'cobrancas'), {
        alunoId: cred.user.uid,
        personalId: perfil.id,
        valor: parseFloat(valor),
        vencimento: vencimento.toISOString(),
        status: 'pendente',
        criadoEm: new Date().toISOString(),
      })

      alert(`Aluno cadastrado!\n\nPasse para ele:\nEmail: ${email}\nSenha temporária: ${senhaTemp}`)
      voltar()
    } catch (e) {
      if (e.code === 'auth/email-already-in-use') setErro('Este email já está cadastrado.')
      else if (e.code === 'auth/weak-password') setErro('A senha precisa ter no mínimo 6 caracteres.')
      else setErro('Erro ao cadastrar. Verifique os dados.')
    }
    setEnviando(false)
  }

  return (
    <div>
      <button className="btn-link" onClick={voltar} style={{ marginBottom: '20px' }}>← Voltar</button>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '20px' }}>Novo aluno</h2>

      {erro && <div className="erro">{erro}</div>}

      <div className="card">
        <div className="card-titulo">Dados pessoais</div>
        <div className="campo">
          <label className="label">Nome completo</label>
          <input className="input" value={nome} onChange={e => setNome(e.target.value)} />
        </div>
        <div className="campo">
          <label className="label">Email</label>
          <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div className="campo">
          <label className="label">Telefone</label>
          <input className="input" value={telefone} onChange={e => setTelefone(e.target.value)} placeholder="(81) 99999-9999" />
        </div>
        <div className="campo">
          <label className="label">Data de nascimento</label>
          <input className="input" type="date" value={nascimento} onChange={e => setNascimento(e.target.value)} />
        </div>
        <div className="campo">
          <label className="label">Senha temporária (você passa para o aluno)</label>
          <input className="input" value={senhaTemp} onChange={e => setSenhaTemp(e.target.value)} placeholder="Mínimo 6 caracteres" />
        </div>
      </div>

      <div className="card">
        <div className="card-titulo">Pagamento acordado</div>
        <div className="campo">
          <label className="label">Frequência</label>
          <select className="input" value={frequencia} onChange={e => setFrequencia(e.target.value)}>
            <option value="semanal">Semanal</option>
            <option value="quinzenal">Quinzenal</option>
            <option value="mensal">Mensal</option>
          </select>
        </div>
        <div className="campo">
          <label className="label">Dia de vencimento (1 a 28)</label>
          <input className="input" type="number" min="1" max="28" value={diaVencimento} onChange={e => setDiaVencimento(e.target.value)} />
        </div>
        <div className="campo">
          <label className="label">Valor (R$)</label>
          <input className="input" type="number" value={valor} onChange={e => setValor(e.target.value)} placeholder="100.00" />
        </div>
      </div>

      <button className="btn btn-primary" onClick={cadastrar} disabled={enviando}>
        {enviando ? 'Cadastrando...' : 'Cadastrar aluno'}
      </button>
    </div>
  )
}

/* ============ DETALHES DO ALUNO ============ */
function DetalhesAluno({ perfil, aluno, voltar }) {
  const [aba, setAba] = useState('treino') // treino | acompanhamento
  const [treino, setTreino] = useState(null)
  const [execucoes, setExecucoes] = useState([])
  const [editandoTreino, setEditandoTreino] = useState(false)

  useEffect(() => {
    carregar()
  }, [])

  const carregar = async () => {
    // Treino ativo
    const qT = query(
      collection(db, 'treinos'),
      where('alunoId', '==', aluno.id),
      where('ativo', '==', true)
    )
    const snapT = await getDocs(qT)
    setTreino(snapT.empty ? null : { id: snapT.docs[0].id, ...snapT.docs[0].data() })

    // Execuções
    const qE = query(collection(db, 'execucoes'), where('alunoId', '==', aluno.id))
    const snapE = await getDocs(qE)
    const lista = snapE.docs.map(d => ({ id: d.id, ...d.data() }))
    lista.sort((a, b) => new Date(b.data) - new Date(a.data))
    setExecucoes(lista)
  }

  const alternarBloqueio = async () => {
    const novoStatus = aluno.status === 'bloqueado' ? 'ativo' : 'bloqueado'
    await updateDoc(doc(db, 'users', aluno.id), { status: novoStatus })
    aluno.status = novoStatus
    alert(novoStatus === 'bloqueado' ? 'Acesso do aluno bloqueado.' : 'Acesso do aluno liberado.')
    voltar()
  }

  if (editandoTreino) {
    return (
      <EditorTreino
        perfil={perfil}
        aluno={aluno}
        treinoExistente={treino}
        voltar={() => { setEditandoTreino(false); carregar() }}
      />
    )
  }

  return (
    <div>
      <button className="btn-link" onClick={voltar} style={{ marginBottom: '20px' }}>← Voltar</button>

      <h2 style={{ fontSize: '20px', fontWeight: 600 }}>{aluno.nome}</h2>
      <p className="texto-secundario" style={{ marginBottom: '16px' }}>{aluno.email}</p>

      {/* Abas internas */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button
          className={`btn btn-small ${aba === 'treino' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setAba('treino')}
        >
          Treino
        </button>
        <button
          className={`btn btn-small ${aba === 'acompanhamento' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setAba('acompanhamento')}
        >
          Acompanhamento
        </button>
      </div>

      {aba === 'treino' && (
        <div className="card card-destaque">
          <div className="card-titulo">Treino atual</div>
          {treino ? (
            <>
              <p style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px' }}>{treino.nome}</p>
              {treino.exercicios.map((ex, i) => (
                <div key={i} className="lista-item">
                  <div>
                    <p style={{ fontSize: '14px', fontWeight: 600 }}>{ex.nome}</p>
                    <p className="texto-secundario" style={{ fontSize: '12px' }}>
                      {ex.series}×{ex.reps} · {ex.pesoBase}kg · descanso {ex.descanso}s
                    </p>
                  </div>
                </div>
              ))}
              <button className="btn btn-primary" style={{ marginTop: '12px' }} onClick={() => setEditandoTreino(true)}>
                Editar treino
              </button>
            </>
          ) : (
            <>
              <p className="texto-secundario" style={{ marginBottom: '12px' }}>Nenhum treino criado ainda.</p>
              <button className="btn btn-primary" onClick={() => setEditandoTreino(true)}>
                Criar treino
              </button>
            </>
          )}
        </div>
      )}

      {aba === 'acompanhamento' && (
        <div className="card card-destaque">
          <div className="card-titulo">Histórico de execuções</div>
          {execucoes.length === 0 ? (
            <p className="texto-secundario">O aluno ainda não marcou nenhum treino.</p>
          ) : (
            execucoes.slice(0, 15).map(ex => (
              <div key={ex.id} className="lista-item">
                <div>
                  <p style={{ fontSize: '14px', fontWeight: 600 }}>
                    {new Date(ex.data).toLocaleDateString('pt-BR')} · {ex.treinoNome}
                  </p>
                  <p className="texto-secundario" style={{ fontSize: '12px' }}>
                    {ex.exercicios?.map(e => `${e.nome} (${e.series.length} séries, até ${Math.max(...e.series.map(s => s.peso))}kg)`).join(' · ')}
                  </p>
                </div>
                <p className="texto-secundario" style={{ fontSize: '12px' }}>
                  {Math.floor((ex.duracaoSegundos || 0) / 60)}min
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Ações */}
      <div className="card">
        <div className="card-titulo">Ações</div>
        <button
          className={`btn ${aluno.status === 'bloqueado' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={alternarBloqueio}
        >
          {aluno.status === 'bloqueado' ? 'Liberar acesso' : 'Bloquear acesso'}
        </button>
      </div>
    </div>
  )
}

/* ============ EDITOR DE TREINO ============ */
function EditorTreino({ perfil, aluno, treinoExistente, voltar }) {
  const [nome, setNome] = useState(treinoExistente?.nome || 'TREINO A')
  const [exercicios, setExercicios] = useState(
    treinoExistente?.exercicios || [{ nome: '', series: 3, reps: 10, pesoBase: 0, descanso: 60 }]
  )
  const [salvando, setSalvando] = useState(false)

  const atualizarExercicio = (idx, campo, valor) => {
    const novos = [...exercicios]
    novos[idx] = { ...novos[idx], [campo]: valor }
    setExercicios(novos)
  }

  const adicionarExercicio = () => {
    setExercicios([...exercicios, { nome: '', series: 3, reps: 10, pesoBase: 0, descanso: 60 }])
  }

  const removerExercicio = (idx) => {
    setExercicios(exercicios.filter((_, i) => i !== idx))
  }

  const salvar = async () => {
    const validos = exercicios.filter(e => e.nome.trim())
    if (validos.length === 0) {
      alert('Adicione pelo menos um exercício com nome.')
      return
    }
    setSalvando(true)
    try {
      const dados = {
        nome,
        alunoId: aluno.id,
        personalId: perfil.id,
        exercicios: validos.map(e => ({
          nome: e.nome.trim(),
          series: parseInt(e.series) || 3,
          reps: parseInt(e.reps) || 10,
          pesoBase: parseFloat(e.pesoBase) || 0,
          descanso: parseInt(e.descanso) || 60,
        })),
        ativo: true,
        atualizadoEm: new Date().toISOString(),
      }
      if (treinoExistente) {
        await updateDoc(doc(db, 'treinos', treinoExistente.id), dados)
      } else {
        await addDoc(collection(db, 'treinos'), { ...dados, criadoEm: new Date().toISOString() })
      }
      voltar()
    } catch (e) {
      alert('Erro ao salvar treino.')
    }
    setSalvando(false)
  }

  return (
    <div>
      <button className="btn-link" onClick={voltar} style={{ marginBottom: '20px' }}>← Voltar</button>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '20px' }}>
        {treinoExistente ? 'Editar treino' : 'Criar treino'} · {aluno.nome}
      </h2>

      <div className="card">
        <div className="campo">
          <label className="label">Nome do treino</label>
          <input className="input" value={nome} onChange={e => setNome(e.target.value)} placeholder="TREINO A" />
        </div>
      </div>

      {exercicios.map((ex, idx) => (
        <div key={idx} className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span className="card-titulo" style={{ marginBottom: 0 }}>Exercício {idx + 1}</span>
            {exercicios.length > 1 && (
              <button className="btn-link" style={{ color: 'var(--danger)' }} onClick={() => removerExercicio(idx)}>
                Remover
              </button>
            )}
          </div>
          <div className="campo">
            <label className="label">Nome do exercício</label>
            <input className="input" value={ex.nome} onChange={e => atualizarExercicio(idx, 'nome', e.target.value)} placeholder="Supino" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="campo">
              <label className="label">Séries</label>
              <input className="input" type="number" value={ex.series} onChange={e => atualizarExercicio(idx, 'series', e.target.value)} />
            </div>
            <div className="campo">
              <label className="label">Repetições</label>
              <input className="input" type="number" value={ex.reps} onChange={e => atualizarExercicio(idx, 'reps', e.target.value)} />
            </div>
            <div className="campo">
              <label className="label">Peso base (kg)</label>
              <input className="input" type="number" value={ex.pesoBase} onChange={e => atualizarExercicio(idx, 'pesoBase', e.target.value)} />
            </div>
            <div className="campo">
              <label className="label">Descanso (segundos)</label>
              <input className="input" type="number" value={ex.descanso} onChange={e => atualizarExercicio(idx, 'descanso', e.target.value)} />
            </div>
          </div>
        </div>
      ))}

      <button className="btn btn-secondary" onClick={adicionarExercicio} style={{ marginBottom: '12px' }}>
        + Adicionar exercício
      </button>

      <button className="btn btn-primary" onClick={salvar} disabled={salvando}>
        {salvando ? 'Salvando...' : 'Salvar treino'}
      </button>
    </div>
  )
}
