import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AdminSocials from './AdminSocials';

const socials = [{ id: 's1', platform: 'GitHub', url: 'https://github.com/ozodbek' }];

function listResponse(rows: unknown[] = socials) {
  return { ok: true, json: async () => rows };
}

describe('AdminSocials', () => {
  it('renders the empty state when there are no links', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(listResponse([])));

    render(<AdminSocials />);

    expect(await screen.findByText('No social links found')).toBeInTheDocument();
  });

  it('lists the existing links', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(listResponse()));

    render(<AdminSocials />);

    expect(await screen.findByText('GitHub')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'https://github.com/ozodbek' })).toHaveAttribute(
      'href',
      'https://github.com/ozodbek',
    );
  });

  it('toggles the add form', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(listResponse()));

    render(<AdminSocials />);

    fireEvent.click(await screen.findByRole('button', { name: /Add New Link/ }));
    expect(screen.getByRole('heading', { name: 'Add Social Link' })).toBeInTheDocument();

    // The header toggle also reads "Cancel" while the form is open; index 1 is the form button.
    fireEvent.click(screen.getAllByRole('button', { name: /Cancel/ })[1]);
    expect(screen.queryByRole('heading', { name: 'Add Social Link' })).not.toBeInTheDocument();
  });

  it('posts a new link and closes the form', async () => {
    localStorage.setItem('adminToken', 'jwt-token');
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminSocials />);
    fireEvent.click(await screen.findByRole('button', { name: /Add New Link/ }));
    fireEvent.change(screen.getByPlaceholderText('https://...'), {
      target: { value: 'https://linkedin.com/in/ozodbek' },
    });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'LinkedIn' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/socials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt-token' },
        body: JSON.stringify({ platform: 'LinkedIn', url: 'https://linkedin.com/in/ozodbek' }),
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Add Social Link' })).not.toBeInTheDocument(),
    );
  });

  it('alerts and keeps the form open when creation fails', async () => {
    const alertMock = vi.fn();
    vi.stubGlobal('alert', alertMock);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(listResponse()).mockResolvedValueOnce({ ok: false, json: async () => ({}) }),
    );

    render(<AdminSocials />);
    fireEvent.click(await screen.findByRole('button', { name: /Add New Link/ }));
    fireEvent.change(screen.getByPlaceholderText('https://...'), { target: { value: 'https://x.com/a' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(alertMock).toHaveBeenCalledWith('Failed to add social link'));
    expect(screen.getByRole('heading', { name: 'Add Social Link' })).toBeInTheDocument();
  });

  it('deletes a link with the admin token', async () => {
    localStorage.setItem('adminToken', 'jwt-token');
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminSocials />);
    fireEvent.click(await screen.findByTitle('Delete Link'));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/socials/s1', {
        method: 'DELETE',
        headers: { Authorization: 'Bearer jwt-token' },
      }),
    );
  });
});
