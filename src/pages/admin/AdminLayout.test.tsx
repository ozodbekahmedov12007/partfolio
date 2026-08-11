import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminLayout from './AdminLayout';

const navigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigate };
});

function renderLayout() {
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<div>dashboard content</div>} />
        </Route>
        <Route path="/admin/login" element={<div>login page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('AdminLayout', () => {
  beforeEach(() => {
    navigate.mockClear();
  });

  it('renders the sidebar and the child route once authenticated', async () => {
    localStorage.setItem('adminToken', 'jwt-token');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    renderLayout();

    expect(await screen.findByText('dashboard content')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Admin Panel' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/me', {
      headers: { Authorization: 'Bearer jwt-token' },
    });
  });

  it('redirects to the login page when no token is stored', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    renderLayout();

    expect(await screen.findByText('login page')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('redirects to the login page when the token is rejected', async () => {
    localStorage.setItem('adminToken', 'expired');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));

    renderLayout();

    expect(await screen.findByText('login page')).toBeInTheDocument();
  });

  it('redirects to the login page when the auth check throws', async () => {
    localStorage.setItem('adminToken', 'jwt-token');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    renderLayout();

    expect(await screen.findByText('login page')).toBeInTheDocument();
  });

  it('clears the token and navigates to login on logout', async () => {
    localStorage.setItem('adminToken', 'jwt-token');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    renderLayout();

    fireEvent.click(await screen.findByRole('button', { name: /Logout/ }));

    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/admin/login'));
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
    expect(localStorage.getItem('adminToken')).toBeNull();
  });
});
