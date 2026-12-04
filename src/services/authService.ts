import { getSupabaseClient, isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import type { AccountStatus, UserRole } from '@/types/domain';
import { normalizeDigits } from '@/features/authentication/validation';

export interface UserProfile {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  phone: string | null;
  whatsapp: string | null;
  role: UserRole;
  accountStatus: AccountStatus;
  cityId: string | null;
  neighborhoodId: string | null;
  createdAt: string;
}

export interface SignUpPayload {
  fullName: string;
  email: string;
  password: string;
  requestedRole: 'client' | 'professional';
  phone?: string;
  whatsapp?: string;
  cityId?: string;
  neighborhoodId?: string;
  // Campos opcionais de onboarding inicial do profissional
  bio?: string;
  experienceYears?: number | null;
  categoryIds?: string[];
  cpf?: string;
  fullAddress?: string;
}

export interface SignUpResult {
  needsEmailConfirmation: boolean;
}

export async function fetchProfileById(userId: string): Promise<UserProfile | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, full_name, avatar_url, phone, whatsapp, role, account_status, city_id, neighborhood_id, created_at',
    )
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;

  return {
    id: data.id,
    fullName: data.full_name,
    avatarUrl: data.avatar_url,
    phone: data.phone,
    whatsapp: data.whatsapp,
    role: data.role,
    accountStatus: data.account_status,
    cityId: data.city_id,
    neighborhoodId: data.neighborhood_id,
    createdAt: data.created_at,
  };
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function signUpWithEmail(payload: SignUpPayload): Promise<SignUpResult> {
  const client = getSupabaseClient();
  const safeRole = payload.requestedRole === 'professional' ? 'professional' : 'client';

  const { data, error } = await client.auth.signUp({
    email: payload.email.trim(),
    password: payload.password,
    options: {
      emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}entrar`,
      data: {
        full_name: payload.fullName.trim(),
        requested_role: safeRole,
      },
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  const user = data.user;
  const session = data.session;

  // Quando há sessão imediata (confirmação de e-mail desativada), conclui os dados complementares no banco
  if (user && session) {
    const cleanPhone = payload.phone ? normalizeDigits(payload.phone) : null;
    const cleanWhatsapp = payload.whatsapp ? normalizeDigits(payload.whatsapp) : null;

    await client
      .from('profiles')
      .update({
        phone: cleanPhone || null,
        whatsapp: cleanWhatsapp || null,
        city_id: payload.cityId || null,
        neighborhood_id: payload.neighborhoodId || null,
      })
      .eq('id', user.id);

    const cleanCpf = payload.cpf ? normalizeDigits(payload.cpf) : null;
    const cleanAddress = payload.fullAddress?.trim() || null;
    if (cleanCpf || cleanAddress) {
      await client.from('profile_private_data').upsert({
        profile_id: user.id,
        cpf: cleanCpf,
        full_address: cleanAddress,
      });
    }

    if (safeRole === 'professional') {
      const { data: profProfile } = await client
        .from('professional_profiles')
        .update({
          bio: payload.bio?.trim() || '',
          experience_years: payload.experienceYears ?? null,
          city_id: payload.cityId || null,
          neighborhood_id: payload.neighborhoodId || null,
        })
        .eq('profile_id', user.id)
        .select('id')
        .maybeSingle();

      if (profProfile && payload.categoryIds && payload.categoryIds.length > 0) {
        await client.from('professional_categories').insert(
          payload.categoryIds.map((categoryId, index) => ({
            professional_id: profProfile.id,
            category_id: categoryId,
            is_primary: index === 0,
          })),
        );
      }
    }
  }

  return {
    needsEmailConfirmation: !session,
  };
}

export async function signOutCurrentUser(): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}redefinir-senha`,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function updateCurrentUserPassword(newPassword: string): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    throw new Error(error.message);
  }
}
