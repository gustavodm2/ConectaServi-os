-- 0004_rls_policies.sql
-- Políticas de Row Level Security (RLS) para todas as tabelas do sistema.

alter table public.cities enable row level security;
alter table public.neighborhoods enable row level security;
alter table public.profiles enable row level security;
alter table public.profile_private_data enable row level security;
alter table public.professional_profiles enable row level security;
alter table public.service_categories enable row level security;
alter table public.professional_categories enable row level security;
alter table public.services enable row level security;
alter table public.service_images enable row level security;
alter table public.service_requests enable row level security;
alter table public.request_images enable row level security;
alter table public.request_status_history enable row level security;
alter table public.quotations enable row level security;
alter table public.reviews enable row level security;
alter table public.review_images enable row level security;
alter table public.favorites enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;

-- Cidades, bairros e categorias (leitura pública de ativos; gestão apenas admin)
create policy "cities_public_read" on public.cities
  for select using (is_active = true or public.is_admin());
create policy "cities_admin_write" on public.cities
  for all using (public.is_admin()) with check (public.is_admin());

create policy "neighborhoods_public_read" on public.neighborhoods
  for select using (is_active = true or public.is_admin());
create policy "neighborhoods_admin_write" on public.neighborhoods
  for all using (public.is_admin()) with check (public.is_admin());

create policy "categories_public_read" on public.service_categories
  for select using (is_active = true or public.is_admin());
create policy "categories_admin_write" on public.service_categories
  for all using (public.is_admin()) with check (public.is_admin());

-- Perfis (somente o próprio usuário e administradores)
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Dados sensíveis (CPF / endereço completo: acesso estrito)
create policy "private_data_owner_or_admin" on public.profile_private_data
  for all using (auth.uid() = profile_id or public.is_admin())
  with check (auth.uid() = profile_id or public.is_admin());

-- Perfis públicos de profissionais
create policy "prof_profiles_public_read" on public.professional_profiles
  for select using (
    (
      is_active = true
      and exists (
        select 1 from public.profiles p
        where p.id = profile_id and p.account_status = 'active'
      )
    )
    or profile_id = auth.uid()
    or public.is_admin()
  );

create policy "prof_profiles_owner_insert" on public.professional_profiles
  for insert with check (profile_id = auth.uid() or public.is_admin());

create policy "prof_profiles_owner_or_admin_update" on public.professional_profiles
  for update using (profile_id = auth.uid() or public.is_admin())
  with check (profile_id = auth.uid() or public.is_admin());

-- Categorias do profissional
create policy "prof_categories_public_read" on public.professional_categories
  for select using (true);
create policy "prof_categories_owner_write" on public.professional_categories
  for all using (public.is_professional_owner(professional_id) or public.is_admin())
  with check (public.is_professional_owner(professional_id) or public.is_admin());

-- Serviços e imagens de serviços
create policy "services_public_read" on public.services
  for select using (
    (is_active = true and deleted_at is null)
    or public.is_professional_owner(professional_id)
    or public.is_admin()
  );

create policy "services_owner_insert" on public.services
  for insert with check (public.is_professional_owner(professional_id) or public.is_admin());

create policy "services_owner_update" on public.services
  for update using (public.is_professional_owner(professional_id) or public.is_admin())
  with check (public.is_professional_owner(professional_id) or public.is_admin());

create policy "services_owner_delete" on public.services
  for delete using (public.is_professional_owner(professional_id) or public.is_admin());

create policy "service_images_public_read" on public.service_images
  for select using (true);
create policy "service_images_owner_write" on public.service_images
  for all using (public.is_professional_owner(professional_id) or public.is_admin())
  with check (public.is_professional_owner(professional_id) or public.is_admin());

-- Solicitações de orçamento
create policy "requests_select_participants_or_admin" on public.service_requests
  for select using (
    client_id = auth.uid()
    or public.is_professional_owner(professional_id)
    or public.is_admin()
  );

