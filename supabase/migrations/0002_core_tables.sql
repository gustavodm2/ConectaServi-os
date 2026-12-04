-- 0002_core_tables.sql
-- Estrutura relacional normalizada do marketplace Conecta Serviços.

-- 1. Cidades (expansão nacional por UF)
create table if not exists public.cities (
  id text primary key,
  name text not null,
  state_uf char(2) not null,
  ibge_code text,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  constraint cities_state_uf_upper check (state_uf = upper(state_uf))
);

create index if not exists idx_cities_active_state on public.cities (is_active, state_uf, name);

-- 2. Bairros
create table if not exists public.neighborhoods (
  id text primary key,
  city_id text not null references public.cities(id) on delete cascade,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_neighborhoods_city on public.neighborhoods (city_id, is_active, name);

-- 3. Perfis de usuários (estende auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  avatar_url text,
  phone text,
  whatsapp text,
  role public.user_role not null default 'client',
  account_status public.account_status not null default 'active',
  city_id text references public.cities(id) on delete set null,
  neighborhood_id text references public.neighborhoods(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_profiles_role_status on public.profiles (role, account_status);

-- 4. Dados sensíveis de acesso estrito (CPF e endereço completo)
create table if not exists public.profile_private_data (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  cpf text,
  full_address text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint cpf_digits_check check (cpf is null or cpf ~ '^[0-9]{11}$')
);

-- 5. Perfis públicos de profissionais
create table if not exists public.professional_profiles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  display_name text not null,
  avatar_url text,
  cover_url text,
  bio text not null default '',
  experience_years integer check (experience_years is null or (experience_years >= 0 and experience_years <= 70)),
  city_id text references public.cities(id) on delete set null,
  neighborhood_id text references public.neighborhoods(id) on delete set null,
  service_area_description text not null default '',
  attendance_type public.attendance_type not null default 'in_person',
  availability_status public.availability_status not null default 'available',
  show_whatsapp_publicly boolean not null default false,
  public_whatsapp text,
  is_verified boolean not null default false,
  verified_at timestamptz,
  is_active boolean not null default true,
  rating_avg numeric(3, 2) check (rating_avg is null or (rating_avg >= 1.00 and rating_avg <= 5.00)),
  rating_count integer not null default 0 check (rating_count >= 0),
  profile_views integer not null default 0 check (profile_views >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_prof_city_active_rating
  on public.professional_profiles (city_id, is_active, rating_avg desc nulls last, rating_count desc);
create index if not exists idx_prof_display_name_trgm
  on public.professional_profiles using gin (display_name gin_trgm_ops);

-- 6. Categorias de serviços
create table if not exists public.service_categories (
  id text primary key,
  name text not null,
  slug text not null unique,
  icon_name text not null default 'Wrench',
  description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_categories_active_order on public.service_categories (is_active, sort_order);

-- 7. Relação profissional <-> categorias
create table if not exists public.professional_categories (
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  category_id text not null references public.service_categories(id) on delete cascade,
  is_primary boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (professional_id, category_id)
);

create index if not exists idx_prof_categories_cat on public.professional_categories (category_id, professional_id);

-- 8. Serviços oferecidos pelos profissionais
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  category_id text not null references public.service_categories(id) on delete restrict,
  title text not null,
  description text not null default '',
  pricing_type public.pricing_type not null default 'quote',
  price_cents integer check (price_cents is null or price_cents >= 0),
  service_region text not null default '',
  is_available boolean not null default true,
  is_active boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint services_price_consistency check (
    (pricing_type = 'quote' and price_cents is null)
    or (pricing_type <> 'quote' and price_cents is not null)
  )
);

create index if not exists idx_services_prof_active
  on public.services (professional_id, is_active)
  where deleted_at is null;
create index if not exists idx_services_title_trgm
  on public.services using gin (title gin_trgm_ops);

-- 9. Galeria de imagens dos serviços
create table if not exists public.service_images (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  storage_path text not null,
  caption text,
  is_cover boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_service_images_service on public.service_images (service_id, sort_order);

-- 10. Solicitações de orçamento / serviço
create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  title text not null,
  description text not null,
  address_summary text not null,
  city_id text references public.cities(id) on delete set null,
  neighborhood_id text references public.neighborhoods(id) on delete set null,
  desired_date date,
  preferred_period public.preferred_period not null default 'flexible',
  additional_notes text,
  status public.request_status not null default 'pending',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_requests_client on public.service_requests (client_id, created_at desc);
create index if not exists idx_requests_professional on public.service_requests (professional_id, status, created_at desc);

-- 11. Imagens anexadas à solicitação pelo cliente
create table if not exists public.request_images (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_request_images_req on public.request_images (request_id);

-- 12. Histórico imutável de mudanças de status das solicitações
create table if not exists public.request_status_history (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete cascade,
  from_status public.request_status,
  to_status public.request_status not null,
  changed_by uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_status_history_req on public.request_status_history (request_id, created_at asc);

-- 13. Orçamentos enviados pelos profissionais
create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete cascade,
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  amount_cents integer not null check (amount_cents >= 0),
  estimated_deadline text not null,
  notes text,
  status public.quotation_status not null default 'sent',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_quotations_request on public.quotations (request_id, created_at desc);

-- 14. Avaliações verificadas vinculadas a solicitações concluídas
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.service_requests(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  overall_rating smallint not null check (overall_rating between 1 and 5),
  quality_rating smallint not null check (quality_rating between 1 and 5),
  punctuality_rating smallint not null check (punctuality_rating between 1 and 5),
  communication_rating smallint not null check (communication_rating between 1 and 5),
  value_rating smallint not null check (value_rating between 1 and 5),
  comment text,
  moderation_status public.moderation_status not null default 'published',
  moderation_reason text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reviews_prof_published
  on public.reviews (professional_id, created_at desc)
  where moderation_status = 'published';

-- 15. Fotos anexadas às avaliações
create table if not exists public.review_images (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_review_images_review on public.review_images (review_id);

-- 16. Favoritos do cliente
create table if not exists public.favorites (
  client_id uuid not null references public.profiles(id) on delete cascade,
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (client_id, professional_id)
);

-- 17. Denúncias para moderação administrativa
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type public.report_target_type not null,
  target_id uuid not null,
  reason text not null,
  description text,
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles(id) on delete set null,
  resolution_notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reports_status on public.reports (status, created_at desc);

-- 18. Notificações internas
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  link_path text,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notifications_user_unread
  on public.notifications (user_id, is_read, created_at desc);
