-- 0003_triggers_and_business_rules.sql
-- Funções auxiliares, proteção de colunas privilegiadas, auditoria de status e cálculo confiável de reputação.

-- Verificação segura de administrador no banco (nunca confiar apenas no frontend)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and account_status = 'active'
  );
$$;

-- Helper para verificar se o usuário autenticado é dono do perfil profissional
create or replace function public.is_professional_owner(p_professional_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.professional_profiles
    where id = p_professional_id
      and profile_id = auth.uid()
  );
$$;

-- Triggers de updated_at
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_private_data_updated_at on public.profile_private_data;
create trigger trg_private_data_updated_at
  before update on public.profile_private_data
  for each row execute function public.set_updated_at();

drop trigger if exists trg_prof_profiles_updated_at on public.professional_profiles;
create trigger trg_prof_profiles_updated_at
  before update on public.professional_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_services_updated_at on public.services;
create trigger trg_services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

drop trigger if exists trg_requests_updated_at on public.service_requests;
create trigger trg_requests_updated_at
  before update on public.service_requests
  for each row execute function public.set_updated_at();

drop trigger if exists trg_quotations_updated_at on public.quotations;
create trigger trg_quotations_updated_at
  before update on public.quotations
  for each row execute function public.set_updated_at();

drop trigger if exists trg_reviews_updated_at on public.reviews;
create trigger trg_reviews_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

drop trigger if exists trg_reports_updated_at on public.reports;
create trigger trg_reports_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

-- Criação automática de perfil no cadastro (Supabase Auth)
-- Bloqueia auto-elevação para 'admin' via metadados do navegador.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_requested_role text;
  v_role public.user_role := 'client';
  v_full_name text;
