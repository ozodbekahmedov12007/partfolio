import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import i18n from '../../i18n';
import ProjectDetails from './ProjectDetails';

const project = {
  id: 'abcdef12-3456-7890-abcd-ef1234567890',
  title: 'Portfolio',
  description: 'A portfolio site',
  techStack: ['react', 'prisma'],
  githubLink: 'https://github.com/ozodbek/partfolio',
  liveLink: 'https://partfolio.dev',
  imageUrl: '',
  likes: 2,
  comments: [{ id: 'c1', author: 'Guest', text: 'Great work', createdAt: '2026-01-01T00:00:00.000Z' }],
};

function jsonResponse(body: unknown) {
  return { ok: true, json: async () => body };
}

function fetchForProject(overrides: Partial<typeof project> = {}) {
  return vi.fn(async (url: string) => {
    if (url === '/api/settings') return jsonResponse({ heroName: 'Ozodbek' });
    return jsonResponse({ ...project, ...overrides });
  });
}

function renderProject() {
  render(
    <MemoryRouter initialEntries={[`/project/${project.id}`]}>
      <Routes>
        <Route path="/project/:id" element={<ProjectDetails />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProjectDetails', () => {
  it('shows the loading state until the project arrives', async () => {
    await i18n.changeLanguage('en');
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));

    renderProject();

    expect(screen.getByText(i18n.t('hero.loading'))).toBeInTheDocument();
  });

  it('renders the project details, tech stack and links', async () => {
    vi.stubGlobal('fetch', fetchForProject());

    renderProject();

    expect(await screen.findByRole('heading', { name: 'Portfolio', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('react')).toBeInTheDocument();
    expect(screen.getByText('prisma')).toBeInTheDocument();
    expect(screen.getByText('A portfolio site')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: new RegExp(i18n.t('projects.sourceCode')) })).toHaveAttribute(
      'href',
      project.githubLink,
    );
    expect(screen.getByText('Guest')).toBeInTheDocument();
    expect(screen.getByText('Great work')).toBeInTheDocument();
  });

  it('shows the empty comment state when there are no comments', async () => {
    vi.stubGlobal('fetch', fetchForProject({ comments: [] }));

    renderProject();

    expect(await screen.findByText(i18n.t('projects.noComments'))).toBeInTheDocument();
  });

  it('likes the project once and remembers it in localStorage', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === '/api/settings') return jsonResponse({});
      if (url.endsWith('/like')) return jsonResponse({ likes: 3 });
      return jsonResponse(project);
    });
    vi.stubGlobal('fetch', fetchMock);

    renderProject();
    const likeButton = await screen.findByRole('button', { name: new RegExp(i18n.t('projects.likes')) });
    fireEvent.click(likeButton);

    await waitFor(() => expect(screen.getByText('3')).toBeInTheDocument());
    expect(JSON.parse(localStorage.getItem('liked_projects')!)).toEqual([project.id]);
    await waitFor(() => expect(likeButton).toBeDisabled());

    fireEvent.click(likeButton);
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/like'))).toHaveLength(1);
  });

  it('disables the like button for a project already liked in this browser', async () => {
    localStorage.setItem('liked_projects', JSON.stringify([project.id]));
    vi.stubGlobal('fetch', fetchForProject());

    renderProject();

    expect(await screen.findByRole('button', { name: new RegExp(i18n.t('projects.likes')) })).toBeDisabled();
  });

  it('posts a comment and clears the form', async () => {
    const fetchMock = fetchForProject();
    vi.stubGlobal('fetch', fetchMock);

    renderProject();
    const textarea = await screen.findByPlaceholderText(i18n.t('projects.commentPlaceholder'));
    fireEvent.change(screen.getByPlaceholderText(i18n.t('projects.namePlaceholder')), {
      target: { value: 'Ozodbek' },
    });
    fireEvent.change(textarea, { target: { value: 'Nice project' } });
    fireEvent.click(screen.getByRole('button', { name: new RegExp(i18n.t('projects.postComment')) }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(`/api/projects/${project.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Nice project', author: 'Ozodbek' }),
      }),
    );
    await waitFor(() => expect(textarea).toHaveValue(''));
  });

  it('does not submit a blank comment', async () => {
    const fetchMock = fetchForProject();
    vi.stubGlobal('fetch', fetchMock);

    renderProject();
    const textarea = await screen.findByPlaceholderText(i18n.t('projects.commentPlaceholder'));
    fireEvent.change(textarea, { target: { value: '   ' } });
    fireEvent.submit(textarea.closest('form')!);

    await waitFor(() =>
      expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/comments'))).toHaveLength(0),
    );
  });

  it('falls back to the english fields for an unsupported language', async () => {
    await i18n.changeLanguage('uz');
    vi.stubGlobal('fetch', fetchForProject());

    renderProject();

    expect(await screen.findByRole('heading', { name: 'Portfolio', level: 1 })).toBeInTheDocument();
    await i18n.changeLanguage('en');
  });
});
