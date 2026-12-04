import { getSupabaseClient } from '@/integrations/supabase/client';
import type { QuotationStatus, ReportTargetType } from '@/integrations/supabase/types';
import { createSignedAttachmentUrl } from '@/services/storageService';
import type {
  PreferredPeriod,
  PublicProfessionalSummary,
  RequestStatus,
} from '@/types/domain';

export interface ClientRequestItem {
  id: string;
  professionalId: string;
  professionalName: string;
  professionalAvatarUrl: string | null;
  serviceId: string | null;
  title: string;
  description: string;
  addressSummary: string;
  desiredDate: string | null;
  preferredPeriod: PreferredPeriod;
  additionalNotes: string | null;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  attachmentUrls: string[];
  quotations: Array<{
    id: string;
    amountCents: number;
    estimatedDeadline: string;
    notes: string | null;
    status: QuotationStatus;
    createdAt: string;
  }>;
  history: Array<{
    id: string;
    fromStatus: RequestStatus | null;
    toStatus: RequestStatus;
    createdAt: string;
  }>;
  hasReview: boolean;
}

export async function createServiceRequest(payload: {
  clientId: string;
  professionalId: string;
  serviceId?: string | null;
  title: string;
  description: string;
  addressSummary: string;
  cityId?: string | null;
  neighborhoodId?: string | null;
  desiredDate?: string | null;
  preferredPeriod: PreferredPeriod;
  additionalNotes?: string;
  attachmentPaths?: string[];
}): Promise<string> {
  const client = getSupabaseClient();

  const { data, error } = await client
    .from('service_requests')
    .insert({
      client_id: payload.clientId,
      professional_id: payload.professionalId,
      service_id: payload.serviceId ?? null,
      title: payload.title.trim(),
      description: payload.description.trim(),
      address_summary: payload.addressSummary.trim(),
      city_id: payload.cityId ?? null,
      neighborhood_id: payload.neighborhoodId ?? null,
      desired_date: payload.desiredDate || null,
      preferred_period: payload.preferredPeriod,
      additional_notes: payload.additionalNotes?.trim() || null,
    })
    .select('id')
    .single();

  if (error || !data) {
    if (error?.message.includes('próprio perfil')) {
      throw new Error('Você não pode enviar uma solicitação para o seu próprio perfil profissional.');
    }
    throw new Error('Não foi possível enviar a solicitação de orçamento.');
  }

  if (payload.attachmentPaths && payload.attachmentPaths.length > 0) {
    await client.from('request_images').insert(
      payload.attachmentPaths.map((storagePath) => ({
        request_id: data.id,
        client_id: payload.clientId,
        storage_path: storagePath,
      })),
    );
  }

  return data.id;
}

export async function listClientRequests(clientId: string): Promise<ClientRequestItem[]> {
  const client = getSupabaseClient();

  const { data, error } = await client
    .from('service_requests')
    .select(
      'id, professional_id, service_id, title, description, address_summary, desired_date, preferred_period, additional_notes, status, created_at, updated_at, professional:professional_profiles(display_name, avatar_url), request_images(storage_path), quotations(id, amount_cents, estimated_deadline, notes, status, created_at), request_status_history(id, from_status, to_status, created_at), reviews(id)',
    )
    .eq('client_id', clientId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error('Não foi possível carregar suas solicitações.');
  }

  const rows = (data ?? []) as unknown as Array<{
    id: string;
    professional_id: string;
    service_id: string | null;
    title: string;
    description: string;
    address_summary: string;
    desired_date: string | null;
    preferred_period: PreferredPeriod;
    additional_notes: string | null;
    status: RequestStatus;
    created_at: string;
    updated_at: string;
    professional: { display_name: string; avatar_url: string | null } | null;
    request_images: Array<{ storage_path: string }>;
    quotations: Array<{
      id: string;
      amount_cents: number;
      estimated_deadline: string;
      notes: string | null;
      status: QuotationStatus;
      created_at: string;
    }>;
    request_status_history: Array<{
      id: string;
      from_status: RequestStatus | null;
      to_status: RequestStatus;
      created_at: string;
    }>;
    reviews: Array<{ id: string }>;
  }>;

  return Promise.all(
    rows.map(async (row) => {
      const signedUrls = await Promise.all(
        (row.request_images ?? []).map((img) => createSignedAttachmentUrl(img.storage_path)),
      );

      return {
        id: row.id,
        professionalId: row.professional_id,
        professionalName: row.professional?.display_name ?? 'Profissional',
        professionalAvatarUrl: row.professional?.avatar_url ?? null,
        serviceId: row.service_id,
        title: row.title,
        description: row.description,
        addressSummary: row.address_summary,
        desiredDate: row.desired_date,
        preferredPeriod: row.preferred_period,
        additionalNotes: row.additional_notes,
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        attachmentUrls: signedUrls.filter((u): u is string => Boolean(u)),
        quotations: (row.quotations ?? [])
          .map((q) => ({
            id: q.id,
            amountCents: q.amount_cents,
            estimatedDeadline: q.estimated_deadline,
            notes: q.notes,
            status: q.status,
            createdAt: q.created_at,
          }))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        history: (row.request_status_history ?? [])
          .map((h) => ({
            id: h.id,
            fromStatus: h.from_status,
            toStatus: h.to_status,
            createdAt: h.created_at,
          }))
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
        hasReview: (row.reviews ?? []).length > 0,
      };
    }),
  );
}

