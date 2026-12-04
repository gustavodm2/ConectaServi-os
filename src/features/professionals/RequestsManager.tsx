import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  MapPin,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal } from '@/components/common';
import { parseBrlToCents } from '@/features/professionals/validation';
import {
  sendRequestQuotation,
  updateProfessionalRequestStatus,
  type ReceivedServiceRequest,
} from '@/services/professionalDashboardService';
import type { PreferredPeriod, RequestStatus } from '@/types/domain';
import { formatCurrencyFromCents, formatRequestStatusLabel } from '@/utils/formatters';
import styles from './RequestsManager.module.css';

interface RequestsManagerProps {
  professionalId: string;
  requests: ReceivedServiceRequest[];
  onChanged: () => Promise<void>;
}

const PERIOD_LABELS: Record<PreferredPeriod, string> = {
  morning: 'Manhã',
  afternoon: 'Tarde',
  evening: 'Noite',
  flexible: 'Horário flexível',
};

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

export function RequestsManager({
  professionalId,
  requests,
  onChanged,
}: RequestsManagerProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | RequestStatus>('all');
  const [quoteTarget, setQuoteTarget] = useState<ReceivedServiceRequest | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const filtered =
    statusFilter === 'all' ? requests : requests.filter((r) => r.status === statusFilter);

  function openQuotationModal(req: ReceivedServiceRequest) {
    setQuoteTarget(req);
    setAmountInput('');
    setDeadline('');
    setNotes('');
    setErrorMessage(null);
  }

  async function handleStatusAction(
    requestId: string,
    nextStatus: Extract<RequestStatus, 'viewed' | 'rejected' | 'in_progress' | 'completed'>,
  ) {
    await updateProfessionalRequestStatus(requestId, nextStatus);
    await onChanged();
  }

  async function handleSendQuotation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quoteTarget) return;
    setErrorMessage(null);

    const amountCents = parseBrlToCents(amountInput);
    if (amountCents === null || amountCents <= 0) {
      setErrorMessage('Informe um valor válido para o orçamento.');
      return;
    }
    if (deadline.trim().length < 2) {
      setErrorMessage('Informe o prazo estimado (ex.: 2 dias úteis ou no mesmo dia).');
      return;
    }

    setSubmitting(true);
    try {
      await sendRequestQuotation({
        requestId: quoteTarget.id,
        professionalId,
        amountCents,
        estimatedDeadline: deadline,
        notes,
      });
      await onChanged();
      setQuoteTarget(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Falha ao enviar orçamento.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerRow}>
        <div>
          <h2 className={styles.title}>Solicitações recebidas ({requests.length})</h2>
          <p className={styles.subtitle}>
            Acompanhe pedidos, envie orçamentos e registre cada etapa do atendimento.
          </p>
        </div>

        <select
          aria-label="Filtrar solicitações por status"
          className={styles.select}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | RequestStatus)}
        >
          <option value="all">Todos os status</option>
          <option value="pending">Pendente</option>
          <option value="viewed">Visualizada</option>
          <option value="quoted">Orçamento enviado</option>
          <option value="accepted">Aceita</option>
          <option value="in_progress">Em andamento</option>
          <option value="completed">Concluída</option>
          <option value="rejected">Recusada</option>
          <option value="cancelled">Cancelada</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={24} />}
          title="Nenhuma solicitação neste filtro"
          description="Quando clientes solicitarem orçamentos no seu perfil, os pedidos aparecerão aqui."
        />
      ) : (
        <div className={styles.list}>
          {filtered.map((req) => (
            <Card key={req.id} padding="md" className={styles.card}>
              <div className={styles.cardTop}>
                <div>
                  <h3 className={styles.reqTitle}>{req.title}</h3>
                  <span className={styles.date}>
                    Recebida em{' '}
                    {new Intl.DateTimeFormat('pt-BR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    }).format(new Date(req.createdAt))}
                  </span>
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
                      Data desejada:{' '}
                      {new Intl.DateTimeFormat('pt-BR').format(new Date(`${req.desiredDate}T12:00:00`))}
                    </span>
                  </span>
                )}
                <span className={styles.metaItem}>
                  <Clock size={14} aria-hidden="true" />
                  <span>Período: {PERIOD_LABELS[req.preferredPeriod]}</span>
                </span>
              </div>

              {req.additionalNotes && (
                <p className={styles.notes}>
                  <strong>Observações do cliente:</strong> {req.additionalNotes}
                </p>
              )}

              {req.attachmentUrls.length > 0 && (
                <div className={styles.photos}>
                  {req.attachmentUrls.map((url) => (
                    <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                      <img src={url} alt="Foto enviada pelo cliente" className={styles.photo} loading="lazy" />
                    </a>
                  ))}
                </div>
              )}

              {req.quotations.length > 0 && (
                <div className={styles.quotationsBox}>
                  <p className={styles.subLabel}>Orçamentos enviados</p>
                  {req.quotations.map((q) => (
                    <div key={q.id} className={styles.quotationRow}>
                      <span>
                        <strong>{formatCurrencyFromCents(q.amountCents)}</strong> · Prazo:{' '}
                        {q.estimatedDeadline}
                      </span>
                      {q.notes && <span className={styles.quotationNotes}>{q.notes}</span>}
                    </div>
                  ))}
                </div>
              )}

              {req.history.length > 0 && (
                <details className={styles.historyDetails}>
                  <summary>Histórico de status ({req.history.length})</summary>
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

              <div className={styles.actions}>
                {req.status === 'pending' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleStatusAction(req.id, 'viewed')}
                  >
                    Marcar como visualizada
                  </Button>
                )}

                {(req.status === 'pending' || req.status === 'viewed' || req.status === 'quoted') && (
                  <>
                    <Button
                      size="sm"
                      variant="primary"
                      leftIcon={<FileText size={14} />}
                      onClick={() => openQuotationModal(req)}
                    >
                      {req.status === 'quoted' ? 'Enviar novo orçamento' : 'Enviar orçamento'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void handleStatusAction(req.id, 'rejected')}
                    >
                      Recusar
                    </Button>
                  </>
                )}

                {req.status === 'accepted' && (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => void handleStatusAction(req.id, 'in_progress')}
                  >
                    Iniciar atendimento
                  </Button>
                )}

                {(req.status === 'accepted' || req.status === 'in_progress') && (
                  <Button
                    size="sm"
                    variant="accent"
                    leftIcon={<CheckCircle2 size={14} />}
                    onClick={() => void handleStatusAction(req.id, 'completed')}
                  >
                    Registrar conclusão
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(quoteTarget)}
        onClose={() => setQuoteTarget(null)}
        title="Enviar orçamento"
      >
        <form onSubmit={handleSendQuotation} className={styles.form} noValidate>
          {errorMessage && (
            <div className={styles.alertError} role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {quoteTarget && (
            <p className={styles.modalContext}>
              Solicitação: <strong>{quoteTarget.title}</strong>
            </p>
          )}

          <Input
            label="Valor do orçamento (R$)"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder="Ex.: 220,00"
            required
          />

          <Input
            label="Prazo estimado"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            placeholder="Ex.: 1 dia útil / amanhã pela manhã"
            required
          />

          <div className={styles.field}>
            <label htmlFor="quote-notes" className={styles.label}>
              Observações e condições (opcional)
            </label>
            <textarea
              id="quote-notes"
              rows={3}
              className={styles.textarea}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Descreva materiais inclusos, garantia ou detalhes da visita..."
            />
          </div>

          <Button type="submit" variant="accent" fullWidth isLoading={submitting}>
            Enviar orçamento ao cliente
          </Button>
        </form>
      </Modal>
    </div>
  );
}
