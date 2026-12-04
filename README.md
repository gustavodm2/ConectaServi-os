# Conecta Serviços

Plataforma de marketplace para conectar clientes a profissionais autônomos de serviços (eletricistas, encanadores, pintores, montadores, técnicos de informática e outros), com foco em transparência, reputação verificável e experiência mobile-first (PWA).

> **Nome provisório:** Conecta Serviços — centralizado em [`src/config/brand.ts`](src/config/brand.ts) e variáveis de ambiente para fácil alteração futura.

## Tecnologias

### Frontend (instalado na Fase 1)
- **React 19** + **TypeScript**
- **Vite**
- **React Router DOM**
- **Lucide React** (ícones)
- **CSS Variables + CSS Modules** (design system próprio, mobile-first 360px–430px)

### Backend & Publicação (Fases 3, 4 e 9)
- **Supabase** (PostgreSQL, Auth, Storage e Row Level Security — RLS)
- **PWA** (Manifest, ícones e Service Worker)
- **Vercel** (hospedagem frontend)

## Pré-requisitos

- **Node.js** 20+ (desenvolvido e validado com `v26.14.0`)
- **npm** (`npm.cmd` no Windows PowerShell caso `ExecutionPolicy` bloqueie scripts `.ps1`)

## Instalação e Execução Local

```bash
# 1. Instalar dependências
npm install

# 2. Copiar variáveis de ambiente (necessário a partir da Fase 3)
cp .env.example .env.local

# 3. Rodar em modo de desenvolvimento
npm run dev

# 4. Verificar tipagem TypeScript
npm run typecheck

# 5. Gerar build de produção
npm run build
```

## Observação para Windows PowerShell

Caso o comando `npm` seja bloqueado por `PSSecurityException` (`npm.ps1`), execute utilizando `npm.cmd` (ex.: `npm.cmd run dev`, `npm.cmd run build`) ou ajuste a política do usuário atual:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```