export async function respondToQuotation(
  requestId: string,
  quotationId: string,
  decision: 'accepted' | 'rejected',
): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.rpc('respond_to_service_quotation', {
    p_request_id: requestId,
    p_quotation_id: quotationId,
    p_decision: decision,
  });

  if (error) {
    throw new Error('Não foi possível atualizar o status da solicitação.');
  }
}

export async function cancelClientRequest(requestId: string): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.rpc('cancel_service_request', {
    p_request_id: requestId,
  });

  if (error) {
    throw new Error('Não foi possível cancelar a solicitação.');
  }
}

export async function updateClientAccount(
  userId: string,
  payload: {
    fullName: string;
    phone: string;
    whatsapp: string;
    cityId: string | null;
    neighborhoodId: string | null;
    avatarUrl: string | null;
  },
): Promise<void> {
  const client = getSupabaseClient();

  const cleanPhone = payload.phone.replace(/\D/g, '') || null;
  const cleanWhatsapp = payload.whatsapp.replace(/\D/g, '') || null;

  const { error } = await client
    .from('profiles')
    .update({
      full_name: payload.fullName.trim(),
      phone: cleanPhone,
      whatsapp: cleanWhatsapp,
      city_id: payload.cityId,
      neighborhood_id: payload.neighborhoodId,
      avatar_url: payload.avatarUrl,
    })
    .eq('id', userId);

  if (error) {
    throw new Error('Não foi possível atualizar os dados da conta.');
  }
}

export async function createUserReport(payload: {
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  description?: string;
}): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.from('reports').insert({
    reporter_id: payload.reporterId,
    target_type: payload.targetType,
    target_id: payload.targetId,
    reason: payload.reason.trim(),
    description: payload.description?.trim() || null,
  });

  if (error) {
    throw new Error('Não foi possível enviar a denúncia no momento.');
  }
}

export async function isFavoriteProfessional(
  clientId: string,
  professionalId: string,
): Promise<boolean> {
  const client = getSupabaseClient();
  const { data } = await client
    .from('favorites')
    .select('professional_id')
    .eq('client_id', clientId)
    .eq('professional_id', professionalId)
    .maybeSingle();

  return Boolean(data);
}

export async function toggleFavoriteProfessional(
  clientId: string,
  professionalId: string,
  currentlyFavorite: boolean,
): Promise<boolean> {
  const client = getSupabaseClient();

  if (currentlyFavorite) {
    const { error } = await client
      .from('favorites')
      .delete()
      .eq('client_id', clientId)
      .eq('professional_id', professionalId);

    if (error) throw new Error('Não foi possível remover dos favoritos.');
    return false;
  }

  const { error } = await client.from('favorites').insert({
    client_id: clientId,
    professional_id: professionalId,
  });

  if (error) throw new Error('Não foi possível adicionar aos favoritos.');
  return true;
}

export async function listFavoriteProfessionals(
  clientId: string,
): Promise<PublicProfessionalSummary[]> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('favorites')
    .select(
      'professional:professional_profiles(id, profile_id, display_name, avatar_url, cover_url, bio, attendance_type, availability_status, is_verified, rating_avg, rating_count, created_at, city:cities(name, state_uf), neighborhood:neighborhoods(name), professional_categories(is_primary, category:service_categories(name)))',
    )
    .eq('client_id', clientId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error('Não foi possível carregar seus favoritos.');
  }

  const rows = (data ?? []) as unknown as Array<{
    professional: {
      id: string;
      profile_id: string;
      display_name: string;
      avatar_url: string | null;
      cover_url: string | null;
      bio: string;
      attendance_type: PublicProfessionalSummary['attendanceType'];
      availability_status: PublicProfessionalSummary['availabilityStatus'];
      is_verified: boolean;
      rating_avg: number | null;
      rating_count: number;
      created_at: string;
      city: { name: string; state_uf: string } | null;
      neighborhood: { name: string } | null;
      professional_categories: Array<{
        is_primary: boolean;
        category: { name: string } | null;
      }>;
    } | null;
  }>;

  return rows
    .map((r) => r.professional)
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => {
      const primaryCat =
        p.professional_categories?.find((c) => c.is_primary)?.category?.name ??
        p.professional_categories?.[0]?.category?.name ??
        'Prestador de serviços';

      return {
        id: p.id,
        profileId: p.profile_id,
        displayName: p.display_name,
        avatarUrl: p.avatar_url,
        coverUrl: p.cover_url,
        primaryCategory: primaryCat,
        categories: (p.professional_categories ?? [])
          .map((c) => c.category?.name)
          .filter((name): name is string => Boolean(name)),
        bio: p.bio,
        cityName: p.city?.name ?? 'Cidade não informada',
        stateUf: p.city?.state_uf ?? '',
        neighborhoodName: p.neighborhood?.name ?? null,
        attendanceType: p.attendance_type,
        availabilityStatus: p.availability_status,
        isVerified: p.is_verified,
        ratingAvg: p.rating_avg !== null ? Number(p.rating_avg) : null,
        ratingCount: p.rating_count,
        startingPriceCents: null,
        servicesPreview: [],
        memberSince: p.created_at,
      };
    });
}
