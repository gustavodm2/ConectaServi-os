import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Check,
  ClipboardList,
  Clock,
  MapPin,
  Star,
  X,
} from 'lucide-react';
import { Avatar, Badge, Button, Card, EmptyState, Modal } from '@/components/common';
import {
  cancelClientRequest,
  respondToQuotation,
  type ClientRequestItem,
} from '@/services/clientService';
import type { PreferredPeriod, RequestStatus } from '@/types/domain';
import { formatCurrencyFromCents, formatRequestStatusLabel } from '@/utils/formatters';
import styles from './ClientRequestsTab.module.css';

interface ClientRequestsTabProps {
  requests: ClientRequestItem[];
  onChanged: () => Promise<void>;
}

type RequestTabFilter = 'active' | 'history' | 'all';

const PERIOD_LABELS: Record<PreferredPeriod, string> = {
  morning: 'Manhã',
  afternoon: 'Tarde',
  evening: 'Noite',
  flexible: 'Flexível',
};

const ACTIVE_STATUSES: RequestStatus[] = [
  'pending',
  'viewed',
  'quoted',
  'accepted',
  'in_progress',
];

const STATUS_TONE: Record<RequestStatus, 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
  pending: 'warning',
  viewed: 'info',
  quoted: 'primary',
  accepted: 'success',
  rejected: 'danger',
  in_progress: 'info',
  completed: 'success',
  cancelled: 'neutral',
};

