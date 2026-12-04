import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Avatar, Button, Card, Input } from '@/components/common';
import { ImageUploadInput } from '@/components/forms/ImageUploadInput';
import { useLocationContext } from '@/contexts/LocationContext';
import {
  saveProfessionalProfile,
  type OwnProfessionalProfile,
} from '@/services/professionalDashboardService';
import { listActiveCategories, listNeighborhoodsByCity } from '@/services/professionalsService';
import { uploadUserImage } from '@/services/storageService';
import type {
  AttendanceType,
  AvailabilityStatus,
  Neighborhood,
  ServiceCategory,
} from '@/types/domain';
import styles from './ProfileSettingsForm.module.css';

interface ProfileSettingsFormProps {
  profile: OwnProfessionalProfile;
  onSaved: () => Promise<void>;
}

export function ProfileSettingsForm({ profile, onSaved }: ProfileSettingsFormProps) {
  const { cities } = useLocationContext();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [experienceYears, setExperienceYears] = useState(
    profile.experienceYears !== null ? String(profile.experienceYears) : '',
  );
  const [cityId, setCityId] = useState(profile.cityId || cities[0]?.id || '');
  const [neighborhoodId, setNeighborhoodId] = useState(profile.neighborhoodId || '');
  const [serviceAreaDescription, setServiceAreaDescription] = useState(
    profile.serviceAreaDescription,
  );
  const [attendanceType, setAttendanceType] = useState<AttendanceType>(profile.attendanceType);
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>(
    profile.availabilityStatus,
  );
  const [showWhatsappPublicly, setShowWhatsappPublicly] = useState(profile.showWhatsappPublicly);
  const [publicWhatsapp, setPublicWhatsapp] = useState(
    profile.publicWhatsapp || profile.profileWhatsapp || '',
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatarUrl);
  const [coverUrl, setCoverUrl] = useState<string | null>(profile.coverUrl);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(profile.categoryIds);

  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    listActiveCategories().then(setCategories);
  }, []);

  useEffect(() => {
    if (!cityId) return;
    listNeighborhoodsByCity(cityId).then(setNeighborhoods);
  }, [cityId]);

  function toggleCategory(catId: string) {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId],
    );
  }

  async function handleAvatarUpload(files: File[]) {
    const uploaded = await uploadUserImage('avatars', profile.profileId, files[0], 'avatar');
    if (uploaded.publicUrl) {
      setAvatarUrl(uploaded.publicUrl);
    }
  }

  async function handleCoverUpload(files: File[]) {
    const uploaded = await uploadUserImage(
      'professional-covers',
      profile.profileId,
      files[0],
      'cover',
    );
    if (uploaded.publicUrl) {
      setCoverUrl(uploaded.publicUrl);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (displayName.trim().length < 3) {
      setErrorMessage('Informe seu nome de exibição profissional (mínimo 3 caracteres).');
      return;
    }
    if (selectedCategories.length === 0) {
      setErrorMessage('Selecione pelo menos uma categoria de atuação.');
      return;
    }
    if (showWhatsappPublicly && publicWhatsapp.replace(/\D/g, '').length < 10) {
      setErrorMessage('Informe um número de WhatsApp válido com DDD para exibição pública.');
      return;
    }

    setSaving(true);
    try {
      const parsedExp = experienceYears.trim() ? Number(experienceYears) : null;
      await saveProfessionalProfile(profile.id, profile.profileId, {
        displayName,
        bio,
        experienceYears: parsedExp !== null && Number.isFinite(parsedExp) ? parsedExp : null,
        cityId: cityId || null,
        neighborhoodId: neighborhoodId || null,
        serviceAreaDescription,
        attendanceType,
        availabilityStatus,
        showWhatsappPublicly,
        publicWhatsapp: showWhatsappPublicly ? publicWhatsapp : null,
        avatarUrl,
        coverUrl,
        categoryIds: selectedCategories,
      });

      await onSaved();
      setSuccessMessage('Perfil profissional atualizado com sucesso.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao salvar perfil.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card padding="lg">
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <h2 className={styles.title}>Perfil público e privacidade</h2>

        {errorMessage && (
          <div className={styles.alertError} role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className={styles.alertSuccess} role="status">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
        )}

        <div className={styles.mediaGrid}>
          <div className={styles.mediaBox}>
            <Avatar src={avatarUrl} name={displayName || 'Profissional'} size="xl" />
            <ImageUploadInput
              label="Alterar foto de perfil"
              onSelectFiles={handleAvatarUpload}
            />
          </div>

          <div className={styles.mediaBox}>
            {coverUrl ? (
              <img src={coverUrl} alt="Capa do perfil" className={styles.coverPreview} />
            ) : (
              <div className={styles.coverEmpty}>Sem foto de capa</div>
            )}
            <ImageUploadInput
              label="Enviar foto de capa"
              onSelectFiles={handleCoverUpload}
            />
          </div>
        </div>

        <Input
          label="Nome profissional exibido"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          required
        />

        <div className={styles.field}>
          <span className={styles.label}>Categorias de atuação (a primeira será a principal)</span>
          <div className={styles.chips}>
            {categories.map((cat) => {
              const selected = selectedCategories.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className={`${styles.chip} ${selected ? styles.chipActive : ''}`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="prof-bio" className={styles.label}>
            Descrição profissional
          </label>
          <textarea
            id="prof-bio"
            rows={4}
            className={styles.textarea}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Descreva sua experiência, tipos de trabalho e diferenciais..."
          />
        </div>

        <div className={styles.twoCols}>
          <div className={styles.field}>
            <label htmlFor="prof-city" className={styles.label}>
              Cidade base
            </label>
            <select
              id="prof-city"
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
            <label htmlFor="prof-neighborhood" className={styles.label}>
              Bairro base
            </label>
            <select
              id="prof-neighborhood"
              className={styles.select}
              value={neighborhoodId}
              onChange={(e) => setNeighborhoodId(e.target.value)}
            >
              <option value="">Todos os bairros</option>
              {neighborhoods.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.twoCols}>
          <Input
            label="Região atendida"
            value={serviceAreaDescription}
            onChange={(e) => setServiceAreaDescription(e.target.value)}
            placeholder="Ex.: Zona Sul e Centro"
          />
          <Input
            label="Anos de experiência"
            type="number"
            min={0}
            max={70}
            value={experienceYears}
            onChange={(e) => setExperienceYears(e.target.value)}
          />
        </div>

        <div className={styles.twoCols}>
          <div className={styles.field}>
            <label htmlFor="prof-attendance" className={styles.label}>
              Tipo de atendimento
            </label>
            <select
              id="prof-attendance"
              className={styles.select}
              value={attendanceType}
              onChange={(e) => setAttendanceType(e.target.value as AttendanceType)}
            >
              <option value="in_person">Presencial</option>
              <option value="remote">Remoto</option>
              <option value="both">Presencial e remoto</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="prof-availability" className={styles.label}>
              Disponibilidade atual
            </label>
            <select
              id="prof-availability"
              className={styles.select}
              value={availabilityStatus}
              onChange={(e) => setAvailabilityStatus(e.target.value as AvailabilityStatus)}
            >
              <option value="available">Disponível</option>
              <option value="busy">Agenda parcial</option>
              <option value="unavailable">Indisponível no momento</option>
            </select>
          </div>
        </div>

        <div className={styles.privacyBox}>
          <label className={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={showWhatsappPublicly}
              onChange={(e) => setShowWhatsappPublicly(e.target.checked)}
            />
            <span>Permitir botão de contato pelo WhatsApp no meu perfil público</span>
          </label>

          {showWhatsappPublicly && (
            <Input
              label="WhatsApp para contato público"
              type="tel"
              value={publicWhatsapp}
              onChange={(e) => setPublicWhatsapp(e.target.value)}
              placeholder="(11) 99999-9999"
            />
          )}
        </div>

        <Button type="submit" variant="primary" isLoading={saving}>
          Salvar alterações do perfil
        </Button>
      </form>
    </Card>
  );
}
