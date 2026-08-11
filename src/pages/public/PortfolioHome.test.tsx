import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../i18n';
import PortfolioHome from './PortfolioHome';

const projects = [
  {
    id: 'p1',
    title: 'Portfolio',
    title_uz: 'Portfolio UZ',
    description: 'A portfolio site',
    techStack: ['react'],
    githubLink: 'https://github.com/ozodbek/partfolio',
    liveLink: 'https://partfolio.dev',
    imageUrl: 'https://example.com/p1.png',
    likes: 4,
    comments: [{ id: 'c1' }],
  },
];

const skills = [
  { id: 's1', name: 'React', category: 'Frontend', percentage: 90 },
  { id: 's2', name: 'Express', category: 'Backend', percentage: 70 },
];

const socials = [{ id: 'so1', platform: 'GitHub', url: 'https://github.com/ozodbek' }];

const articles = [
  {
    id: 'ar1',
    title: 'Scaling Node',
    content: '# Heading\n\nSome content',
    views: 12,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

function jsonResponse(body: unknown, ok = true) {
  return { ok, json: async () => body };
}

interface ApiOverrides {
  projects?: unknown[];
  skills?: unknown[];
  socials?: unknown[];
  articles?: unknown[];
  settings?: Record<string, string>;
  messagesOk?: boolean;
}

function stubApi(overrides: ApiOverrides = {}) {
  const fetchMock = vi.fn(async (url: string) => {
    switch (url) {
      case '/api/projects':
        return jsonResponse(overrides.projects ?? projects);
      case '/api/skills':
        return jsonResponse(overrides.skills ?? skills);
      case '/api/socials':
        return jsonResponse(overrides.socials ?? socials);
      case '/api/articles':
        return jsonResponse(overrides.articles ?? articles);
      case '/api/settings':
        return jsonResponse(overrides.settings ?? {});
      case '/api/messages':
        return jsonResponse({ message: 'sent' }, overrides.messagesOk ?? true);
      default:
        throw new Error(`Unexpected request to ${url}`);
    }
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderHome() {
  render(
    <MemoryRouter>
      <PortfolioHome />
    </MemoryRouter>,
  );
}

function fillContactForm() {
  fireEvent.change(screen.getByLabelText(i18n.t('contact.name')), { target: { value: 'Ozodbek' } });
  fireEvent.change(screen.getByLabelText(i18n.t('contact.email')), { target: { value: 'a@b.com' } });
  fireEvent.change(screen.getByLabelText(i18n.t('contact.message')), { target: { value: 'Hello' } });
}

describe('PortfolioHome', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    document.documentElement.classList.remove('dark');
  });

  it('loads all public data on mount', async () => {
    const fetchMock = stubApi();

    renderHome();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(5));
    for (const url of ['/api/projects', '/api/skills', '/api/socials', '/api/articles', '/api/settings']) {
      expect(fetchMock).toHaveBeenCalledWith(url);
    }
  });

  it('renders projects with their tech stack, likes and comment counts', async () => {
    stubApi();

    renderHome();

    expect(await screen.findByRole('heading', { name: 'Portfolio', level: 3 })).toBeInTheDocument();
    expect(screen.getByText('react')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: new RegExp(i18n.t('projects.viewProject')) })).toHaveAttribute(
      'href',
      '/project/p1',
    );
  });

  it('shows the empty project state', async () => {
    stubApi({ projects: [] });

    renderHome();

    expect(await screen.findByText(i18n.t('projects.noProjects'))).toBeInTheDocument();
  });

  it('groups skills by category', async () => {
    stubApi();

    renderHome();

    expect(await screen.findByRole('heading', { name: 'Frontend', level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Backend', level: 3 })).toBeInTheDocument();
    expect(screen.getByText('90%')).toBeInTheDocument();
    expect(screen.getByText('70%')).toBeInTheDocument();
  });

  it('renders the articles section only when articles exist', async () => {
    stubApi();

    renderHome();

    expect(await screen.findByRole('heading', { name: 'Scaling Node', level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: new RegExp(i18n.t('articles.readArticle')) })).toHaveAttribute(
      'href',
      '/article/ar1',
    );
    expect(screen.getByText(/Heading Some content/)).toBeInTheDocument();
  });

  it('hides the articles section when there are none', async () => {
    stubApi({ articles: [] });

    renderHome();

    await waitFor(() => expect(screen.queryByText(i18n.t('articles.title'))).not.toBeInTheDocument());
  });

  it('prefers the settings values over the translation defaults', async () => {
    stubApi({ settings: { heroName: 'Ozodbek', heroRole_en: 'Backend Engineer' } });

    renderHome();

    // The name renders in both the header logo and the footer.
    expect(await screen.findAllByText('ozodbek.dev')).not.toHaveLength(0);
    expect(screen.getByText('Backend Engineer')).toBeInTheDocument();
  });

  it('toggles the theme and persists it', async () => {
    stubApi();

    renderHome();
    await waitFor(() => expect(localStorage.getItem('theme')).toBe('dark'));
    expect(document.documentElement).toHaveClass('dark');

    fireEvent.click(document.querySelectorAll('header button')[1]);

    await waitFor(() => expect(localStorage.getItem('theme')).toBe('light'));
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('changes the language from the language menu', async () => {
    stubApi();

    renderHome();
    fireEvent.click(document.querySelectorAll('header button')[0]);
    fireEvent.click(await screen.findByRole('button', { name: 'UZ' }));

    await waitFor(() => expect(i18n.language).toBe('uz'));
    expect(localStorage.getItem('lang')).toBe('uz');
    expect(screen.queryByRole('button', { name: 'UZ' })).not.toBeInTheDocument();
  });

  it('submits the contact form and clears it', async () => {
    const fetchMock = stubApi();

    renderHome();
    fillContactForm();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(i18n.t('contact.send')) }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Ozodbek', email: 'a@b.com', message: 'Hello' }),
      }),
    );
    expect(await screen.findByText(i18n.t('contact.sent'))).toBeInTheDocument();
    expect(screen.getByLabelText(i18n.t('contact.name'))).toHaveValue('');
  });

  it('shows an error when the contact request fails', async () => {
    stubApi({ messagesOk: false });

    renderHome();
    fillContactForm();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(i18n.t('contact.send')) }));

    expect(await screen.findByText(i18n.t('contact.error'))).toBeInTheDocument();
  });

  it('renders the configured social links', async () => {
    stubApi();

    renderHome();

    await waitFor(() =>
      expect(
        [...document.querySelectorAll('a')].some(a => a.getAttribute('href') === socials[0].url),
      ).toBe(true),
    );
  });
});
