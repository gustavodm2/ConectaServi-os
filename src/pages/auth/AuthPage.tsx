import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  KeyRound,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Avatar, Badge, Button, Card, Input } from '@/components/common';
import { useAuthContext } from '@/contexts/AuthContext';
import { useLocationContext } from '@/contexts/LocationContext';
import {
  isValidEmail,
  isValidOptionalCpf,
  isValidPassword,
  mapAuthErrorToPortuguese,
} from '@/features/authentication/validation';
import {
  sendPasswordResetEmail,
  signInWithEmail,
  signUpWithEmail,
} from '@/services/authService';
import { listActiveCategories, listNeighborhoodsByCity } from '@/services/professionalsService';
import type { Neighborhood, ServiceCategory } from '@/types/domain';
import styles from './AuthPage.module.css';

type AuthMode = 'login' | 'register' | 'recovery';

const ROLE_LABELS = {
  client: 'Cliente',
  professional: 'Profissional',
  admin: 'Administrador',
} as const;

export function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    user,
    profile,
    isAuthenticated,
    isSuspended,
    isSupabaseConfigured,
    signOut,
  } = useAuthContext();
  const { cities, selectedCity } = useLocationContext();

  const [mode, setMode] = useState<AuthMode>('login');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Campos de login/recuperação
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Campos de cadastro
  const [requestedRole, setRequestedRole] = useState<'client' | 'professional'>('client');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [cityId, setCityId] = useState(selectedCity.id);
  const [neighborhoodId, setNeighborhoodId] = useState('');
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);

  // Campos específicos do profissional
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [bio, setBio] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [cpf, setCpf] = useState('');
  const [fullAddress, setFullAddress] = useState('');

  useEffect(() => {
    listActiveCategories().then(setCategories);
  }, []);

  useEffect(() => {
    listNeighborhoodsByCity(cityId).then(setNeighborhoods);
  }, [cityId]);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function toggleCategory(categoryId: string) {
    setSelectedCategories((prev) =>
      prev.includes(categoryId) ? prev.filter((id) => id !== categoryId) : [...prev, categoryId],
    );
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isValidEmail(email)) {
      setErrorMessage('Informe um endereço de e-mail válido.');
      return;
    }
    if (!password) {
      setErrorMessage('Informe sua senha.');
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
      const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      navigate(fromPath || '/', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : undefined;
      setErrorMessage(mapAuthErrorToPortuguese(msg));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (fullName.trim().length < 3) {
      setErrorMessage('Informe seu nome completo (mínimo 3 caracteres).');
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMessage('Informe um endereço de e-mail válido.');
      return;
    }
    if (!isValidPassword(password)) {
      setErrorMessage('A senha deve ter pelo menos 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('As senhas digitadas não coincidem.');
      return;
    }
    if (requestedRole === 'professional') {
      if (selectedCategories.length === 0) {
        setErrorMessage('Selecione pelo menos uma categoria de atuação.');
        return;
      }
      if (!isValidOptionalCpf(cpf)) {
        setErrorMessage('O CPF informado é inválido.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const parsedExp = experienceYears.trim() ? Number(experienceYears) : null;
      const result = await signUpWithEmail({
        fullName,
        email,
        password,
        requestedRole,
        phone,
        whatsapp,
        cityId,
        neighborhoodId: neighborhoodId || undefined,
        bio,
        experienceYears: parsedExp !== null && Number.isFinite(parsedExp) ? parsedExp : null,
        categoryIds: selectedCategories,
        cpf,
        fullAddress,
      });

      if (result.needsEmailConfirmation) {
        setSuccessMessage(
          'Cadastro criado! Enviamos um link de confirmação para o seu e-mail antes do primeiro acesso.',
        );
        setMode('login');
      } else {
        navigate(requestedRole === 'professional' ? '/profissional/painel' : '/', {
          replace: true,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : undefined;
      setErrorMessage(mapAuthErrorToPortuguese(msg));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRecovery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isValidEmail(email)) {
      setErrorMessage('Informe um endereço de e-mail válido para recuperação.');
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordResetEmail(email);
      setSuccessMessage(
        'Se este e-mail estiver cadastrado, enviaremos as instruções para redefinir sua senha.',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : undefined;
      setErrorMessage(mapAuthErrorToPortuguese(msg));
    } finally {
      setSubmitting(false);
    }
  }

  if (isAuthenticated && user) {
    const role = profile?.role ?? 'client';

    return (
      <div className="container">
        <div className={styles.centered}>
          <Card padding="lg" className={styles.accountCard}>
            <div className={styles.accountHeader}>
              <Avatar
                src={profile?.avatarUrl}
                name={profile?.fullName || user.email || 'Usuário'}
                size="lg"
              />
              <div>
                <h1 className={styles.accountName}>
                  {profile?.fullName || user.email}
                </h1>
                <p className={styles.accountEmail}>{user.email}</p>
                <div className={styles.accountBadges}>
                  <Badge tone="primary">{ROLE_LABELS[role]}</Badge>
                  {isSuspended && <Badge tone="danger">Conta suspensa</Badge>}
                </div>
              </div>
            </div>

            {isSuspended && (
              <div className={styles.alertError} role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>
                  Sua conta está temporariamente suspensa. Entre em contato com o suporte para mais informações.
                </span>
              </div>
            )}

            <div className={styles.accountLinks}>
              <Link to="/cliente/solicitacoes">
                <Button variant="secondary" fullWidth>
                  Minhas solicitações e histórico
                </Button>
              </Link>
              {role === 'professional' && (
                <Link to="/profissional/painel">
                  <Button variant="primary" fullWidth>
                    Ir para o Painel do Profissional
                  </Button>
                </Link>
              )}
              {role === 'admin' && (
                <Link to="/admin">
                  <Button variant="primary" fullWidth>
                    Ir para o Painel Administrativo
                  </Button>
                </Link>
              )}
              <Button
                variant="ghost"
                fullWidth
                leftIcon={<LogOut size={16} />}
                onClick={() => void signOut()}
              >
                Sair da conta
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className={styles.centered}>
        <Card padding="lg">
          {!isSupabaseConfigured && (
            <div className={styles.alertInfo} role="status">
              <ShieldCheck size={18} aria-hidden="true" />
              <span>
                <strong>Ambiente sem Supabase configurado:</strong> defina <code>VITE_SUPABASE_URL</code> e{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> em <code>.env.local</code> para autenticar usuários reais.
              </span>
            </div>
          )}

          <div className={styles.tabs} role="tablist" aria-label="Opções de acesso">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`${styles.tab} ${mode === 'login' ? styles.tabActive : ''}`}
              onClick={() => switchMode('login')}
            >
              Entrar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`${styles.tab} ${mode === 'register' ? styles.tabActive : ''}`}
              onClick={() => switchMode('register')}
            >
              Criar conta
            </button>
          </div>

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

          {mode === 'login' && (
            <form onSubmit={handleLogin} className={styles.form} noValidate>
              <h1 className={styles.heading}>Acesse sua conta</h1>
              <Input
                label="E-mail"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                required
              />
              <Input
                label="Senha"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Sua senha"
                required
              />

              <button
                type="button"
                className={styles.textLink}
                onClick={() => switchMode('recovery')}
              >
                Esqueci minha senha
              </button>

              <Button type="submit" variant="primary" fullWidth isLoading={submitting}>
                Entrar
              </Button>
            </form>
          )}

          {mode === 'recovery' && (
            <form onSubmit={handleRecovery} className={styles.form} noValidate>
              <div className={styles.headingRow}>
                <KeyRound size={20} className={styles.headingIcon} aria-hidden="true" />
                <h1 className={styles.heading}>Recuperar senha</h1>
              </div>
              <p className={styles.helper}>
                Informe o e-mail da sua conta para receber um link seguro de redefinição.
              </p>
              <Input
                label="E-mail"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                required
              />
              <Button type="submit" variant="primary" fullWidth isLoading={submitting}>
                Enviar link de recuperação
              </Button>
              <button
                type="button"
                className={styles.textLink}
                onClick={() => switchMode('login')}
              >
                Voltar para o login
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className={styles.form} noValidate>
              <h1 className={styles.heading}>Criar conta gratuita</h1>

              <div className={styles.roleSelector} role="group" aria-label="Tipo de conta">
                <button
                  type="button"
                  className={`${styles.roleCard} ${requestedRole === 'client' ? styles.roleActive : ''}`}
                  onClick={() => setRequestedRole('client')}
                >
                  <User size={18} aria-hidden="true" />
                  <div>
                    <strong>Sou cliente</strong>
                    <span>Quero contratar serviços</span>
                  </div>
                </button>

                <button
                  type="button"
                  className={`${styles.roleCard} ${requestedRole === 'professional' ? styles.roleActive : ''}`}
                  onClick={() => setRequestedRole('professional')}
                >
                  <Briefcase size={18} aria-hidden="true" />
                  <div>
                    <strong>Sou profissional</strong>
                    <span>Quero oferecer serviços (sem CNPJ)</span>
                  </div>
                </button>
              </div>

              <Input
                label="Nome completo"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Seu nome completo"
                required
              />

              <Input
                label="E-mail"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                required
              />

              <div className={styles.twoCols}>
                <Input
                  label="Senha"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  required
                />
                <Input
                  label="Confirmar senha"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a senha"
                  required
                />
              </div>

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
                <div className={styles.selectField}>
                  <label htmlFor="reg-city" className={styles.selectLabel}>
                    Cidade
                  </label>
                  <select
                    id="reg-city"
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

                <div className={styles.selectField}>
                  <label htmlFor="reg-neighborhood" className={styles.selectLabel}>
                    Bairro
                  </label>
                  <select
                    id="reg-neighborhood"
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

              {requestedRole === 'professional' && (
                <div className={styles.profSection}>
                  <h2 className={styles.subheading}>Informações profissionais</h2>

                  <div className={styles.selectField}>
                    <span className={styles.selectLabel}>Categorias de atuação *</span>
                    <div className={styles.categoryChips}>
                      {categories.map((cat) => {
                        const selected = selectedCategories.includes(cat.id);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            className={`${styles.chip} ${selected ? styles.chipActive : ''}`}
                            onClick={() => toggleCategory(cat.id)}
                          >
                            {cat.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className={styles.selectField}>
                    <label htmlFor="reg-bio" className={styles.selectLabel}>
                      Descrição profissional
                    </label>
                    <textarea
                      id="reg-bio"
                      rows={3}
                      className={styles.textarea}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Conte sua especialidade, diferenciais e região de atendimento..."
                    />
                  </div>

                  <div className={styles.twoCols}>
                    <Input
                      label="Anos de experiência"
                      type="number"
                      min={0}
                      max={70}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      placeholder="Ex.: 5"
                    />
                    <Input
                      label="CPF (opcional, privado)"
                      value={cpf}
                      onChange={(e) => setCpf(e.target.value)}
                      placeholder="Somente para verificação"
                      hint="Nunca exibido publicamente"
                    />
                  </div>

                  <Input
                    label="Endereço de referência (opcional, privado)"
                    value={fullAddress}
                    onChange={(e) => setFullAddress(e.target.value)}
                    placeholder="Rua, número e complemento"
                    hint="Acesso restrito ao seu perfil e moderação"
                  />
                </div>
              )}

              <Button type="submit" variant="accent" fullWidth isLoading={submitting}>
                {requestedRole === 'professional'
                  ? 'Cadastrar como profissional'
                  : 'Criar conta de cliente'}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
