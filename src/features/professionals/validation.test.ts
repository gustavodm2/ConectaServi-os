import { describe, expect, it } from 'vitest';
import { validateImageFile } from '@/services/storageService';
import type { ReviewItem } from '@/types/domain';
import {
  buildMonthlyRatingEvolution,
  formatCentsForInput,
  parseBrlToCents,
  validateServicePayload,
} from './validation';

describe('professionals validation & storage helpers', () => {
  it('converte valores em BRL para centavos e vice-versa', () => {
    expect(parseBrlToCents('150,00')).toBe(15000);
    expect(parseBrlToCents('1.250,50')).toBe(125050);
    expect(formatCentsForInput(15000)).toBe('150,00');
  });

  it('valida regras de serviço conforme tipo de cobrança', () => {
    expect(
      validateServicePayload({
        title: 'Instalar tomada',
        categoryId: 'cat-eletricista',
        pricingType: 'quote',
        priceCents: null,
      }),
    ).toBeNull();

    expect(
      validateServicePayload({
        title: 'Instalar tomada',
        categoryId: 'cat-eletricista',
        pricingType: 'fixed',
        priceCents: null,
      }),
    ).toMatch(/Informe um valor maior que zero/);
  });

  it('agrupa evolução mensal de avaliações em ordem cronológica', () => {
    const reviews: ReviewItem[] = [
      {
        id: '1',
        requestId: 'r1',
        clientName: 'A',
        clientAvatarUrl: null,
        overallRating: 5,
        qualityRating: 5,
        punctualityRating: 5,
        communicationRating: 5,
        valueRating: 5,
        comment: null,
        photoUrls: [],
        createdAt: '2026-02-10T10:00:00Z',
      },
      {
        id: '2',
        requestId: 'r2',
        clientName: 'B',
        clientAvatarUrl: null,
        overallRating: 3,
        qualityRating: 3,
        punctualityRating: 3,
        communicationRating: 3,
        valueRating: 3,
        comment: null,
        photoUrls: [],
        createdAt: '2026-01-10T10:00:00Z',
      },
    ];

    const evolution = buildMonthlyRatingEvolution(reviews);
    expect(evolution).toHaveLength(2);
    expect(evolution[0].monthKey).toBe('2026-01');
    expect(evolution[0].average).toBe(3);
    expect(evolution[1].monthKey).toBe('2026-02');
    expect(evolution[1].average).toBe(5);
  });

  it('rejeita arquivos com formato ou tamanho inválidos no upload', () => {
    const invalidType = new File(['abc'], 'doc.pdf', { type: 'application/pdf' });
    expect(validateImageFile(invalidType)).toMatch(/Formato inválido/);

    const validImage = new File(['abc'], 'foto.webp', { type: 'image/webp' });
    expect(validateImageFile(validImage)).toBeNull();
  });
});
