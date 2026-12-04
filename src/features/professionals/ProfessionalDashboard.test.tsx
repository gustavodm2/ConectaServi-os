import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { OwnProfessionalProfile } from '@/services/professionalDashboardService';
import { DashboardOverview } from './DashboardOverview';
import { ReputationPanel } from './ReputationPanel';

const SAMPLE_PROF: OwnProfessionalProfile = {
  id: 'prof-1',
  profileId: 'user-1',
  displayName: 'Carlos Elétrica',
  avatarUrl: null,
  coverUrl: null,
  bio: 'Eletricista residencial',
  experienceYears: 6,
  cityId: 'city-sp-sao-paulo',
  neighborhoodId: null,
  serviceAreaDescription: 'Zona Oeste',
  attendanceType: 'in_person',
  availabilityStatus: 'available',
  showWhatsappPublicly: false,
  publicWhatsapp: null,
  profileWhatsapp: '11999990000',
  isVerified: false,
  ratingAvg: null,
  ratingCount: 0,
  profileViews: 42,
  categoryIds: ['cat-eletricista'],
};

describe('DashboardOverview e ReputationPanel', () => {
  it('exibe contadores reais, visualizações, nota honesta e aciona atalho de serviços', () => {
    const onNavigateTab = vi.fn();

    render(
      <MemoryRouter>
        <DashboardOverview
          profile={SAMPLE_PROF}
          services={[]}
          requests={[
            {
              id: 'req-1',
              clientId: 'c1',
              serviceId: null,
              title: 'Troca de disjuntor',
              description: 'Disjuntor desarmando',
              addressSummary: 'Pinheiros',
              desiredDate: null,
              preferredPeriod: 'morning',
              additionalNotes: null,
              status: 'pending',
              createdAt: '2026-03-01T10:00:00Z',
              updatedAt: '2026-03-01T10:00:00Z',
              attachmentUrls: [],
              quotations: [],
              history: [],
            },
          ]}
          onNavigateTab={onNavigateTab}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('Ainda sem avaliações')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar serviço' }));
    expect(onNavigateTab).toHaveBeenCalledWith('services');
  });

  it('informa imutabilidade das avaliações no painel de reputação', () => {
    render(
      <ReputationPanel
        ratingAvg={null}
        ratingCount={0}
        distribution={{ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }}
        reviews={[]}
      />,
    );

    expect(
      screen.getByText(/avaliações publicadas não podem ser editadas ou excluídas pelo profissional/i),
    ).toBeInTheDocument();
  });
});
