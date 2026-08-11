import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import AdminDashboard from './AdminDashboard';

const stats = {
  totalProjects: 3,
  totalArticles: 4,
  totalMessages: 7,
  unreadMessages: 2,
  totalProjectViews: 120,
  totalProjectLikes: 9,
  totalComments: 11,
};

function renderDashboard() {
  render(
    <MemoryRouter>
      <AdminDashboard />
    </MemoryRouter>,
  );
}

describe('AdminDashboard', () => {
  it('requests analytics with the stored admin token', async () => {
    localStorage.setItem('adminToken', 'jwt-token');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => stats });
    vi.stubGlobal('fetch', fetchMock);

    renderDashboard();

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/analytics', {
        headers: { Authorization: 'Bearer jwt-token' },
      }),
    );
  });

  it('renders the fetched stats', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => stats }));

    renderDashboard();

    expect(await screen.findByText('120')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('9')).toBeInTheDocument();
    expect(screen.getByText('11')).toBeInTheDocument();
    expect(screen.getByText('2 unread')).toBeInTheDocument();
  });

  it('keeps the zeroed stats when the request is rejected', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }));

    renderDashboard();

    await waitFor(() => expect(screen.getAllByText('0')).toHaveLength(5));
    expect(screen.getByText('0 unread')).toBeInTheDocument();
  });

  it('links to the other admin sections', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => stats }));

    renderDashboard();

    expect(screen.getByRole('link', { name: 'Manage Projects' })).toHaveAttribute('href', '/admin/projects');
    expect(screen.getByRole('link', { name: 'Manage Skills' })).toHaveAttribute('href', '/admin/skills');
    expect(screen.getByRole('link', { name: 'Portfolio Settings' })).toHaveAttribute('href', '/admin/settings');
  });
});
