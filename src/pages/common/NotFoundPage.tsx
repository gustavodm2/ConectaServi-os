import { Link } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';
import { Button, EmptyState } from '@/components/common';

export function NotFoundPage() {
  return (
    <div className="container">
      <EmptyState
        icon={<Compass size={24} />}
        title="Página não encontrada"
        description="O endereço acessado não existe ou foi movido. Utilize a navegação para retornar ao início."
        action={
          <Link to="/">
            <Button variant="primary" leftIcon={<ArrowLeft size={16} />}>
              Ir para a página inicial
            </Button>
          </Link>
        }
      />
    </div>
  );
}
