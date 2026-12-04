import type { PricingType, ReviewItem } from '@/types/domain';

export function parseBrlToCents(rawValue: string): number | null {
  const cleaned = rawValue.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return null;

  // Normaliza formatos pt-BR (1.234,56) ou ponto decimal (120.50)
  const normalized = cleaned.includes(',')
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned;

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
}

export function formatCentsForInput(cents: number | null): string {
  if (cents === null) return '';
  return (cents / 100).toFixed(2).replace('.', ',');
}

export function validateServicePayload(input: {
  title: string;
  categoryId: string;
  pricingType: PricingType;
  priceCents: number | null;
}): string | null {
  if (input.title.trim().length < 3) {
    return 'Informe um nome de serviço com pelo menos 3 caracteres.';
  }
  if (!input.categoryId) {
    return 'Selecione uma categoria para o serviço.';
  }
  if (input.pricingType !== 'quote' && (input.priceCents === null || input.priceCents <= 0)) {
    return 'Informe um valor maior que zero ou escolha a opção "Sob orçamento".';
  }
  return null;
}

export interface MonthlyRatingPoint {
  monthKey: string;
  label: string;
  average: number;
  count: number;
}

export function buildMonthlyRatingEvolution(reviews: ReviewItem[]): MonthlyRatingPoint[] {
  const buckets = new Map<string, { sum: number; count: number; date: Date }>();

  for (const review of reviews) {
    const date = new Date(review.createdAt);
    if (Number.isNaN(date.getTime())) continue;
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
    const existing = buckets.get(key) ?? { sum: 0, count: 0, date };
    existing.sum += review.overallRating;
    existing.count += 1;
    buckets.set(key, existing);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, entry]) => ({
      monthKey,
      label: new Intl.DateTimeFormat('pt-BR', {
        month: 'short',
        year: '2-digit',
        timeZone: 'UTC',
      }).format(entry.date),
      average: Number((entry.sum / entry.count).toFixed(2)),
      count: entry.count,
    }));
}