create policy "requests_client_insert" on public.service_requests
  for insert with check (client_id = auth.uid());

create policy "requests_participants_update" on public.service_requests
  for update using (
    client_id = auth.uid()
    or public.is_professional_owner(professional_id)
    or public.is_admin()
  )
  with check (
    client_id = auth.uid()
    or public.is_professional_owner(professional_id)
    or public.is_admin()
  );

-- Imagens das solicitações
create policy "request_images_select_participants" on public.request_images
  for select using (
    client_id = auth.uid()
    or exists (
      select 1 from public.service_requests sr
      where sr.id = request_id and public.is_professional_owner(sr.professional_id)
    )
    or public.is_admin()
  );

create policy "request_images_client_insert" on public.request_images
  for insert with check (
    client_id = auth.uid()
    and exists (
      select 1 from public.service_requests sr
      where sr.id = request_id and sr.client_id = auth.uid()
    )
  );

-- Histórico de status (somente leitura aos participantes; inserção feita apenas via trigger)
create policy "status_history_select_participants" on public.request_status_history
  for select using (
    exists (
      select 1 from public.service_requests sr
      where sr.id = request_id
        and (
          sr.client_id = auth.uid()
          or public.is_professional_owner(sr.professional_id)
          or public.is_admin()
        )
    )
  );

-- Orçamentos (quotations)
create policy "quotations_select_participants" on public.quotations
  for select using (
    public.is_professional_owner(professional_id)
    or exists (
      select 1 from public.service_requests sr
      where sr.id = request_id and sr.client_id = auth.uid()
    )
    or public.is_admin()
  );

create policy "quotations_professional_insert" on public.quotations
  for insert with check (
    public.is_professional_owner(professional_id)
    and exists (
      select 1 from public.service_requests sr
      where sr.id = request_id and sr.professional_id = professional_id
    )
  );

create policy "quotations_participants_update" on public.quotations
  for update using (
    public.is_professional_owner(professional_id)
    or exists (
      select 1 from public.service_requests sr
      where sr.id = request_id and sr.client_id = auth.uid()
    )
    or public.is_admin()
  );

-- Avaliações e fotos das avaliações
create policy "reviews_public_read_published" on public.reviews
  for select using (
    moderation_status = 'published'
    or client_id = auth.uid()
    or public.is_professional_owner(professional_id)
    or public.is_admin()
  );

create policy "reviews_eligible_client_insert" on public.reviews
  for insert with check (client_id = auth.uid());

-- Profissional e cliente NÃO alteram nem apagam avaliações; apenas admin modera
create policy "reviews_admin_moderate" on public.reviews
  for update using (public.is_admin())
  with check (public.is_admin());

create policy "review_images_public_read" on public.review_images
  for select using (
    exists (
      select 1 from public.reviews r
      where r.id = review_id
        and (
          r.moderation_status = 'published'
          or r.client_id = auth.uid()
          or public.is_admin()
        )
    )
  );

create policy "review_images_client_insert" on public.review_images
  for insert with check (
    client_id = auth.uid()
    and exists (
      select 1 from public.reviews r
      where r.id = review_id and r.client_id = auth.uid()
    )
  );

-- Favoritos
create policy "favorites_client_own" on public.favorites
  for all using (client_id = auth.uid())
  with check (client_id = auth.uid());

-- Denúncias
create policy "reports_insert_authenticated" on public.reports
  for insert with check (reporter_id = auth.uid());

create policy "reports_select_own_or_admin" on public.reports
  for select using (reporter_id = auth.uid() or public.is_admin());

create policy "reports_admin_update" on public.reports
  for update using (public.is_admin())
  with check (public.is_admin());

-- Notificações
create policy "notifications_user_select" on public.notifications
  for select using (user_id = auth.uid() or public.is_admin());

create policy "notifications_user_mark_read" on public.notifications
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());
