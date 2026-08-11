import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../i18n';
import ArticleDetails from './ArticleDetails';

const article = {
  id: 'a1',
  title: 'Scaling Node',
  title_uz: 'Node ni masshtablash',
  content: '# Heading\n\nBody text',
  content_uz: '# Sarlavha\n\nMatn',
  views: 42,
  createdAt: '2026-01-01T00:00:00.000Z',
};

function jsonResponse(body: unknown) {
  return { ok: true, json: async () => body };
}

function fetchForArticle(settings: Record<string, string> = { heroName: 'Ozodbek' }) {
  return vi.fn(async (url: string) => {
    if (url === '/api/settings') return jsonResponse(settings);
    return jsonResponse(article);
  });
}

function renderArticle() {
  render(
    <MemoryRouter initialEntries={['/article/a1']}>
      <Routes>
        <Route path="/article/:id" element={<ArticleDetails />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ArticleDetails', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('shows the loading state until the article arrives', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));

    renderArticle();

    expect(screen.getByText(i18n.t('articles.loading'))).toBeInTheDocument();
  });

  it('renders the article title, views and markdown content', async () => {
    vi.stubGlobal('fetch', fetchForArticle());

    renderArticle();

    expect(await screen.findByRole('heading', { name: 'Scaling Node', level: 1 })).toBeInTheDocument();
    expect(screen.getByText(`42 ${i18n.t('articles.views')}`)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Heading', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('Body text')).toBeInTheDocument();
  });

  it('uses the hero name from settings in the header', async () => {
    vi.stubGlobal('fetch', fetchForArticle());

    renderArticle();

    expect(await screen.findByText('ozodbek.dev')).toBeInTheDocument();
  });

  it('falls back to portfolio.dev when no hero name is configured', async () => {
    vi.stubGlobal('fetch', fetchForArticle({}));

    renderArticle();

    expect(await screen.findByText('portfolio.dev')).toBeInTheDocument();
  });

  it('renders the localised title and content for the active language', async () => {
    await i18n.changeLanguage('uz');
    vi.stubGlobal('fetch', fetchForArticle());

    renderArticle();

    expect(await screen.findByRole('heading', { name: 'Node ni masshtablash', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('Matn')).toBeInTheDocument();
  });
});
