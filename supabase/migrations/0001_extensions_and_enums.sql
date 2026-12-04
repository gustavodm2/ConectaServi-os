-- 0001_extensions_and_enums.sql
-- Extensões e tipos enumerados para a plataforma Conecta Serviços.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

do $$ begin
  create type public.user_role as enum ('client', 'professional', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.account_status as enum ('active', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.attendance_type as enum ('in_person', 'remote', 'both');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.availability_status as enum ('available', 'busy', 'unavailable');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pricing_type as enum ('fixed', 'starting_at', 'hourly', 'quote');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.request_status as enum (
    'pending',
    'viewed',
    'quoted',
    'accepted',
    'rejected',
    'in_progress',
    'completed',
    'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.preferred_period as enum ('morning', 'afternoon', 'evening', 'flexible');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.quotation_status as enum ('sent', 'accepted', 'rejected', 'expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.moderation_status as enum ('published', 'hidden', 'removed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_target_type as enum ('professional', 'service', 'review', 'request');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_status as enum ('open', 'under_review', 'resolved', 'dismissed');
exception when duplicate_object then null; end $$;

-- Atualiza automaticamente a coluna updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;
