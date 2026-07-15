import { useState } from 'react'
import { signOut } from 'firebase/auth'
import { auth } from '../../firebase'
import AlunosPersonal from './AlunosPersonal'
import GanhosPersonal from './GanhosPersonal'
import MensagensPersonal from './MensagensPersonal'
import PerfilPersonal from './PerfilPersonal'

export default function AppPersonal({ perfil }) {
  const [tela, setTela] = useState('alunos')

  const sair = () => signOut(auth)

  return (
    <div>
      <div className="header">
        <h1>CoachApp · Personal</h1>
      </div>

      <div className="conteudo">
        {tela === 'alunos' && <AlunosPersonal perfil={perfil} />}
        {tela === 'ganhos' && <GanhosPersonal perfil={perfil} />}
        {tela === 'mensagens' && <MensagensPersonal perfil={perfil} />}
        {tela === 'perfil' && <PerfilPersonal perfil={perfil} sair={sair} />}
      </div>

      <nav className="nav-inferior">
        <button className={`nav-item ${tela === 'alunos' ? 'ativo' : ''}`} onClick={() => setTela('alunos')}>
          Alunos
        </button>
        <button className={`nav-item ${tela === 'ganhos' ? 'ativo' : ''}`} onClick={() => setTela('ganhos')}>
          Ganhos
        </button>
        <button className={`nav-item ${tela === 'mensagens' ? 'ativo' : ''}`} onClick={() => setTela('mensagens')}>
          Mensagens
        </button>
        <button className={`nav-item ${tela === 'perfil' ? 'ativo' : ''}`} onClick={() => setTela('perfil')}>
          Perfil
        </button>
      </nav>
    </div>
  )
}
