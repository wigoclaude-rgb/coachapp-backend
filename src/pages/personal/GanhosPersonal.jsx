import { useState, useEffect } from 'react'
import { collection, query, where, getDocs, doc, updateDoc, addDoc } from 'firebase/firestore'
import { db } from '../../firebase'

export default function GanhosPersonal({ perfil }) {
  const [cobrancas, setCobrancas] = useState([])
  const [alunos, setAlunos] = useState({})

  useEffect(() => {
    carregar()
  }, [])

  const carregar = async () => {
    // Alunos do personal (para mostrar nomes)
    const qA = query(
      collection(db, 'users'),
      where('personalId', '==', perfil.id),
      where('role', '==', 'aluno')
    )
    const snapA = await getDocs(qA)
    const mapa = {}
    snapA.docs.forEach(d => { mapa[d.id] = d.data() })
    setAlunos(mapa)

    // Cobranças
    const qC = query(collection(db, 'cobrancas'), where('personalId', '==', perfil.id))
    const snapC = await getDocs(qC)
    const lista = snapC.docs.map(d => ({ id: d.id, ...d.data() }))
    lista.sort((a, b) => new Date(a.vencimento) - new Date(b.vencimento))
    setCobrancas(lista)
  }

  const hoje = new Date()
  const mesAtual = hoje.getMonth()
  const anoAtual = hoje.getFullYear()

  const pagas = cobrancas.filter(c => c.status === 'pago')
  const pagasMes = pagas.filter(c => {
    const d = new Date(c.vencimento)
    return d.getMonth() === mesAtual && d.getFullYear() === anoAtual
  })
  const receitaMes = pagasMes.reduce((soma, c) => soma + Number(c.valor), 0)

  const diasVencido = (vencimento) => {
    const v = new Date(vencimento); v.setHours(0,0,0,0)
    const h = new Date(); h.setHours(0,0,0,0)
    return Math.round((h - v) / (1000 * 60 * 60 * 24))
  }

  const pendentes = cobrancas.filter(c => c.status === 'pendente' || c.status === 'aguardando_confirmacao')

  const confirmarPagamento = async (cobranca) => {
    await updateDoc(doc(db, 'cobrancas', cobranca.id), {
      status: 'pago',
      pagoEm: new Date().toISOString(),
    })

    // Gera a próxima cobrança conforme a frequência acordada
    const alunoInfo = alunos[cobranca.alunoId]
    const freq = alunoInfo?.pagamento?.frequencia || 'mensal'
    const venc = new Date(cobranca.vencimento)
    if (freq === 'semanal') venc.setDate(venc.getDate() + 7)
    else if (freq === 'quinzenal') venc.setDate(venc.getDate() + 15)
    else venc.setMonth(venc.getMonth() + 1)

    await addDoc(collection(db, 'cobrancas'), {
      alunoId: cobranca.alunoId,
      personalId: perfil.id,
      valor: cobranca.valor,
      vencimento: venc.toISOString(),
      status: 'pendente',
      criadoEm: new Date().toISOString(),
    })

    carregar()
  }

  const bloquearAluno = async (alunoId) => {
    await updateDoc(doc(db, 'users', alunoId), { status: 'bloqueado' })
    alert('Acesso do aluno bloqueado.')
    carregar()
  }

  const desbloquearAluno = async (alunoId) => {
    await updateDoc(doc(db, 'users', alunoId), { status: 'ativo' })
    alert('Acesso do aluno liberado.')
    carregar()
  }

  const alterarVencimento = async (cobranca) => {
    const novaData = prompt('Nova data de vencimento (formato: AAAA-MM-DD):')
    if (!novaData) return
    const nova = new Date(novaData + 'T12:00:00')
    if (isNaN(nova.getTime())) { alert('Data inválida.'); return }
    // Mantém a competência no mesmo mês
    const original = new Date(cobranca.vencimento)
    await updateDoc(doc(db, 'cobrancas', cobranca.id), {
      vencimento: nova.toISOString(),
      competencia: `${original.getFullYear()}-${String(original.getMonth() + 1).padStart(2, '0')}`,
    })
    carregar()
  }

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '20px' }}>Ganhos</h2>

      {/* Resumo do mês */}
      <div className="card card-destaque">
        <div className="card-titulo">Este mês</div>
        <div className="lista-item">
          <p style={{ fontSize: '14px' }}>Receita de alunos</p>
          <p style={{ fontSize: '14px', fontWeight: 700 }}>R$ {receitaMes.toFixed(2).replace('.', ',')}</p>
        </div>
        <div className="lista-item">
          <p style={{ fontSize: '14px' }}>Assinatura do app</p>
          <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--danger)' }}>- R$ 49,90</p>
        </div>
        <div className="lista-item">
          <p style={{ fontSize: '15px', fontWeight: 700 }}>Saldo</p>
          <p className="texto-destaque" style={{ fontSize: '16px' }}>
            R$ {(receitaMes - 49.9).toFixed(2).replace('.', ',')}
          </p>
        </div>
      </div>

      {/* Cobranças pendentes */}
      <div className="card card-destaque">
        <div className="card-titulo">Cobranças pendentes</div>
        {pendentes.length === 0 ? (
          <p className="texto-secundario">Nenhuma cobrança pendente.</p>
        ) : (
          pendentes.map(c => {
            const aluno = alunos[c.alunoId]
            const dias = diasVencido(c.vencimento)
            return (
              <div key={c.id} style={{ borderBottom: '1px solid #EEE', paddingBottom: '14px', marginBottom: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <p style={{ fontSize: '15px', fontWeight: 600 }}>{aluno?.nome || 'Aluno'}</p>
                  {dias > 0 ? (
                    <span className="badge badge-vencido">Vencido há {dias} dia(s)</span>
                  ) : dias >= -2 ? (
                    <span className="badge badge-neutro">Vence em {Math.abs(dias)} dia(s)</span>
                  ) : (
                    <span className="badge badge-ok">No prazo</span>
                  )}
                </div>
                <p className="texto-secundario" style={{ fontSize: '13px' }}>
                  Vencimento: {new Date(c.vencimento).toLocaleDateString('pt-BR')} · R$ {Number(c.valor).toFixed(2).replace('.', ',')}
                </p>
                {c.status === 'aguardando_confirmacao' && (
                  <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--primary)', marginTop: '4px' }}>
                    Aluno informou que pagou. Confirme o recebimento no seu PIX.
                  </p>
                )}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                  <button className="btn btn-primary btn-small" onClick={() => confirmarPagamento(c)}>
                    Confirmar pagamento
                  </button>
                  <button className="btn btn-secondary btn-small" onClick={() => alterarVencimento(c)}>
                    Alterar data
                  </button>
                  {dias >= 2 && aluno?.status !== 'bloqueado' && (
                    <button className="btn btn-secondary btn-small" style={{ color: 'var(--danger)' }} onClick={() => bloquearAluno(c.alunoId)}>
                      Bloquear acesso
                    </button>
                  )}
                  {aluno?.status === 'bloqueado' && (
                    <button className="btn btn-secondary btn-small" onClick={() => desbloquearAluno(c.alunoId)}>
                      Desbloquear
                    </button>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Histórico */}
      <div className="card">
        <div className="card-titulo">Pagamentos confirmados</div>
        {pagas.length === 0 ? (
          <p className="texto-secundario">Nenhum pagamento confirmado ainda.</p>
        ) : (
          pagas.slice(0, 10).map(c => (
            <div key={c.id} className="lista-item">
              <div>
                <p style={{ fontSize: '14px', fontWeight: 600 }}>{alunos[c.alunoId]?.nome || 'Aluno'}</p>
                <p className="texto-secundario" style={{ fontSize: '12px' }}>
                  {new Date(c.vencimento).toLocaleDateString('pt-BR')}
                </p>
              </div>
              <p className="texto-destaque" style={{ fontSize: '14px' }}>
                R$ {Number(c.valor).toFixed(2).replace('.', ',')}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
