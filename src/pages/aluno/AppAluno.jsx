import { useState } from 'react'
import { signOut } from 'firebase/auth'
import { auth } from '../../firebase'
import DashboardAluno from './DashboardAluno'
import TreinoAluno from './TreinoAluno'
import ChatAluno from './ChatAluno'
import PerfilAluno from './PerfilAluno'

export default function AppAluno({ perfil }) {
  const [tela, setTela] = useState('dashboard')

  const sair = () => signOut(auth)

  return (
    <div>
      <div className="header">
        <h1>CoachApp</h1>
      </div>

      <div className="conteudo">
        {tela === 'dashboard' && <DashboardAluno perfil={perfil} irPara={setTela} />}
        {tela === 'treino' && <TreinoAluno perfil={perfil} voltar={() => setTela('dashboard')} />}
        {tela === 'chat' && <ChatAluno perfil={perfil} />}
        {tela === 'perfil' && <PerfilAluno perfil={perfil} sair={sair} />}
      </div>

      <nav className="nav-inferior">
        <button className={`nav-item ${tela === 'dashboard' ? 'ativo' : ''}`} onClick={() => setTela('dashboard')}>
          Início
        </button>
        <button className={`nav-item ${tela === 'treino' ? 'ativo' : ''}`} onClick={() => setTela('treino')}>
          Treino
        </button>
        <button className={`nav-item ${tela === 'chat' ? 'ativo' : ''}`} onClick={() => setTela('chat')}>
          Chat
        </button>
        <button className={`nav-item ${tela === 'perfil' ? 'ativo' : ''}`} onClick={() => setTela('perfil')}>
          Perfil
        </button>
      </nav>
    </div>
  )
}
