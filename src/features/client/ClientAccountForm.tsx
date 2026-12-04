import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound, LogOut } from 'lucide-react';
import { Avatar, Button, Card, Input } from '@/components/common';
import { ImageUploadInput } from '@/components/forms/ImageUploadInput';
import { useAuthContext } from '@/contexts/AuthContext';
import { useLocationContext } from '@/contexts/LocationContext';
import { updateClientAccount } from '@/services/clientService';
import { listNeighborhoodsByCity } from '@/services/professionalsService';
import { uploadUserImage } from '@/services/storageService';
import type { Neighborhood } from '@/types/domain';
import styles from './ClientAccountForm.module.css';

export function ClientAccountForm() {
  const { user, profile, refreshProfile, signOut } = useAuthContext();
  const { cities, selectedCity } = useLocationContext();

  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(profile?.whatsapp ?? '');
  const [cityId, setCityId] = useState(profile?.cityId || selectedCity.id);
  const [neighborhoodId, setNeighborhoodId] = useState(profile?.neighborhoodId || '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatarUrl ?? null);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);

  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!cityId) return;
    listNeighborhoodsByCity(cityId).then(setNeighborhoods);
  }, [cityId]);

  async function handleAvatarUpload(files: File[]) {
    if (!user) return;
    const uploaded = await uploadUserImage('avatars', user.id, files[0], 'avatar');
    if (uploaded.publicUrl) {
      setAvatarUrl(uploaded.publicUrl);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    if (fullName.trim().length < 3) {
      setErrorMessage('Informe seu nome completo (mínimo 3 caracteres).');
      return;
    }

    setSaving(true);
    try {
      await updateClientAccount(user.id, {
        fullName,
        phone,
        whatsapp,
        cityId: cityId || null,
        neighborhoodId: neighborhoodId || null,
        avatarUrl,
      });
      await refreshProfile();
      setSuccessMessage('Dados da conta atualizados com sucesso.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Não foi possível salvar seus dados.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card padding="lg">
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <h2 className={styles.title}>Meus dados e conta</h2>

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

        <div className={styles.avatarRow}>
          <Avatar src={avatarUrl} name={fullName || user?.email || 'Cliente'} size="lg" />
          <ImageUploadInput label="Alterar foto de perfil" onSelectFiles={handleAvatarUpload} />
        </div>

        <Input
          label="Nome completo"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />

        <div className={styles.twoCols}>
          <Input
            label="Telefone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(11) 99999-9999"
          />
          <Input
            label="WhatsApp"
            type="tel"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="(11) 99999-9999"
          />
        </div>

        <div className={styles.twoCols}>
          <div className={styles.field}>
            <label htmlFor="client-city" className={styles.label}>
              Cidade
            </label>
            <select
              id="client-city"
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
            <label htmlFor="client-neighborhood" className={styles.label}>
              Bairro
            </label>
            <select
              id="client-neighborhood"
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

        <Button type="submit" variant="primary" isLoading={saving}>
          Salvar alterações
        </Button>

        <div className={styles.accountActions}>
          <Link to="/redefinir-senha">
            <Button variant="secondary" size="sm" leftIcon={<KeyRound size={15} />}>
              Alterar senha
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<LogOut size={15} />}
            onClick={() => void signOut()}
          >
            Sair da conta
          </Button>
        </div>
      </form>
    </Card>
  );
}
