import { Link } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';
import { Button, EmptyState } from '@/components/common';

interface ModulePlaceholderPageProps {
  title: string;
  phase: string;
  description: string;
}

export function ModulePlaceholderPage({
  title,
  phase,
  description,
}: ModulePlaceholderPageProps) {
  return (
    <div className="container">
      <EmptyState
        icon={<Layers size={24} />}
        title={`${title} (${phase})`}
        description={description}
        action={
          <Link to="/">
            <Button variant="secondary" leftIcon={<ArrowLeft size={16} />}>
              Voltar ao início
            </Button>
          </Link>
        }
      />
    </div>
  );
}
