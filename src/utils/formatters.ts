import type { AvailabilityStatus, PricingType, RequestStatus } from '@/types/domain';

export function formatCurrencyFromCents(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}

export function formatServicePrice(pricingType: PricingType, priceCents: number | null): string {
  if (pricingType === 'quote' || priceCents === null) {
    return 'Sob orçamento';
  }

  const formatted = formatCurrencyFromCents(priceCents);

  switch (pricingType) {
    case 'fixed':
      return formatted;
    case 'starting_at':
      return `A partir de ${formatted}`;
    case 'hourly':
      return `${formatted}/hora`;
  }
}

export function formatAvailabilityLabel(status: AvailabilityStatus): string {
  switch (status) {
    case 'available':
      return 'Disponível';
    case 'busy':
      return 'Agenda parcial';
    case 'unavailable':
      return 'Indisponível no momento';
  }
}

export function formatRequestStatusLabel(status: RequestStatus): string {
  const labels: Record<RequestStatus, string> = {
    pending: 'Pendente',
    viewed: 'Visualizada',
    quoted: 'Orçamento enviado',
    accepted: 'Aceita',
    rejected: 'Recusada',
    in_progress: 'Em andamento',
    completed: 'Concluída',
    cancelled: 'Cancelada',
  };
  return labels[status];
}
