# Banco de Dados — Conecta Serviços

> **Status:** Migrations SQL implementadas em `supabase/migrations/` (`0001` a `0005`) e dados iniciais de referência em `supabase/seed.sql` (Fase 3).

## Migrations

1. [0001_extensions_and_enums.sql](supabase/migrations/0001_extensions_and_enums.sql) — Extensões (`pgcrypto`, `pg_trgm`), enums de domínio e trigger utilitário `set_updated_at()`.
2. [0002_core_tables.sql](supabase/migrations/0002_core_tables.sql) — 18 tabelas normalizadas, chaves estrangeiras, constraints de integridade e índices de busca.
3. [0003_triggers_and_business_rules.sql](supabase/migrations/0003_triggers_and_business_rules.sql) — Criação automática de perfil no cadastro, proteção de colunas privilegiadas, auditoria de status, elegibilidade de avaliações, recálculo automático de reputação e funções RPC públicas seguras.
4. [0004_rls_policies.sql](supabase/migrations/0004_rls_policies.sql) — Row Level Security (RLS) habilitada e configurada em todas as 18 tabelas.
5. [0005_storage_buckets.sql](supabase/migrations/0005_storage_buckets.sql) — Buckets (`avatars`, `professional-covers`, `service-images`, `review-images`, `request-attachments`) com limite de 5 MB, MIME types restritos e políticas por pasta do usuário.
6. [0006_request_actions.sql](supabase/migrations/0006_request_actions.sql) — Funções transacionais para aceitar ou recusar orçamentos e cancelar solicitações, com validação da identidade e do estado atual no PostgreSQL.

## Tabelas e Relacionamentos

- **`cities` e `neighborhoods`:** base geográfica expansível para todo o Brasil.
- **`profiles`:** estende `auth.users` (`id` UUID PK/FK), guarda `role` (`client` | `professional` | `admin`), `account_status` (`active` | `suspended`), telefone e cidade/bairro.
- **`profile_private_data`:** tabela isolada para dados sensíveis (CPF e endereço completo), acessível somente ao titular e administradores.
- **`professional_profiles`:** vitrine pública do profissional, `show_whatsapp_publicly`, `public_whatsapp` (zerado por trigger quando oculto), `is_verified`, `rating_avg`, `rating_count` e `profile_views`.
- **`service_categories` e `professional_categories`:** taxonomia de especialidades e vínculo N:N com marcação de categoria principal.
- **`services` e `service_images`:** catálogo de serviços por profissional com tipo de cobrança (`fixed`, `starting_at`, `hourly`, `quote`), consistência de preço por constraint e soft delete (`deleted_at`).
- **`service_requests`, `request_images`, `request_status_history` e `quotations`:** fluxo completo de orçamento, histórico imutável preenchido por trigger e propostas comerciais.
- **`reviews` e `review_images`:** 1 avaliação por `service_request` (`UNIQUE(request_id)`), exigindo solicitação `completed`, cliente titular diferente do profissional e moderação administrativa.
- **`favorites`, `reports` e `notifications`:** favoritos do cliente, canal de denúncias e notificações internas.

## Regras de Segurança e Integridade Garantidas no Banco

1. **Prevenção de auto-elevação:** `handle_new_user()` só atribui `client` ou `professional`; `protect_profile_privileged_fields()` bloqueia alteração de `role` e `account_status` por não-administradores.
2. **Reputação à prova de adulteração:** `protect_professional_metrics()` impede escrita direta em `rating_avg`, `rating_count`, `is_verified` e `profile_views`. Apenas `recalculate_professional_rating()` (disparada em `reviews`) atualiza a média usando exclusivamente avaliações com `moderation_status = 'published'`.
3. **Privacidade de telefone e PII:** a tabela `profiles` não é legível publicamente; avaliações públicas usam a função `get_public_professional_reviews()` para expor apenas nome e avatar do autor.
4. **Storage seguro:** envio limitado a 5 MB e imagens (`JPEG`, `PNG`, `WebP`) dentro do prefixo `{auth.uid()}/`, com `request-attachments` privado.
