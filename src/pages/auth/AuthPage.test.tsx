import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { AuthProvider } from '@/contexts/AuthContext';
import { LocationProvider } from '@/contexts/LocationContext';
import { AuthPage } from './AuthPage';

function renderWithProviders(initialPath = '/entrar') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <LocationProvider>
          <Routes>
            <Route path="/entrar" element={<AuthPage />} />
            <Route element={<ProtectedRoute allowedRoles={['professional']} />}>
              <Route path="/profissional/painel" element={<div>Painel protegido</div>} />
            </Route>
          </Routes>
        </LocationProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('AuthPage e ProtectedRoute', () => {
  it('redireciona visitante não autenticado de rota protegida para /entrar', () => {
    renderWithProviders('/profissional/painel');
    expect(screen.getByRole('heading', { name: 'Acesse sua conta' })).toBeInTheDocument();
  });

  it('valida formulário de login e permite alternar para recuperação e cadastro profissional', async () => {
    renderWithProviders('/entrar');

    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(screen.getByText('Informe um endereço de e-mail válido.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Esqueci minha senha' }));
    expect(screen.getByRole('heading', { name: 'Recuperar senha' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Criar conta' }));
    expect(screen.getByRole('heading', { name: 'Criar conta gratuita' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sou profissional/i }));
    expect(await screen.findByText('Informações profissionais')).toBeInTheDocument();
    expect(screen.getByText(/CPF \(opcional, privado\)/i)).toBeInTheDocument();
  });
});
