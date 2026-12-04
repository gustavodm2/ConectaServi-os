import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { AuthPage } from '@/pages/auth/AuthPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { ModulePlaceholderPage } from '@/pages/common/ModulePlaceholderPage';
import { NotFoundPage } from '@/pages/common/NotFoundPage';
import { ClientAreaPage } from '@/pages/client/ClientAreaPage';
import { HomePage } from '@/pages/home/HomePage';
import { ProfessionalDashboardPage } from '@/pages/professional/ProfessionalDashboardPage';
import { ProfessionalProfilePage } from '@/pages/professional/ProfessionalProfilePage';
import { SearchPage } from '@/pages/search/SearchPage';

export function AppRouter() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<AppShell />}>
          {/* Rotas públicas */}
          <Route path="/" element={<HomePage />} />
          <Route path="/buscar" element={<SearchPage />} />
          <Route path="/profissionais/:id" element={<ProfessionalProfilePage />} />
          <Route path="/entrar" element={<AuthPage />} />
          <Route path="/redefinir-senha" element={<ResetPasswordPage />} />

          {/* Área autenticada do cliente (ou profissional/admin) */}
          <Route element={<ProtectedRoute allowedRoles={['client', 'professional', 'admin']} />}>
            <Route path="/cliente/solicitacoes" element={<ClientAreaPage />} />
          </Route>

          {/* Área exclusiva do profissional */}
          <Route element={<ProtectedRoute allowedRoles={['professional']} />}>
            <Route path="/profissional/painel" element={<ProfessionalDashboardPage />} />
          </Route>

          {/* Área exclusiva administrativa (verificação no front + RLS no banco) */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route
              path="/admin"
              element={
                <ModulePlaceholderPage
                  title="Painel Administrativo"
                  phase="Fase 8"
                  description="Área restrita com verificação no PostgreSQL (RLS) para moderação, denúncias, usuários e categorias."
                />
              }
            />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
