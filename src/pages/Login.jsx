import { useState } from 'react'
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'

export default function Login() {
  const [modo, setModo] = useState('login') // login | cadastro
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  const traduzErro = (code) => {
    const erros = {
      'auth/invalid-credential': 'Email ou senha incorretos.',
      'auth/user-not-found': 'Usuário não encontrado.',
      'auth/wrong-password': 'Senha incorreta.',
      'auth/email-already-in-use': 'Este email já está cadastrado.',
      'auth/weak-password': 'A senha precisa ter no mínimo 6 caracteres.',
      'auth/invalid-email': 'Email inválido.',
    }
    return erros[code] || 'Erro ao entrar. Tente novamente.'
  }

  const handleLogin = async () => {
    setErro('')
    setEnviando(true)
    try {
      await signInWithEmailAndPassword(auth, email, senha)
      // App.jsx detecta automaticamente e redireciona
    } catch (e) {
      setErro(traduzErro(e.code))
    }
    setEnviando(false)
  }

  // Cadastro de PERSONAL (alunos são criados pelo personal)
  const handleCadastro = async () => {
    setErro('')
    if (!nome.trim()) { setErro('Preencha seu nome.'); return }
    setEnviando(true)
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, senha)
      await setDoc(doc(db, 'users', cred.user.uid), {
        nome: nome.trim(),
        email: email.trim(),
        role: 'personal',
        chavePix: '',
        criadoEm: new Date().toISOString(),
        status: 'ativo',
      })
    } catch (e) {
      setErro(traduzErro(e.code))
    }
    setEnviando(false)
  }

  return (
    <div className="login-container">
      <div className="login-box">
        <div className="login-logo">
          <h1>CoachApp</h1>
          <p>Gestão de treinos para personal trainers</p>
        </div>

        <div className="card">
          {erro && <div className="erro">{erro}</div>}

          {modo === 'cadastro' && (
            <div className="campo">
              <label className="label">Nome completo</label>
              <input
                className="input"
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome"
              />
            </div>
          )}

          <div className="campo">
            <label className="label">Email</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
            />
          </div>

          <div className="campo">
            <label className="label">Senha</label>
            <input
              className="input"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Sua senha"
              onKeyDown={(e) => e.key === 'Enter' && (modo === 'login' ? handleLogin() : handleCadastro())}
            />
          </div>

          <button
            className="btn btn-primary"
            onClick={modo === 'login' ? handleLogin : handleCadastro}
            disabled={enviando}
          >
            {enviando ? 'Aguarde...' : modo === 'login' ? 'Entrar' : 'Criar conta de Personal'}
          </button>

          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            {modo === 'login' ? (
              <button className="btn-link" onClick={() => { setModo('cadastro'); setErro('') }}>
                Sou personal e quero me cadastrar
              </button>
            ) : (
              <button className="btn-link" onClick={() => { setModo('login'); setErro('') }}>
                Já tenho conta. Entrar
              </button>
            )}
          </div>
        </div>

        <p className="texto-secundario" style={{ textAlign: 'center' }}>
          Alunos: sua conta é criada pelo seu personal.
        </p>
      </div>
    </div>
  )
}
