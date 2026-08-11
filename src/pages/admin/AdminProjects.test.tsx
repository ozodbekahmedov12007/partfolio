import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminProjects from './AdminProjects';

const projects = [
  {
    id: 'p1',
    title: 'Portfolio',
    description: 'A portfolio site',
    techStack: ['react', 'node', 'prisma', 'tailwind'],
    githubLink: 'https://github.com/ozodbek/partfolio',
    liveLink: 'https://partfolio.dev',
    imageUrl: '',
  },
  {
    id: 'p2',
    title: 'Shop',
    description: 'A shop',
    techStack: ['next'],
    githubLink: '',
    liveLink: '',
    imageUrl: 'https://example.com/shop.png',
  },
];

const emptyProject = {
  title: '',
  title_uz: '',
  title_ru: '',
  description: '',
  description_uz: '',
  description_ru: '',
  githubLink: '',
  liveLink: '',
  imageUrl: '',
};

function listResponse(rows: unknown[] = projects) {
  return { ok: true, json: async () => rows };
}

function fillRequiredFields(title: string, techStack: string, description: string) {
  fireEvent.change(screen.getByPlaceholderText('e.g. E-Commerce Platform'), { target: { value: title } });
  fireEvent.change(screen.getByPlaceholderText('e.g. React, Node.js, Tailwind CSS'), {
    target: { value: techStack },
  });
  fireEvent.change(screen.getByPlaceholderText('Describe what the project does...'), {
    target: { value: description },
  });
}

describe('AdminProjects', () => {
  beforeEach(() => {
    localStorage.setItem('adminToken', 'jwt-token');
    vi.stubGlobal('scrollTo', vi.fn());
  });

  it('renders the empty state when there are no projects', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(listResponse([])));

    render(<AdminProjects />);

    expect(await screen.findByText('No projects found')).toBeInTheDocument();
  });

  it('lists projects and truncates the tech stack after three entries', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(listResponse()));

    render(<AdminProjects />);

    expect(await screen.findByText('Portfolio')).toBeInTheDocument();
    expect(screen.getByText('react')).toBeInTheDocument();
    expect(screen.getByText('+1')).toBeInTheDocument();
    expect(screen.queryByText('tailwind')).not.toBeInTheDocument();
    expect(screen.getByTitle('GitHub Repository')).toHaveAttribute('href', projects[0].githubLink);
    expect(screen.getByTitle('Live Demo')).toHaveAttribute('href', projects[0].liveLink);
  });

  it('creates a project, splitting the tech stack on commas', async () => {
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminProjects />);
    fireEvent.click(await screen.findByRole('button', { name: /Add New Project/ }));
    fillRequiredFields('New app', ' react , , node ', 'Does things');
    fireEvent.click(screen.getByRole('button', { name: 'Publish Project' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    const [url, options] = fetchMock.mock.calls[1];
    expect(url).toBe('/api/projects');
    expect(options.method).toBe('POST');
    expect(options.headers).toEqual({
      'Content-Type': 'application/json',
      Authorization: 'Bearer jwt-token',
    });
    expect(JSON.parse(options.body)).toEqual({
      ...emptyProject,
      title: 'New app',
      description: 'Does things',
      techStack: ['react', 'node'],
    });
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Create New Project' })).not.toBeInTheDocument(),
    );
  });

  it('prefills the form with a joined tech stack and updates via PUT', async () => {
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminProjects />);
    fireEvent.click((await screen.findAllByTitle('Edit Project'))[0]);

    expect(screen.getByRole('heading', { name: 'Edit Project' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('e.g. React, Node.js, Tailwind CSS')).toHaveValue(
      'react, node, prisma, tailwind',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Update Project' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    const [url, options] = fetchMock.mock.calls[1];
    expect(url).toBe('/api/projects/p1');
    expect(options.method).toBe('PUT');
    expect(JSON.parse(options.body)).toEqual({
      ...emptyProject,
      title: 'Portfolio',
      description: 'A portfolio site',
      githubLink: projects[0].githubLink,
      liveLink: projects[0].liveLink,
      techStack: ['react', 'node', 'prisma', 'tailwind'],
    });
  });

  it('clears the form when editing is cancelled', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(listResponse()));

    render(<AdminProjects />);
    fireEvent.click((await screen.findAllByTitle('Edit Project'))[0]);
    // Index 0 is the header toggle, which also reads "Cancel" while the form is open.
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Add New Project/ }));

    expect(screen.getByRole('heading', { name: 'Create New Project' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('e.g. E-Commerce Platform')).toHaveValue('');
  });

  it('deletes a project', async () => {
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminProjects />);
    fireEvent.click((await screen.findAllByTitle('Delete Project'))[1]);

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/projects/p2', {
        method: 'DELETE',
        headers: { Authorization: 'Bearer jwt-token' },
      }),
    );
  });

  it('alerts when saving fails', async () => {
    const alertMock = vi.fn();
    vi.stubGlobal('alert', alertMock);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(listResponse()).mockResolvedValueOnce({ ok: false, json: async () => ({}) }),
    );

    render(<AdminProjects />);
    fireEvent.click(await screen.findByRole('button', { name: /Add New Project/ }));
    fillRequiredFields('Broken', 'react', 'Nope');
    fireEvent.click(screen.getByRole('button', { name: 'Publish Project' }));

    await waitFor(() => expect(alertMock).toHaveBeenCalledWith('Failed to save project'));
  });
});