begin
  v_requested_role := coalesce(new.raw_user_meta_data ->> 'requested_role', 'client');
  if v_requested_role = 'professional' then
    v_role := 'professional';
  end if;

  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if v_full_name is null then
    v_full_name := split_part(coalesce(new.email, 'Usuário'), '@', 1);
  end if;

  insert into public.profiles (id, full_name, role)
  values (new.id, v_full_name, v_role)
  on conflict (id) do nothing;

  if v_role = 'professional' then
    insert into public.professional_profiles (profile_id, display_name)
    values (new.id, v_full_name)
    on conflict (profile_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Impede que usuários comuns alterem role ou account_status em profiles
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Alteração de papel (role) não permitida.';
    end if;
    if new.account_status is distinct from old.account_status then
      raise exception 'Alteração de status da conta não permitida.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_fields();

-- Impede manipulação direta de métricas, verificação e exposição indevida de WhatsApp
create or replace function public.protect_professional_metrics()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not new.show_whatsapp_publicly then
    new.public_whatsapp := null;
  end if;

  if tg_op = 'INSERT' then
    if auth.uid() is not null and not public.is_admin() then
      new.rating_avg := null;
      new.rating_count := 0;
      new.profile_views := 0;
      new.is_verified := false;
      new.verified_at := null;
    end if;
    return new;
  end if;

  if auth.uid() is not null and not public.is_admin() then
    new.rating_avg := old.rating_avg;
    new.rating_count := old.rating_count;
    new.profile_views := old.profile_views;
    new.is_verified := old.is_verified;
    new.verified_at := old.verified_at;
    new.is_active := old.is_active;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_prof_metrics on public.professional_profiles;
create trigger trg_protect_prof_metrics
  before insert or update on public.professional_profiles
  for each row execute function public.protect_professional_metrics();

-- Incremento seguro de visualizações de perfil
create or replace function public.increment_professional_view(p_professional_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.professional_profiles
  set profile_views = profile_views + 1
  where id = p_professional_id
    and is_active = true
    and (auth.uid() is null or profile_id <> auth.uid());
end;
$$;

-- Validação de solicitações e auditoria automática de mudanças de status
create or replace function public.validate_and_prepare_service_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prof_owner uuid;
begin
  select profile_id into v_prof_owner
  from public.professional_profiles
  where id = new.professional_id;

  if v_prof_owner is null then
    raise exception 'Profissional não encontrado.';
  end if;

  if tg_op = 'INSERT' then
    if new.client_id = v_prof_owner then
      raise exception 'Não é permitido enviar solicitação para o próprio perfil profissional.';
    end if;
    new.status := 'pending';
    return new;
  end if;

  if auth.uid() is not null and not public.is_admin() and new.status is distinct from old.status then
    if auth.uid() = old.client_id then
      if new.status not in ('accepted', 'rejected', 'cancelled') then
        raise exception 'Transição de status não permitida para o cliente.';
      end if;
    elsif auth.uid() = v_prof_owner then
      if new.status not in ('viewed', 'quoted', 'rejected', 'in_progress', 'completed') then
        raise exception 'Transição de status não permitida para o profissional.';
      end if;
    else
      raise exception 'Usuário sem permissão para alterar esta solicitação.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_service_request on public.service_requests;
create trigger trg_validate_service_request
  before insert or update on public.service_requests
  for each row execute function public.validate_and_prepare_service_request();

create or replace function public.log_request_status_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.request_status_history (request_id, from_status, to_status, changed_by)
    values (new.id, null, new.status, coalesce(auth.uid(), new.client_id));
  elsif new.status is distinct from old.status then
    insert into public.request_status_history (request_id, from_status, to_status, changed_by)
    values (new.id, old.status, new.status, auth.uid());
  end if;
  return new;
end;
$$;

drop trigger if exists trg_log_request_status on public.service_requests;
create trigger trg_log_request_status
  after insert or update on public.service_requests
  for each row execute function public.log_request_status_history();

-- Regras de elegibilidade para avaliações (serviço concluído, sem autoavaliação, 1 por pedido)
create or replace function public.validate_review_eligibility()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req record;
  v_prof_owner uuid;
begin
  select id, client_id, professional_id, status
  into v_req
  from public.service_requests
  where id = new.request_id;

  if not found then
    raise exception 'Solicitação de serviço não encontrada para avaliação.';
  end if;

  if v_req.client_id <> new.client_id then
    raise exception 'Apenas o cliente contratante pode avaliar esta solicitação.';
  end if;

  if v_req.professional_id <> new.professional_id then
    raise exception 'A avaliação deve corresponder ao profissional da solicitação.';
  end if;

  if v_req.status <> 'completed' then
    raise exception 'Somente solicitações concluídas podem ser avaliadas.';
  end if;

  select profile_id into v_prof_owner
  from public.professional_profiles
  where id = new.professional_id;

  if v_prof_owner = new.client_id then
    raise exception 'Um profissional não pode avaliar a si mesmo.';
  end if;

  new.moderation_status := 'published';
  new.moderation_reason := null;
  return new;
end;
$$;

drop trigger if exists trg_validate_review_eligibility on public.reviews;
create trigger trg_validate_review_eligibility
  before insert on public.reviews
  for each row execute function public.validate_review_eligibility();

-- Recálculo confiável da reputação no servidor (nunca enviado pelo navegador)
create or replace function public.recalculate_professional_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prof_id uuid;
  v_avg numeric(3, 2);
  v_count integer;
begin
  v_prof_id := coalesce(new.professional_id, old.professional_id);

  select
    case when count(*) = 0 then null else round(avg(overall_rating)::numeric, 2) end,
    count(*)::integer
  into v_avg, v_count
  from public.reviews
  where professional_id = v_prof_id
    and moderation_status = 'published';

  update public.professional_profiles
  set rating_avg = v_avg,
      rating_count = v_count
  where id = v_prof_id;

  return null;
end;
$$;

drop trigger if exists trg_recalc_prof_rating on public.reviews;
create trigger trg_recalc_prof_rating
  after insert or update or delete on public.reviews
  for each row execute function public.recalculate_professional_rating();

-- Leitura pública segura de avaliações sem expor telefone/dados privados de profiles
create or replace function public.get_public_professional_reviews(p_professional_id uuid)
returns table (
  id uuid,
  request_id uuid,
  client_name text,
  client_avatar_url text,
  overall_rating smallint,
  quality_rating smallint,
  punctuality_rating smallint,
  communication_rating smallint,
  value_rating smallint,
  comment text,
  created_at timestamptz,
  photo_urls text[]
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.id,
    r.request_id,
    p.full_name as client_name,
    p.avatar_url as client_avatar_url,
    r.overall_rating,
    r.quality_rating,
    r.punctuality_rating,
    r.communication_rating,
    r.value_rating,
    r.comment,
    r.created_at,
    coalesce(
      array(
        select ri.storage_path
        from public.review_images ri
        where ri.review_id = r.id
        order by ri.created_at asc
      ),
      '{}'::text[]
    ) as photo_urls
  from public.reviews r
  join public.profiles p on p.id = r.client_id
  where r.professional_id = p_professional_id
    and r.moderation_status = 'published'
  order by r.created_at desc;
$$;
