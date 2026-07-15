# CoachApp

SaaS de gestão de treinos com chat, pagamentos PIX e acompanhamento de alunos.

## O que já funciona neste MVP

**Personal:**
- Cadastro e login
- Cadastrar alunos (cria o login do aluno com senha temporária)
- Criar e editar treinos (exercícios, séries, reps, peso base, tempo de descanso)
- Ver histórico de execuções de cada aluno
- Ganhos: receita do mês, cobranças pendentes, confirmar pagamentos
- Bloquear/desbloquear aluno
- Alterar data de vencimento de cobrança
- Chat com cada aluno (tempo real)
- Cadastrar chave PIX no perfil

**Aluno:**
- Login (conta criada pelo personal)
- Dashboard: desempenho da semana, treino de hoje, última mensagem
- Executar treino série por série, com cronômetro total e descanso regressivo
- Peso nunca diminui (regra aplicada) — só o personal pode reduzir
- Chat com o personal (tempo real)
- Perfil: pagamento com chave PIX do personal + histórico

## Como colocar no ar (passo a passo)

### 1. Ativar serviços no Firebase (só uma vez)

Acesse https://console.firebase.google.com → projeto **CoachApp**:

1. **Authentication** → Get started → aba "Sign-in method" → ativar **Email/Password** → Save
2. **Firestore Database** → Create database → escolha **Start in test mode** → localização: `southamerica-east1 (São Paulo)` → Enable

### 2. Subir o código no GitHub

1. Acesse https://github.com/wigoclaude-rgb/coachapp
2. Clique em **Add file → Upload files**
3. Arraste TODOS os arquivos desta pasta (mantendo a estrutura)
4. Clique em **Commit changes**

### 3. Deploy no Vercel

1. Acesse https://vercel.com → seu projeto **coachapp**
2. O Vercel detecta o push do GitHub e faz deploy automático
3. Em **Settings → Build & Development**, confirme:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. O app fica no ar em: `https://coachapp-xxx.vercel.app`

### 4. Testar

1. Abra o link do Vercel
2. Clique em "Sou personal e quero me cadastrar"
3. Crie sua conta de personal
4. Cadastre um aluno de teste
5. Crie um treino para ele
6. Abra uma aba anônima, faça login como o aluno e execute o treino

## Estrutura do projeto

```
coachapp/
├─ index.html
├─ package.json
├─ vite.config.js
└─ src/
   ├─ main.jsx          → entrada do React
   ├─ App.jsx           → roteia por papel (aluno/personal)
   ├─ firebase.js       → conexão com o Firebase
   ├─ styles.css        → estilos (paleta #610A13)
   └─ pages/
      ├─ Login.jsx
      ├─ aluno/         → Dashboard, Treino, Chat, Perfil
      └─ personal/      → Alunos, Ganhos, Mensagens, Perfil
```

## Próximas fases (MVP 2.0)

- Calendário visual de treinos do aluno
- Relatórios de evolução de peso por exercício
- Painel do administrador (WIGO)
- Cobrança da assinatura do personal (R$ 49,90)
- Bloqueio automático por atraso
- Regras de segurança do Firestore (production mode)
