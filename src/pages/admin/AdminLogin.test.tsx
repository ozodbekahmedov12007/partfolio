import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminLogin from './AdminLogin';

const navigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigate };
});

function renderLogin() {
  render(
    <MemoryRouter>
      <AdminLogin />
    </MemoryRouter>,
  );
}

function submit(email = 'admin@example.com', password = 'password') {
  fireEvent.change(screen.getByPlaceholderText('Email address'), { target: { value: email } });
  fireEvent.change(screen.getByPlaceholderText('Password'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('AdminLogin', () => {
  beforeEach(() => {
    navigate.mockClear();
  });

  it('renders the login form', () => {
    renderLogin();
    expect(screen.getByRole('heading', { name: 'Admin Panel Login' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Email address')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
  });

  it('stores the token and navigates to the admin panel on success', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ token: 'jwt-token' }) });
    vi.stubGlobal('fetch', fetchMock);

    renderLogin();
    submit();

    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/admin'));
    expect(localStorage.getItem('adminToken')).toBe('jwt-token');
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'password' }),
    });
  });

  it('shows the server error and does not navigate on failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'Invalid credentials' }) }),
    );

    renderLogin();
    submit('admin@example.com', 'wrong-password');

    expect(await screen.findByText('Invalid credentials')).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
    expect(localStorage.getItem('adminToken')).toBeNull();
  });

  it('falls back to a generic message when the response has no error field', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }));

    renderLogin();
    submit();

    expect(await screen.findByText('Login failed')).toBeInTheDocument();
  });

  it('shows an error when the request throws', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));

    renderLogin();
    submit();

    expect(await screen.findByText('An error occurred')).toBeInTheDocument();
  });
});