export function ClientRequestsTab({ requests, onChanged }: ClientRequestsTabProps) {
  const [filter, setFilter] = useState<RequestTabFilter>('active');
  const [reviewNoticeRequest, setReviewNoticeRequest] = useState<ClientRequestItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = requests.filter((req) => {
    if (filter === 'active') return ACTIVE_STATUSES.includes(req.status);
    if (filter === 'history') return !ACTIVE_STATUSES.includes(req.status);
    return true;
  });

  async function handleQuotationDecision(
    requestId: string,
    quotationId: string,
    decision: 'accepted' | 'rejected',
  ) {
    setBusyId(quotationId);
    try {
      await respondToQuotation(requestId, quotationId, decision);
      await onChanged();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(requestId: string) {
    const confirmed = window.confirm('Deseja cancelar esta solicitação de orçamento?');
    if (!confirmed) return;

    setBusyId(requestId);
    try {
      await cancelClientRequest(requestId);
      await onChanged();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.filterPills} role="group" aria-label="Filtrar solicitações">
        <button
          type="button"
          className={`${styles.pill} ${filter === 'active' ? styles.pillActive : ''}`}
          onClick={() => setFilter('active')}
        >
          Em andamento ({requests.filter((r) => ACTIVE_STATUSES.includes(r.status)).length})
        </button>
        <button
          type="button"
          className={`${styles.pill} ${filter === 'history' ? styles.pillActive : ''}`}
          onClick={() => setFilter('history')}
        >
          Histórico ({requests.filter((r) => !ACTIVE_STATUSES.includes(r.status)).length})
        </button>
        <button
          type="button"
          className={`${styles.pill} ${filter === 'all' ? styles.pillActive : ''}`}
          onClick={() => setFilter('all')}
        >
          Todas ({requests.length})
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={24} />}
          title="Nenhuma solicitação encontrada"
          description="Encontre um profissional avaliado e solicite seu primeiro orçamento pela plataforma."
          action={
            <Link to="/buscar">
              <Button variant="primary">Buscar profissionais</Button>
            </Link>
          }
        />
      ) : (
        <div className={styles.list}>
          {filtered.map((req) => {
            const latestQuotation = req.quotations[0];

            return (
              <Card key={req.id} padding="md" className={styles.card}>
                <div className={styles.topRow}>
                  <div className={styles.profInfo}>
                    <Avatar
                      src={req.professionalAvatarUrl}
                      name={req.professionalName}
                      size="sm"
                    />
                    <div>
                      <h3 className={styles.title}>{req.title}</h3>
                      <Link
                        to={`/profissionais/${req.professionalId}`}
                        className={styles.profLink}
                      >
                        {req.professionalName}
                      </Link>
                    </div>
                  </div>
                  <Badge tone={STATUS_TONE[req.status]}>
                    {formatRequestStatusLabel(req.status)}
                  </Badge>
                </div>

                <p className={styles.description}>{req.description}</p>

                <div className={styles.metaGrid}>
                  <span className={styles.metaItem}>
                    <MapPin size={14} aria-hidden="true" />
                    <span>{req.addressSummary}</span>
                  </span>
                  {req.desiredDate && (
                    <span className={styles.metaItem}>
                      <Calendar size={14} aria-hidden="true" />
                      <span>
                        {new Intl.DateTimeFormat('pt-BR').format(
                          new Date(`${req.desiredDate}T12:00:00`),
                        )}
                      </span>
                    </span>
                  )}
                  <span className={styles.metaItem}>
                    <Clock size={14} aria-hidden="true" />
                    <span>{PERIOD_LABELS[req.preferredPeriod]}</span>
                  </span>
                </div>

                {req.attachmentUrls.length > 0 && (
                  <div className={styles.photos}>
                    {req.attachmentUrls.map((url) => (
                      <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                        <img src={url} alt="Anexo da solicitação" className={styles.photo} loading="lazy" />
                      </a>
                    ))}
                  </div>
                )}

                {latestQuotation && (
                  <div className={styles.quotationBox}>
                    <div className={styles.quotationHeader}>
                      <strong>
                        Orçamento recebido: {formatCurrencyFromCents(latestQuotation.amountCents)}
                      </strong>
                      <span>Prazo: {latestQuotation.estimatedDeadline}</span>
                    </div>
                    {latestQuotation.notes && (
                      <p className={styles.quotationNotes}>{latestQuotation.notes}</p>
                    )}

                    {req.status === 'quoted' && latestQuotation.status === 'sent' && (
                      <div className={styles.quotationActions}>
                        <Button
                          size="sm"
                          variant="accent"
                          leftIcon={<Check size={14} />}
                          isLoading={busyId === latestQuotation.id}
                          onClick={() =>
                            void handleQuotationDecision(req.id, latestQuotation.id, 'accepted')
                          }
                        >
                          Aceitar orçamento
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<X size={14} />}
                          isLoading={busyId === latestQuotation.id}
                          onClick={() =>
                            void handleQuotationDecision(req.id, latestQuotation.id, 'rejected')
                          }
                        >
                          Recusar
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {req.history.length > 0 && (
                  <details className={styles.historyDetails}>
                    <summary>Histórico de atualizações ({req.history.length})</summary>
                    <ul className={styles.historyList}>
                      {req.history.map((item) => (
                        <li key={item.id}>
                          <span>{formatRequestStatusLabel(item.toStatus)}</span>
                          <span>
                            {new Intl.DateTimeFormat('pt-BR', {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            }).format(new Date(item.createdAt))}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}

                <div className={styles.footerActions}>
                  {(req.status === 'pending' || req.status === 'viewed') && (
                    <Button
                      size="sm"
                      variant="ghost"
                      isLoading={busyId === req.id}
                      onClick={() => void handleCancel(req.id)}
                    >
                      Cancelar solicitação
                    </Button>
                  )}

                  {req.status === 'completed' && !req.hasReview && (
                    <Button
                      size="sm"
                      variant="primary"
                      leftIcon={<Star size={14} />}
                      onClick={() => setReviewNoticeRequest(req)}
                    >
                      Avaliar profissional
                    </Button>
                  )}

                  {req.hasReview && <Badge tone="success">Serviço avaliado</Badge>}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(reviewNoticeRequest)}
        onClose={() => setReviewNoticeRequest(null)}
        title="Avaliar profissional"
      >
        <p className={styles.modalText}>
          Esta solicitação concluída com{' '}
          <strong>{reviewNoticeRequest?.professionalName}</strong> já está elegível no banco de
          dados para avaliação verificada. O formulário completo de notas (geral, qualidade,
          pontualidade, atendimento e custo-benefício) será habilitado na <strong>Fase 7</strong>.
        </p>
        <div style={{ marginTop: 16 }}>
          <Button variant="primary" fullWidth onClick={() => setReviewNoticeRequest(null)}>
            Entendi
          </Button>
        </div>
      </Modal>
    </div>
  );
}
