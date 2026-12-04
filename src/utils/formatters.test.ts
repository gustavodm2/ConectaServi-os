import { describe, expect, it } from 'vitest';
import {
  formatAvailabilityLabel,
  formatCurrencyFromCents,
  formatRequestStatusLabel,
  formatServicePrice,
} from './formatters';
import { buildWhatsAppUrl } from './whatsapp';

describe('formatters', () => {
  it('formata valores em centavos para BRL', () => {
    expect(formatCurrencyFromCents(15000)).toContain('150,00');
  });

  it('formata preços conforme o tipo de cobrança', () => {
    expect(formatServicePrice('quote', null)).toBe('Sob orçamento');
    expect(formatServicePrice('fixed', 12000)).toContain('120,00');
    expect(formatServicePrice('starting_at', 8000)).toContain('A partir de');
    expect(formatServicePrice('hourly', 9500)).toContain('/hora');
  });

  it('retorna rótulos amigáveis para disponibilidade e status de solicitação', () => {
    expect(formatAvailabilityLabel('available')).toBe('Disponível');
    expect(formatRequestStatusLabel('quoted')).toBe('Orçamento enviado');
    expect(formatRequestStatusLabel('completed')).toBe('Concluída');
  });
});

describe('buildWhatsAppUrl', () => {
  it('gera link wa.me sanitizado com DDI 55 e mensagem codificada', () => {
    const url = buildWhatsAppUrl('(11) 98765-4321', 'Olá, preciso de orçamento');
    expect(url).toBe('https://wa.me/5511987654321?text=Ol%C3%A1%2C%20preciso%20de%20or%C3%A7amento');
  });

  it('retorna null quando número é inválido ou vazio', () => {
    expect(buildWhatsAppUrl(null, 'Olá')).toBeNull();
    expect(buildWhatsAppUrl('12345', 'Olá')).toBeNull();
  });
});
