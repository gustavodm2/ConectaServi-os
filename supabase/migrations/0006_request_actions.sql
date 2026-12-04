create or replace function public.respond_to_service_quotation(
  p_request_id uuid,
  p_quotation_id uuid,
  p_decision text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request record;
  v_quotation record;
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.';
  end if;

  if p_decision not in ('accepted', 'rejected') then
    raise exception 'Decisão de orçamento inválida.';
  end if;

  select id, client_id, professional_id, status
  into v_request
  from public.service_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'Solicitação não encontrada.';
  end if;

  if v_request.client_id <> auth.uid() then
    raise exception 'Apenas o cliente contratante pode responder ao orçamento.';
  end if;

  if v_request.status <> 'quoted' then
    raise exception 'Esta solicitação não está aguardando decisão sobre orçamento.';
  end if;

  select id, request_id, professional_id, status
  into v_quotation
  from public.quotations
  where id = p_quotation_id
  for update;

  if not found
    or v_quotation.request_id <> p_request_id
    or v_quotation.professional_id <> v_request.professional_id
  then
    raise exception 'Orçamento inválido para esta solicitação.';
  end if;

  if v_quotation.status <> 'sent' then
    raise exception 'Este orçamento já foi respondido.';
  end if;

  update public.quotations
  set status = p_decision
  where id = p_quotation_id;

  update public.service_requests
  set status = p_decision
  where id = p_request_id;
end;
$$;

create or replace function public.cancel_service_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request record;
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.';
  end if;

  select id, client_id, status
  into v_request
  from public.service_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'Solicitação não encontrada.';
  end if;

  if v_request.client_id <> auth.uid() and not public.is_admin() then
    raise exception 'Apenas o cliente contratante pode cancelar esta solicitação.';
  end if;

  if v_request.status in ('completed', 'cancelled', 'rejected') then
    raise exception 'Esta solicitação não pode mais ser cancelada.';
  end if;

  update public.service_requests
  set status = 'cancelled'
  where id = p_request_id;
end;
$$;

revoke all on function public.respond_to_service_quotation(uuid, uuid, text) from public, anon;
grant execute on function public.respond_to_service_quotation(uuid, uuid, text) to authenticated;

revoke all on function public.cancel_service_request(uuid) from public, anon;
grant execute on function public.cancel_service_request(uuid) to authenticated;
