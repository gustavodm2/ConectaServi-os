import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RatingDisplay } from '@/components/common';
import { AuthProvider } from '@/contexts/AuthContext';
import { LocationProvider } from '@/contexts/LocationContext';
import { ProfessionalProfileView } from '@/pages/professional/ProfessionalProfilePage';
import type { ProfessionalProfileDetail } from '@/types/domain';
import { ProfessionalCard } from './ProfessionalCard';

const BASE_PROFILE: ProfessionalProfileDetail = {
  id: 'prof-1',
  profileId: 'user-1',
  displayName: 'Marcos Oliveira',
  avatarUrl: null,
  coverUrl: null,
  primaryCategory: 'Eletricista',
  categories: ['Eletricista', 'Instalações'],
  bio: 'Instalações elétricas residenciais, quadros de distribuição e chuveiros.',
  cityName: 'São Paulo',
  stateUf: 'SP',
  neighborhoodName: 'Pinheiros',
  attendanceType: 'in_person',
  availabilityStatus: 'available',
  isVerified: true,
  ratingAvg: null,
  ratingCount: 0,
  startingPriceCents: 12000,
  servicesPreview: ['Instalar chuveiro', 'Troca de disjuntor'],
  memberSince: '2026-01-10T10:00:00Z',
  serviceAreaDescription: 'Zona Oeste e Centro',
  whatsapp: '11999998888',
  showWhatsappPublicly: false,
  galleryUrls: [],
  services: [
    {
      id: 'srv-1',
      professionalId: 'prof-1',
      categoryId: 'cat-eletricista',
      categoryName: 'Eletricista',
      title: 'Instalação de chuveiro elétrico',
      description: 'Instalação completa com verificação de disjuntor e fiação.',
      pricingType: 'starting_at',
      priceCents: 12000,
      serviceRegion: 'Pinheiros e região',
      isAvailable: true,
      imageUrls: [],
    },
  ],
  reviews: [],
  ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
};

describe('RatingDisplay', () => {
  it('exibe mensagem honesta quando não há avaliações', () => {
    render(<RatingDisplay ratingAvg={null} ratingCount={0} />);
    expect(screen.getByText('Ainda sem avaliações')).toBeInTheDocument();
  });

  it('exibe nota formatada e contagem quando há avaliações', () => {
    render(<RatingDisplay ratingAvg={4.8} ratingCount={12} />);
    expect(screen.getByText('4,8')).toBeInTheDocument();
    expect(screen.getByText('(12 avaliações)')).toBeInTheDocument();
  });
});

describe('ProfessionalCard & ProfessionalProfileView', () => {
  it('renderiza card de profissional com link para o perfil público', () => {
    render(
      <MemoryRouter>
        <ProfessionalCard professional={BASE_PROFILE} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Marcos Oliveira')).toBeInTheDocument();
    expect(screen.getByText('Eletricista')).toBeInTheDocument();
    expect(screen.getByText('Ainda sem avaliações')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/profissionais/prof-1');
  });

  it('respeita privacidade do WhatsApp e exibe link apenas quando autorizado', () => {
    const { rerender } = render(
      <MemoryRouter>
        <AuthProvider>
          <LocationProvider>
            <ProfessionalProfileView professional={BASE_PROFILE} />
          </LocationProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: 'WhatsApp oculto pelo profissional' })).toBeDisabled();

    rerender(
      <MemoryRouter>
        <AuthProvider>
          <LocationProvider>
            <ProfessionalProfileView
              professional={{ ...BASE_PROFILE, showWhatsappPublicly: true }}
            />
          </LocationProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    const waAnchor = screen.getByRole('link', { name: /Entrar em contato pelo WhatsApp/i });
    expect(waAnchor).toHaveAttribute('href', expect.stringContaining('https://wa.me/5511999998888'));
  });

  it('abre modal informativo ao solicitar orçamento sem sessão autenticada', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LocationProvider>
            <ProfessionalProfileView professional={BASE_PROFILE} />
          </LocationProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    const quoteButtons = screen.getAllByRole('button', { name: 'Solicitar orçamento' });
    fireEvent.click(quoteButtons[1]);

    expect(screen.getByRole('dialog', { name: 'Solicitar orçamento' })).toBeInTheDocument();
    expect(
      screen.getByText(/Para enviar uma solicitação de orçamento/),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Entrar ou criar conta' })).toHaveAttribute(
      'href',
      '/entrar',
    );
  });
});
