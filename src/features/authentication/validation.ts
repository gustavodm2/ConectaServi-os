export function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPassword(password: string): boolean {
  return password.length >= 8;
}

export function isValidOptionalCpf(rawCpf: string): boolean {
  const digits = normalizeDigits(rawCpf);
  if (!digits) return true;
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += Number(digits[i]) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  if (remainder !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i += 1) {
    sum += Number(digits[i]) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  return remainder === Number(digits[10]);
}

export function mapAuthErrorToPortuguese(errorMessage: string | undefined): string {
  const normalized = (errorMessage ?? '').toLowerCase();

  if (normalized.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos.';
  }
  if (normalized.includes('email not confirmed')) {
    return 'Confirme seu e-mail pelo link enviado antes de entrar.';
  }
  if (normalized.includes('already registered') || normalized.includes('already exists')) {
    return 'Já existe uma conta cadastrada com este e-mail.';
  }
  if (normalized.includes('password should be at least')) {
    return 'A senha precisa ter pelo menos 8 caracteres.';
  }
  if (normalized.includes('rate limit') || normalized.includes('too many requests')) {
    return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
  }
  if (normalized.includes('supabase não configurado')) {
    return 'Autenticação indisponível: configure as variáveis do Supabase em .env.local.';
  }

  return 'Não foi possível concluir a operação. Verifique os dados e tente novamente.';
}
