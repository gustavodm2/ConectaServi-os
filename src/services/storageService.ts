import { getSupabaseClient } from '@/integrations/supabase/client';

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type PublicImageBucket =
  | 'avatars'
  | 'professional-covers'
  | 'service-images'
  | 'review-images';

export type StorageBucket = PublicImageBucket | 'request-attachments';

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return 'Formato inválido. Envie apenas imagens JPG, PNG ou WebP.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'A imagem ultrapassa o limite máximo de 5 MB.';
  }
  return null;
}

function getSafeExtension(file: File): string {
  switch (file.type) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'jpg';
  }
}

export async function uploadUserImage(
  bucket: StorageBucket,
  userId: string,
  file: File,
  folderSuffix = '',
): Promise<{ path: string; publicUrl: string | null }> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const client = getSupabaseClient();
  const ext = getSafeExtension(file);
  const randomId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const cleanSuffix = folderSuffix ? `${folderSuffix.replace(/^\/+|\/+$/g, '')}/` : '';
  const storagePath = `${userId}/${cleanSuffix}${randomId}.${ext}`;

  const { error } = await client.storage.from(bucket).upload(storagePath, file, {
    contentType: file.type,
    upsert: false,
  });

  if (error) {
    throw new Error('Não foi possível enviar a imagem. Tente novamente.');
  }

  if (bucket === 'request-attachments') {
    return { path: storagePath, publicUrl: null };
  }

  const { data } = client.storage.from(bucket).getPublicUrl(storagePath);
  return {
    path: storagePath,
    publicUrl: data.publicUrl,
  };
}

export async function createSignedAttachmentUrl(
  storagePath: string,
  expiresInSeconds = 3600,
): Promise<string | null> {
  if (/^https?:\/\//i.test(storagePath)) {
    return storagePath;
  }

  const client = getSupabaseClient();
  const { data, error } = await client.storage
    .from('request-attachments')
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data) return null;
  return data.signedUrl;
}
