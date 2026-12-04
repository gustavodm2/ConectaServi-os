-- 0005_storage_buckets.sql
-- Configuração dos buckets de imagens e políticas de acesso no Supabase Storage.
-- Limite de 5 MB por arquivo e apenas formatos de imagem seguros (JPEG, PNG, WebP).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('professional-covers', 'professional-covers', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('service-images', 'service-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('review-images', 'review-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('request-attachments', 'request-attachments', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Políticas de leitura pública para buckets públicos
create policy "storage_public_buckets_read" on storage.objects
  for select using (
    bucket_id in ('avatars', 'professional-covers', 'service-images', 'review-images')
  );

-- Usuário autenticado só envia arquivos dentro de sua própria pasta ({auth.uid()}/...)
create policy "storage_user_upload_own_folder" on storage.objects
  for insert with check (
    auth.role() = 'authenticated'
    and bucket_id in ('avatars', 'professional-covers', 'service-images', 'review-images', 'request-attachments')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "storage_user_update_own_folder" on storage.objects
  for update using (
    auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "storage_user_delete_own_folder" on storage.objects
  for delete using (
    auth.role() = 'authenticated'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- Bucket privado request-attachments: leitura apenas pelo autor ou admin (ou via URL assinada)
create policy "storage_request_attachments_owner_read" on storage.objects
  for select using (
    bucket_id = 'request-attachments'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );
