import { useState } from 'react'
import { doc, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase'

export default function PerfilPersonal({ perfil, sair }) {
  const [chavePix, setChavePix] = useState(perfil.chavePix || '')
  const [editando, setEditando] = useState(false)
  const [salvo, setSalvo] = useState(false)

  const salvarPix = async () => {
    await updateDoc(doc(db, 'users', perfil.id), { chavePix: chavePix.trim() })
    perfil.chavePix = chavePix.trim()
    setEditando(false)
    setSalvo(true)
    setTimeout(() => setSalvo(false), 2000)
  }

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '20px' }}>Seu perfil</h2>

      {/* Dados */}
      <div className="card">
        <div className="card-titulo">Seus dados</div>
        <div className="campo">
          <span className="label">Nome</span>
          <p style={{ fontSize: '14px' }}>{perfil.nome}</p>
        </div>
        <div className="campo">
          <span className="label">Email</span>
          <p style={{ fontSize: '14px' }}>{perfil.email}</p>
        </div>
      </div>

      {/* Chave PIX */}
      <div className="card card-destaque">
        <div className="card-titulo">Chave PIX (para receber dos alunos)</div>
        {editando ? (
          <>
            <div className="campo">
              <label className="label">Sua chave PIX (email, telefone, CPF ou aleatória)</label>
              <input className="input" value={chavePix} onChange={e => setChavePix(e.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={salvarPix}>Salvar chave</button>
          </>
        ) : (
          <>
            {perfil.chavePix ? (
              <>
                <p style={{ fontSize: '14px', fontWeight: 600, marginBottom: '4px', wordBreak: 'break-all' }}>
                  {perfil.chavePix}
                </p>
                <p className="texto-secundario" style={{ marginBottom: '14px' }}>
                  Ativada e pronta para receber
                </p>
              </>
            ) : (
              <p className="texto-secundario" style={{ marginBottom: '14px' }}>
                Cadastre sua chave PIX para que seus alunos possam pagar você.
              </p>
            )}
            <button className="btn btn-primary" onClick={() => setEditando(true)}>
              {perfil.chavePix ? 'Alterar chave' : 'Cadastrar chave PIX'}
            </button>
            {salvo && <p style={{ fontSize: '13px', color: 'var(--primary)', marginTop: '8px', fontWeight: 600 }}>Chave salva!</p>}
          </>
        )}
      </div>

      {/* Plano */}
      <div className="card">
        <div className="card-titulo">Plano e assinatura</div>
        <div className="lista-item">
          <p style={{ fontSize: '14px' }}>Plano</p>
          <p style={{ fontSize: '14px', fontWeight: 600 }}>Básico</p>
        </div>
        <div className="lista-item">
          <p style={{ fontSize: '14px' }}>Valor mensal</p>
          <p style={{ fontSize: '14px', fontWeight: 600 }}>R$ 49,90</p>
        </div>
        <p className="texto-secundario" style={{ marginTop: '12px', fontSize: '12px' }}>
          O pagamento da assinatura é feito via PIX ao administrador do app.
        </p>
      </div>

      <button className="btn btn-secondary" onClick={sair}>Sair</button>
    </div>
  )
}
