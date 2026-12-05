<div align="center">

# 🎨 Gerenciador de Tarefas — Angular

*Meu primeiro projeto completo em Angular, com design moderno, efeito vidro e tema arco-íris suave* 🌈

![Status](https://img.shields.io/badge/Status-Concluído-brightgreen?style=for-the-badge)
![Framework](https://img.shields.io/badge/Framework-Angular%2022-DD0031?style=for-the-badge)
![Design](https://img.shields.io/badge/Design-Glassmorphism-9cf?style=for-the-badge)

---

### 🛠️ Tecnologias e Ferramentas Utilizadas

![Angular](https://img.shields.io/badge/Angular-DD0031?style=for-the-badge&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)
![VS Code](https://img.shields.io/badge/VS%20Code-007ACC?style=for-the-badge&logo=visual-studio-code&logoColor=white)

</div>

---

## 📸 Como ficou

### ☀️ Modo Dia × 🌙 Modo Noite

| ☀️ Dia | 🌙 Noite |
| :---: | :---: |
| ![Login no modo Dia](docs/screenshots/01-login-dia.jpg) | ![Login no modo Noite](docs/screenshots/02-login-noite.jpg) |
| ![Tarefas no modo Dia](docs/screenshots/05-tarefas-dia.jpg) | ![Tarefas no modo Noite](docs/screenshots/06-tarefas-noite.jpg) |

### 📝 Cadastro (+18) e verificação em 2 etapas

| Cadastro com CPF, nascimento, celular e foto | Código de verificação |
| :---: | :---: |
| ![Tela de cadastro](docs/screenshots/03-cadastro.jpg) | ![Verificação em 2 etapas](docs/screenshots/04-verificacao-2-etapas.jpg) |

### 🔑 Login com Gmail e 👤 Perfil

| Primeiro acesso com Gmail | Perfil e segurança |
| :---: | :---: |
| ![Login com Gmail](docs/screenshots/08-login-gmail-noite.jpg) | ![Perfil](docs/screenshots/07-perfil-noite.jpg) |

### 📱 No celular

<p align="center">
  <img src="docs/screenshots/09-celular-login-dia.jpg" alt="Login no celular, modo Dia" width="260">
  &nbsp;&nbsp;
  <img src="docs/screenshots/10-celular-login-noite.jpg" alt="Login no celular, modo Noite" width="260">
</p>

---

## ✨ Funcionalidades

| Status | Funcionalidade |
| :---: | :--- |
| ✅ | **Modo Dia/Noite** — segue o tema do sistema e lembra sua escolha (sem "piscar" ao abrir) |
| ✅ | **Login com e-mail e senha**, opção "manter conectado" e bloqueio após 5 senhas erradas |
| ✅ | **Cadastro só para maiores de 18 anos**: nome, CPF (validado), data de nascimento, celular, e-mail, senha forte e foto |
| ✅ | **Verificação em 2 etapas** (código de 6 dígitos por e-mail ou SMS, expira em 5 min, 5 tentativas) |
| ✅ | **Entrar com Gmail (Google) ou Hotmail/Outlook (Microsoft)** — no primeiro acesso completa o cadastro (CPF, +18, celular, foto) |
| ✅ | **Recuperar senha** com código |
| ✅ | **Perfil**: trocar foto/nome/celular, ligar/desligar 2 etapas, alterar senha, excluir conta |
| ✅ | **Tarefas por usuário, salvas no navegador**: prioridade, prazo, atrasadas, editar (duplo clique), concluir, buscar, filtrar, ordenar, desfazer exclusão, limpar concluídas, progresso |
| ✅ | Responsivo, acessível (teclado, leitores de tela, `prefers-reduced-motion`) e com o visual arco-íris/vidro original |

### 🔐 Sobre a segurança (leia!)

Este é um projeto **somente front-end** (sem servidor). Por isso:

- Senhas são guardadas com **hash PBKDF2-SHA256 + sal** (nunca em texto puro), e os códigos de verificação também ficam em hash.
- **Não existe envio real de e-mail/SMS**: o código aparece numa "caixa de entrada de demonstração" na tela de verificação e num aviso.
- O login com **Gmail/Hotmail é simulado** (só confere o domínio do e-mail). Para produção, crie um Client ID OAuth no
  [Google Cloud](https://console.cloud.google.com/apis/credentials) e no [Microsoft Entra](https://entra.microsoft.com/)
  e troque `AuthService.socialSignIn` pela resposta do provedor (validada num back-end).
- Os dados ficam no `localStorage` deste navegador. Para uso real, mova as regras de `src/app/core/auth.service.ts` para uma API.

### 🗂️ Estrutura

```
src/app/
├── core/      → serviços (auth, tarefas, tema, avisos), validações BR (CPF, celular, idade), criptografia
├── shared/    → componentes reutilizáveis (alternador Dia/Noite, avatar, medidor de senha, máscaras…)
└── pages/     → login, cadastro, verificar, social, recuperar-senha, tarefas, perfil
```

---

## 🛠️ Tecnologias Utilizadas

| Tecnologia | Detalhe |
| :--- | :--- |
| 🅰️ **Angular 22** | Standalone Components, Signals, zoneless, novo control flow (`@if`/`@for`), rotas com lazy loading e guards |
| 🟦 **TypeScript** | Tipagem estrita |
| 📝 **Reactive Forms** | Validadores próprios (CPF, celular, +18, senha forte) |
| 🔐 **Web Crypto API** | PBKDF2, SHA-256 e códigos aleatórios seguros |
| 🧪 **Vitest** | Testes unitários (`npm test`) |
| 💙 **CSS3** | Variáveis de tema, Glassmorphism, degradê arco-íris animado |

---

## 🚀 Como Executar o Projeto

### ✅ Pré-requisitos
- 🟢 **Node.js** instalado
- 🅰️ **Angular CLI** instalado:

```bash
npm install -g @angular/cli
```

### Passo a passo

```bash
# 1. Clonar o repositório
git clone <url-do-repositorio>

# 2. Entrar na pasta do projeto
cd task-manager-angular

# 3. Instalar as dependências
npm install

# 4. Iniciar o servidor de desenvolvimento
ng serve

# 5. (Opcional) Rodar os testes
npm test
```

### 🌐 Acesse no navegador
**`http://localhost:4200/`**

---

## 🎨 Destaques Visuais

- 🪟 **Glassmorphism:** cards com fundo translúcido e desfoque (backdrop-filter)
- 🌈 **Degradê arco-íris animado:** título com transição suave de cores em loop
- 📱 **Responsivo:** adapta-se a celulares, tablets e desktops
- ✨ **Micro-interações:** hover e transições suaves em botões e tarefas

---

<div align="center">

Feito com 💙 por **Leekhan**

</div>
