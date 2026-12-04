import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button, Card, EmptyState, Skeleton } from '@/components/common';
import { useAuthContext } from '@/contexts/AuthContext';
import type { UserRole } from '@/types/domain';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const location = useLocation();
  const { isLoading, isAuthenticated, isSuspended, profile } = useAuthContext();

  if (isLoading) {
    return (
      <div className="container">
        <Card padding="lg">
          <Skeleton height="24px" width="40%" />
          <div style={{ height: 12 }} />
          <Skeleton height="16px" width="75%" />
        </Card>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/entrar" replace state={{ from: location }} />;
  }

  if (isSuspended) {
    return (
      <div className="container">
        <EmptyState
          icon={<ShieldAlert size={24} />}
          title="Conta temporariamente suspensa"
          description="O acesso a esta área foi restringido porque sua conta encontra-se suspensa."
          action={
            <Link to="/entrar">
              <Button variant="secondary">Ver detalhes da conta</Button>
            </Link>
          }
        />
      </div>
    );
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const role = profile?.role;
    if (!role || !allowedRoles.includes(role)) {
      return (
        <div className="container">
          <EmptyState
            icon={<ShieldAlert size={24} />}
            title="Acesso restrito a outro perfil"
            description="Sua conta não possui permissão para acessar esta área."
            action={
              <Link to="/">
                <Button variant="primary">Voltar ao início</Button>
              </Link>
            }
          />
        </div>
      );
    }
  }

  return <Outlet />;
}
