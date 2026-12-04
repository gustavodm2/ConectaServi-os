import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertCircle, CheckCircle2, LogIn } from 'lucide-react';
import { Button, Input, Modal } from '@/components/common';
import { ImageUploadInput } from '@/components/forms/ImageUploadInput';
import { useAuthContext } from '@/contexts/AuthContext';
import { useLocationContext } from '@/contexts/LocationContext';
import { validateQuoteRequest } from '@/features/requests/validation';
import { createServiceRequest } from '@/services/clientService';
import { listNeighborhoodsByCity } from '@/services/professionalsService';
import { uploadUserImage } from '@/services/storageService';
import type {
  Neighborhood,
  PreferredPeriod,
  ProfessionalProfileDetail,
  ServiceItem,
} from '@/types/domain';
import styles from './RequestQuoteModal.module.css';

interface RequestQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  professional: ProfessionalProfileDetail;
  initialService: ServiceItem | null;
}

export function RequestQuoteModal({
  isOpen,
  onClose,
  professional,
  initialService,
}: RequestQuoteModalProps) {
  const location = useLocation();
  const { user, profile, isAuthenticated } = useAuthContext();
  const { cities, selectedCity } = useLocationContext();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [addressSummary, setAddressSummary] = useState('');
  const [cityId, setCityId] = useState(profile?.cityId || selectedCity.id);
  const [neighborhoodId, setNeighborhoodId] = useState(profile?.neighborhoodId || '');
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [desiredDate, setDesiredDate] = useState('');
  const [preferredPeriod, setPreferredPeriod] = useState<PreferredPeriod>('flexible');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [attachmentPaths, setAttachmentPaths] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdRequestId, setCreatedRequestId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(initialService ? initialService.title : '');
    setDescription('');
    setAddressSummary('');
    setDesiredDate('');
    setPreferredPeriod('flexible');
    setAdditionalNotes('');
    setAttachmentPaths([]);
    setErrorMessage(null);
    setCreatedRequestId(null);
  }, [isOpen, initialService]);

  useEffect(() => {
    if (!cityId) return;
    listNeighborhoodsByCity(cityId).then(setNeighborhoods);
  }, [cityId]);

  async function handleUploadPhotos(files: File[]) {
    if (!user) return;
    const uploads = await Promise.all(
      files.map((file) => uploadUserImage('request-attachments', user.id, file, 'requests')),
    );
    setAttachmentPaths((prev) => [...prev, ...uploads.map((u) => u.path)]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setErrorMessage(null);

    const validationError = validateQuoteRequest({
      title,
      description,
      addressSummary,
      desiredDate,
    });

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const id = await createServiceRequest({
        clientId: user.id,
        professionalId: professional.id,
        serviceId: initialService?.id ?? null,
        title,
        description,
        addressSummary,
        cityId: cityId || null,
        neighborhoodId: neighborhoodId || null,
        desiredDate: desiredDate || null,
        preferredPeriod,
        additionalNotes,
        attachmentPaths,
      });
      setCreatedRequestId(id);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível enviar sua solicitação.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  const isSelfRequest = Boolean(user && user.id === professional.profileId);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Solicitar orçamento">
      {!isAuthenticated ? (
        <div className={styles.noticeBox}>
          <p className={styles.noticeText}>
            Para enviar uma solicitação de orçamento para <strong>{professional.displayName}</strong> e
            acompanhar as respostas com segurança, entre ou crie sua conta gratuita.
          </p>
          <Link to="/entrar" state={{ from: location }}>
            <Button variant="primary" fullWidth leftIcon={<LogIn size={16} />}>
              Entrar ou criar conta
            </Button>
          </Link>
        </div>
      ) : isSelfRequest ? (
        <div className={styles.noticeBox}>
          <p className={styles.noticeText}>
            Você está visualizando o seu próprio perfil profissional. Não é possível enviar uma
            solicitação de orçamento para si mesmo.
          </p>
          <Button variant="secondary" fullWidth onClick={onClose}>
            Fechar
          </Button>
        </div>
      ) : createdRequestId ? (
        <div className={styles.noticeBox}>
          <div className={styles.alertSuccess} role="status">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>Solicitação enviada com sucesso para {professional.displayName}!</span>
          </div>
          <p className={styles.noticeText}>
            Você pode acompanhar quando o profissional visualizar seu pedido, enviar o orçamento e
            atualizar o andamento na área de solicitações.
          </p>
          <Link to="/cliente/solicitacoes" onClick={onClose}>
            <Button variant="primary" fullWidth>
              Acompanhar minhas solicitações
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          {errorMessage && (
            <div className={styles.alertError} role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <p className={styles.context}>
            Profissional: <strong>{professional.displayName}</strong>
          </p>

          <Input
            label="Tipo de serviço"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex.: Instalação de chuveiro 220v"
            required
          />

          <div className={styles.field}>
            <label htmlFor="req-desc" className={styles.label}>
              Descrição do problema ou necessidade
            </label>
            <textarea
              id="req-desc"
              rows={3}
              className={styles.textarea}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalhe o que precisa ser feito, medidas aproximadas ou urgência..."
              required
            />
          </div>

          <Input
            label="Endereço ou região do atendimento"
            value={addressSummary}
            onChange={(e) => setAddressSummary(e.target.value)}
            placeholder="Ex.: Rua Teodoro Sampaio, próximo ao metrô"
            required
          />

          <div className={styles.twoCols}>
            <div className={styles.field}>
              <label htmlFor="req-city" className={styles.label}>
                Cidade
              </label>
              <select
                id="req-city"
                className={styles.select}
                value={cityId}
                onChange={(e) => {
                  setCityId(e.target.value);
                  setNeighborhoodId('');
                }}
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}, {c.stateUf}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="req-neighborhood" className={styles.label}>
                Bairro
              </label>
              <select
                id="req-neighborhood"
                className={styles.select}
                value={neighborhoodId}
                onChange={(e) => setNeighborhoodId(e.target.value)}
              >
                <option value="">Selecione (opcional)</option>
                {neighborhoods.map((nb) => (
                  <option key={nb.id} value={nb.id}>
                    {nb.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.twoCols}>
            <Input
              label="Data desejada (opcional)"
              type="date"
              value={desiredDate}
              onChange={(e) => setDesiredDate(e.target.value)}
            />

            <div className={styles.field}>
              <label htmlFor="req-period" className={styles.label}>
                Período de preferência
              </label>
              <select
                id="req-period"
                className={styles.select}
                value={preferredPeriod}
                onChange={(e) => setPreferredPeriod(e.target.value as PreferredPeriod)}
              >
                <option value="flexible">Flexível</option>
                <option value="morning">Manhã</option>
                <option value="afternoon">Tarde</option>
                <option value="evening">Noite</option>
              </select>
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="req-notes" className={styles.label}>
              Informações adicionais (opcional)
            </label>
            <textarea
              id="req-notes"
              rows={2}
              className={styles.textarea}
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="Ex.: Condomínio exige cadastro na portaria..."
            />
          </div>

          <ImageUploadInput
            label="Anexar fotos do local ou problema (opcional)"
            hint="Fotos privadas visíveis apenas para você e o profissional escolhido (até 5 MB)"
            multiple
            onSelectFiles={handleUploadPhotos}
          />

          {attachmentPaths.length > 0 && (
            <p className={styles.uploadedNote}>
              {attachmentPaths.length}{' '}
              {attachmentPaths.length === 1 ? 'foto anexada' : 'fotos anexadas'}.
            </p>
          )}

          <Button type="submit" variant="accent" fullWidth isLoading={submitting}>
            Enviar solicitação de orçamento
          </Button>
        </form>
      )}
    </Modal>
  );
}
