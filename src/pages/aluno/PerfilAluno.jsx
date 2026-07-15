import { useState, useEffect } from 'react'
import { collection, query, where, getDocs, doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase'

export default function PerfilAluno({ perfil, sair }) {
  const [cobrancas, setCobrancas] = useState([])
  const [chavePix, setChavePix] = useState('')
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    carregar()
  }, [])

  const carregar = async () => {
    // Cobranças do aluno
    const q = query(collection(db, 'cobrancas'), where('alunoId', '==', perfil.id))
    const snap = await getDocs(q)
    const lista = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    lista.sort((a, b) => new Date(b.vencimento) - new Date(a.vencimento))
    setCobrancas(lista)

    // Chave PIX do personal
    if (perfil.personalId) {
      const personalDoc = await getDoc(doc(db, 'users', perfil.personalId))
      if (personalDoc.exists()) {
        setChavePix(personalDoc.data().chavePix || '')
      }
    }
  }

  const proximaCobranca = cobrancas.find(c => c.status === 'pendente')
  const historico = cobrancas.filter(c => c.status === 'pago')

  const diasParaVencer = (vencimento) => {
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)
    const venc = new Date(vencimento)
    venc.setHours(0, 0, 0, 0)
    return Math.round((venc - hoje) / (1000 * 60 * 60 * 24))
  }

  const copiarPix = async () => {
    try {
      await navigator.clipboard.writeText(chavePix)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      alert(`Chave PIX: ${chavePix}`)
    }
  }

  const marcarComoPago = async (cobrancaId) => {
    // Aluno informa que pagou; o personal confirma depois
    await updateDoc(doc(db, 'cobrancas', cobrancaId), {
      status: 'aguardando_confirmacao',
      informadoEm: new Date().toISOString(),
    })
    carregar()
  }

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '20px' }}>Seu perfil</h2>

      {/* Dados pessoais */}
      <div className="card">
        <div className="card-titulo">Dados pessoais</div>
        <div className="campo">
          <span className="label">Nome</span>
          <p style={{ fontSize: '14px' }}>{perfil.nome}</p>
        </div>
        <div className="campo">
          <span className="label">Email</span>
          <p style={{ fontSize: '14px' }}>{perfil.email}</p>
        </div>
      </div>

      {/* Pagamento pendente - só aparece quando existe e está perto de vencer ou vencido */}
      {proximaCobranca && diasParaVencer(proximaCobranca.vencimento) <= 5 && (
        <div className="card card-destaque">
          <div className="card-titulo">Pagamento</div>
          <div style={{ marginBottom: '12px' }}>
            <span className="label">Vencimento</span>
            <p className="texto-destaque" style={{ fontSize: '18px' }}>
              {new Date(proximaCobranca.vencimento).toLocaleDateString('pt-BR')}
              {diasParaVencer(proximaCobranca.vencimento) < 0 && (
                <span className="badge badge-vencido" style={{ marginLeft: '8px' }}>Vencido</span>
              )}
            </p>
          </div>
          <div style={{ marginBottom: '16px' }}>
            <span className="label">Valor</span>
            <p style={{ fontSize: '18px', fontWeight: 700 }}>
              R$ {Number(proximaCobranca.valor).toFixed(2).replace('.', ',')}
            </p>
          </div>

          {proximaCobranca.status === 'aguardando_confirmacao' ? (
            <span className="badge badge-neutro">Aguardando confirmação do personal</span>
          ) : chavePix ? (
            <>
              <div style={{ background: '#F8F8F8', padding: '12px', borderRadius: '8px', marginBottom: '12px' }}>
                <span className="label">Chave PIX do seu personal</span>
                <p style={{ fontSize: '14px', fontWeight: 600, wordBreak: 'break-all' }}>{chavePix}</p>
              </div>
              <button className="btn btn-primary" onClick={copiarPix} style={{ marginBottom: '8px' }}>
                {copiado ? 'Chave copiada!' : 'Copiar chave PIX'}
              </button>
              <button className="btn btn-secondary" onClick={() => marcarComoPago(proximaCobranca.id)}>
                Já fiz o pagamento
              </button>
            </>
          ) : (
            <p className="texto-secundario">Seu personal ainda não cadastrou a chave PIX.</p>
          )}
        </div>
      )}

      {/* Histórico de pagamentos */}
      <div className="card">
        <div className="card-titulo">Histórico de pagamentos</div>
        {historico.length === 0 ? (
          <p className="texto-secundario">Nenhum pagamento confirmado ainda.</p>
        ) : (
          historico.map(c => (
            <div key={c.id} className="lista-item">
              <div>
                <p style={{ fontSize: '14px', fontWeight: 600 }}>
                  {new Date(c.vencimento).toLocaleDateString('pt-BR')}
                </p>
                <p className="texto-secundario" style={{ fontSize: '12px' }}>Confirmado</p>
              </div>
              <p className="texto-destaque" style={{ fontSize: '14px' }}>
                R$ {Number(c.valor).toFixed(2).replace('.', ',')}
              </p>
            </div>
          ))
        )}
      </div>

      <button className="btn btn-secondary" onClick={sair}>Sair</button>
    </div>
  )
}
