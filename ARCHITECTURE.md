# Arquitetura — Conecta Serviços

## Visão Geral

O projeto utiliza uma arquitetura modular **SPA + PWA** em React/TypeScript desacoplada de um backend PostgreSQL gerenciado via **Supabase**.

```text
Navegador / PWA (React + Vite + TS)
  ├── src/config/         -> Identidade configurável e constantes
  ├── src/styles/         -> Design tokens, reset e estilos globais
  ├── src/components/     -> Componentes reutilizáveis (common, layout, forms, cards)
  ├── src/pages/          -> Páginas por área (home, search, auth, client, professional, admin)
  ├── src/features/       -> Módulos de domínio (autenticação, serviços, pedidos, avaliações)
  ├── src/services/       -> Camada de comunicação com o backend
  ├── src/integrations/   -> Cliente Supabase (a ser configurado na Fase 3)
  ├── src/contexts/       -> Estado global (sessão, localização, notificações)
  ├── src/types/          -> Contratos TypeScript de domínio
  └── src/utils/          -> Formatadores, sanitização e geração segura de links WhatsApp
```

## Princípios Arquiteturais

1. **Separação entre apresentação e negócio:** páginas e componentes visuais não concentram regras de persistência ou queries SQL diretas; toda comunicação passa por `src/services/`.
2. **Mobile-first real:** interfaces projetadas prioritariamente para larguras entre `360px` e `430px`, com barra de navegação inferior no mobile e barra superior completa em telas médias/grandes (`>= 768px`).
3. **Confiança garantida no banco de dados:** papéis de usuário (`client`, `professional`, `admin`), histórico de status e cálculo de notas (`rating_avg`, `rating_count`) são protegidos por **RLS** e **Triggers** no PostgreSQL — nunca confiando em valores enviados pelo navegador.
4. **Identidade desacoplada:** nome, cidade padrão e textos da marca ficam centralizados em `src/config/brand.ts` e variáveis `VITE_*`.
5. **Preparação para evolução:** suporte estrutural a múltiplas cidades/estados e expansão futura para pagamentos (ex.: Pix) sem quebra do núcleo de solicitações e orçamentos.
