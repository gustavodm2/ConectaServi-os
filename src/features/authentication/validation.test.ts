import { describe, expect, it } from 'vitest';
import {
  isValidEmail,
  isValidOptionalCpf,
  isValidPassword,
  mapAuthErrorToPortuguese,
  normalizeDigits,
} from './validation';

describe('authentication validation helpers', () => {
  it('valida e-mail e tamanho mínimo de senha', () => {
    expect(isValidEmail('cliente@conecta.com.br')).toBe(true);
    expect(isValidEmail('email-invalido')).toBe(false);
    expect(isValidPassword('12345678')).toBe(true);
    expect(isValidPassword('1234567')).toBe(false);
  });

  it('valida CPF opcional corretamente', () => {
    expect(isValidOptionalCpf('')).toBe(true);
    expect(isValidOptionalCpf('111.111.111-11')).toBe(false);
    expect(isValidOptionalCpf('52998224725')).toBe(true);
    expect(isValidOptionalCpf('52998224720')).toBe(false);
    expect(normalizeDigits('(11) 99999-8888')).toBe('11999998888');
  });

  it('traduz mensagens de erro comuns do Supabase Auth para português', () => {
    expect(mapAuthErrorToPortuguese('Invalid login credentials')).toBe(
      'E-mail ou senha incorretos.',
    );
    expect(mapAuthErrorToPortuguese('User already registered')).toBe(
      'Já existe uma conta cadastrada com este e-mail.',
    );
  });
});
