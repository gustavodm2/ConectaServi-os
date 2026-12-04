import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { Button, Card, Input } from '@/components/common';
import { isValidPassword, mapAuthErrorToPortuguese } from '@/features/authentication/validation';
import { updateCurrentUserPassword } from '@/services/authService';
import styles from './AuthPage.module.css';

export function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!isValidPassword(password)) {
      setErrorMessage('A nova senha deve ter pelo menos 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('As senhas digitadas não coincidem.');
      return;
    }

    setSubmitting(true);
    try {
      await updateCurrentUserPassword(password);
      setDone(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : undefined;
      setErrorMessage(mapAuthErrorToPortuguese(msg));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container">
      <div className={styles.centered}>
        <Card padding="lg">
          <div className={styles.headingRow}>
            <KeyRound size={20} className={styles.headingIcon} aria-hidden="true" />
            <h1 className={styles.heading}>Definir nova senha</h1>
          </div>

          {errorMessage && (
            <div className={styles.alertError} role="alert" style={{ marginTop: 16 }}>
              <AlertCircle size={18} aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {done ? (
            <div style={{ marginTop: 16 }}>
              <div className={styles.alertSuccess} role="status">
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>Senha atualizada com sucesso!</span>
              </div>
              <Link to="/entrar">
                <Button variant="primary" fullWidth>
                  Ir para minha conta
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className={styles.form} style={{ marginTop: 16 }} noValidate>
              <Input
                label="Nova senha"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                required
              />
              <Input
                label="Confirmar nova senha"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a nova senha"
                required
              />
              <Button type="submit" variant="primary" fullWidth isLoading={submitting}>
                Salvar nova senha
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
