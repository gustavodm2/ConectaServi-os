import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Edit3,
  Eye,
  EyeOff,
  PlusCircle,
  Trash2,
  Wrench,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal } from '@/components/common';
import { ImageUploadInput } from '@/components/forms/ImageUploadInput';
import {
  formatCentsForInput,
  parseBrlToCents,
  validateServicePayload,
} from '@/features/professionals/validation';
import {
  removeServiceImage,
  softDeleteService,
  toggleServiceActiveState,
  upsertProfessionalService,
  type ManagedServiceItem,
} from '@/services/professionalDashboardService';
import { listActiveCategories } from '@/services/professionalsService';
import { uploadUserImage } from '@/services/storageService';
import type { PricingType, ServiceCategory } from '@/types/domain';
import { formatServicePrice } from '@/utils/formatters';
import styles from './ServicesManager.module.css';

interface ServicesManagerProps {
  professionalId: string;
  userId: string;
  services: ManagedServiceItem[];
  onChanged: () => Promise<void>;
}

export function ServicesManager({
  professionalId,
  userId,
  services,
  onChanged,
}: ServicesManagerProps) {
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ManagedServiceItem | null>(null);

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [pricingType, setPricingType] = useState<PricingType>('starting_at');
  const [priceInput, setPriceInput] = useState('');
  const [serviceRegion, setServiceRegion] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    listActiveCategories().then((cats) => {
      setCategories(cats);
      if (cats.length > 0 && !categoryId) {
        setCategoryId(cats[0].id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openNewModal() {
    setEditingService(null);
    setTitle('');
    setCategoryId(categories[0]?.id ?? '');
    setDescription('');
    setPricingType('starting_at');
    setPriceInput('');
    setServiceRegion('');
    setIsAvailable(true);
    setUploadedUrls([]);
    setErrorMessage(null);
    setModalOpen(true);
  }

  function openEditModal(service: ManagedServiceItem) {
    setEditingService(service);
    setTitle(service.title);
    setCategoryId(service.categoryId);
    setDescription(service.description);
    setPricingType(service.pricingType);
    setPriceInput(formatCentsForInput(service.priceCents));
    setServiceRegion(service.serviceRegion);
    setIsAvailable(service.isAvailable);
    setUploadedUrls([]);
    setErrorMessage(null);
    setModalOpen(true);
  }

  async function handleUploadImages(files: File[]) {
    const uploaded = await Promise.all(
      files.map((file) => uploadUserImage('service-images', userId, file, 'services')),
    );
    const urls = uploaded.map((u) => u.publicUrl).filter((u): u is string => Boolean(u));
    setUploadedUrls((prev) => [...prev, ...urls]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsedCents = pricingType === 'quote' ? null : parseBrlToCents(priceInput);
    const validationError = validateServicePayload({
      title,
      categoryId,
      pricingType,
      priceCents: parsedCents,
    });

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSaving(true);
    try {
      await upsertProfessionalService(professionalId, {
        id: editingService?.id,
        title,
        categoryId,
        description,
        pricingType,
        priceCents: parsedCents,
        serviceRegion,
        isAvailable,
        newImageUrls: uploadedUrls,
      });

      await onChanged();
      setModalOpen(false);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Não foi possível salvar o serviço.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(service: ManagedServiceItem) {
    await toggleServiceActiveState(service.id, !service.isActive);
    await onChanged();
  }

  async function handleSoftDelete(service: ManagedServiceItem) {
    const confirmed = window.confirm(
      `Deseja remover "${service.title}" do catálogo? Solicitações históricas continuarão preservadas.`,
    );
    if (!confirmed) return;

    await softDeleteService(service.id);
    await onChanged();
  }

  async function handleDeleteExistingImage(imageId: string) {
    await removeServiceImage(imageId);
    await onChanged();
    if (editingService) {
      setEditingService({
        ...editingService,
        images: editingService.images.filter((img) => img.id !== imageId),
      });
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerRow}>
        <div>
          <h2 className={styles.title}>Meus serviços ({services.length})</h2>
          <p className={styles.subtitle}>
            Cadastre seus serviços com preços transparentes e fotos reais dos seus trabalhos.
          </p>
        </div>

        <Button variant="accent" leftIcon={<PlusCircle size={16} />} onClick={openNewModal}>
          Novo serviço
        </Button>
      </div>

      {services.length === 0 ? (
        <EmptyState
          icon={<Wrench size={24} />}
          title="Nenhum serviço cadastrado ainda"
          description="Adicione seus serviços para aparecer nas buscas por serviço e facilitar pedidos de orçamento."
          action={
            <Button variant="primary" leftIcon={<PlusCircle size={16} />} onClick={openNewModal}>
              Cadastrar primeiro serviço
            </Button>
          }
        />
      ) : (
        <div className={styles.grid}>
          {services.map((service) => (
            <Card key={service.id} padding="md" className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <span className={styles.category}>{service.categoryName}</span>
                  <h3 className={styles.serviceTitle}>{service.title}</h3>
                </div>
                <Badge tone={service.isActive ? 'success' : 'neutral'}>
                  {service.isActive ? 'Ativo' : 'Desativado'}
                </Badge>
              </div>

              <p className={styles.description}>{service.description || 'Sem descrição detalhada.'}</p>

              {service.images.length > 0 && (
                <div className={styles.thumbs}>
                  {service.images.slice(0, 4).map((img) => (
                    <img
                      key={img.id}
                      src={img.storagePath}
                      alt={service.title}
                      className={styles.thumb}
                      loading="lazy"
                    />
                  ))}
                </div>
              )}

              <div className={styles.priceRow}>
                <strong>{formatServicePrice(service.pricingType, service.priceCents)}</strong>
                {service.serviceRegion && (
                  <span className={styles.region}>{service.serviceRegion}</span>
                )}
              </div>

              <div className={styles.cardActions}>
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Edit3 size={14} />}
                  onClick={() => openEditModal(service)}
                >
                  Editar
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={service.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                  onClick={() => void handleToggleActive(service)}
                >
                  {service.isActive ? 'Desativar' : 'Ativar'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<Trash2 size={14} />}
                  onClick={() => void handleSoftDelete(service)}
                >
                  Excluir
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingService ? 'Editar serviço' : 'Cadastrar serviço'}
      >
        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          {errorMessage && (
            <div className={styles.alertError} role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <Input
            label="Nome do serviço"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex.: Instalação de chuveiro elétrico"
            required
          />

          <div className={styles.field}>
            <label htmlFor="srv-category" className={styles.label}>
              Categoria
            </label>
            <select
              id="srv-category"
              className={styles.select}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="srv-description" className={styles.label}>
              Descrição
            </label>
            <textarea
              id="srv-description"
              rows={3}
              className={styles.textarea}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explique o que está incluído, materiais necessários e condições..."
            />
          </div>

          <div className={styles.twoCols}>
            <div className={styles.field}>
              <label htmlFor="srv-pricing" className={styles.label}>
                Tipo de cobrança
              </label>
              <select
                id="srv-pricing"
                className={styles.select}
                value={pricingType}
                onChange={(e) => setPricingType(e.target.value as PricingType)}
              >
                <option value="fixed">Preço fixo</option>
                <option value="starting_at">A partir de</option>
                <option value="hourly">Por hora</option>
                <option value="quote">Sob orçamento</option>
              </select>
            </div>

            {pricingType !== 'quote' && (
              <Input
                label="Valor (R$)"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                placeholder="Ex.: 120,00"
              />
            )}
          </div>

          <Input
            label="Região de atendimento"
            value={serviceRegion}
            onChange={(e) => setServiceRegion(e.target.value)}
            placeholder="Ex.: Zona Oeste e Centro"
          />

          <label className={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
            />
            <span>Disponível para receber solicitações</span>
          </label>

          {editingService && editingService.images.length > 0 && (
            <div className={styles.field}>
              <span className={styles.label}>Fotos atuais</span>
              <div className={styles.existingPhotos}>
                {editingService.images.map((img) => (
                  <div key={img.id} className={styles.existingPhotoItem}>
                    <img src={img.storagePath} alt="" className={styles.thumb} />
                    <button
                      type="button"
                      className={styles.removePhotoBtn}
                      onClick={() => void handleDeleteExistingImage(img.id)}
                      aria-label="Remover foto"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <ImageUploadInput
            label="Adicionar fotos do serviço"
            multiple
            onSelectFiles={handleUploadImages}
          />

          {uploadedUrls.length > 0 && (
            <p className={styles.uploadedNote}>
              {uploadedUrls.length} {uploadedUrls.length === 1 ? 'nova foto pronta' : 'novas fotos prontas'} para salvar.
            </p>
          )}

          <Button type="submit" variant="primary" fullWidth isLoading={saving}>
            {editingService ? 'Salvar alterações' : 'Publicar serviço'}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
