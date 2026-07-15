import { useState, useEffect } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import Login from './pages/Login'
import AppAluno from './pages/aluno/AppAluno'
import AppPersonal from './pages/personal/AppPersonal'

export default function App() {
  const [usuario, setUsuario] = useState(null)
  const [perfil, setPerfil] = useState(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Busca o perfil do usuário no Firestore (role: aluno ou personal)
        const perfilDoc = await getDoc(doc(db, 'users', user.uid))
        if (perfilDoc.exists()) {
          setPerfil({ id: user.uid, ...perfilDoc.data() })
        }
        setUsuario(user)
      } else {
        setUsuario(null)
        setPerfil(null)
      }
      setCarregando(false)
    })
    return () => unsubscribe()
  }, [])

  if (carregando) {
    return (
      <div className="login-container">
        <p className="texto-secundario">Carregando...</p>
      </div>
    )
  }

  if (!usuario || !perfil) {
    return <Login />
  }

  if (perfil.role === 'personal') {
    return <AppPersonal perfil={perfil} />
  }

  return <AppAluno perfil={perfil} />
}
