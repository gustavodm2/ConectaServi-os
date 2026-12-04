import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LocationProvider } from '@/contexts/LocationContext';
import { HomePage } from '@/pages/home/HomePage';
import { SearchPage } from './SearchPage';

describe('HomePage e SearchPage', () => {
  it('renderiza categorias e buscas populares na página inicial', async () => {
    render(
      <MemoryRouter>
        <LocationProvider>
          <HomePage />
        </LocationProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Eletricista')).toBeInTheDocument();
    expect(screen.getByText('Instalar chuveiro')).toBeInTheDocument();
    expect(screen.getByText(/Encontre profissionais de confiança/i)).toBeInTheDocument();
  });

  it('renderiza filtros e estado vazio transparente na página de busca', async () => {
    render(
      <MemoryRouter initialEntries={['/buscar?categoria=eletricista']}>
        <LocationProvider>
          <SearchPage />
        </LocationProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('0 profissionais encontrados')).toBeInTheDocument();
    });

    const categorySelect = screen.getByLabelText('Categoria') as HTMLSelectElement;
    expect(categorySelect.value).toBe('eletricista');

    const sortSelect = screen.getByLabelText('Ordenar por') as HTMLSelectElement;
    fireEvent.change(sortSelect, { target: { value: 'best_rated' } });
    expect(sortSelect.value).toBe('best_rated');
  });
});
