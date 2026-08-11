import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AdminMessages from './AdminMessages';

const messages = [
  {
    id: 'm1',
    name: 'Unread Sender',
    email: 'unread@example.com',
    message: 'Please reply',
    read: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'm2',
    name: 'Read Sender',
    email: 'read@example.com',
    message: 'Already handled',
    read: true,
    createdAt: '2026-01-02T00:00:00.000Z',
  },
];

function listResponse(rows: unknown[] = messages) {
  return { ok: true, json: async () => rows };
}

describe('AdminMessages', () => {
  it('renders the empty state when there are no messages', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(listResponse([])));

    render(<AdminMessages />);

    expect(await screen.findByText('No messages yet')).toBeInTheDocument();
  });

  it('lists messages and only offers mark-as-read for unread ones', async () => {
    localStorage.setItem('adminToken', 'jwt-token');
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminMessages />);

    expect(await screen.findByText('Unread Sender')).toBeInTheDocument();
    expect(screen.getByText('Read Sender')).toBeInTheDocument();
    expect(screen.getAllByTitle('Mark as read')).toHaveLength(1);
    expect(screen.getAllByTitle('Delete message')).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledWith('/api/messages', {
      headers: { Authorization: 'Bearer jwt-token' },
    });
  });

  it('marks a message as read and refetches the list', async () => {
    localStorage.setItem('adminToken', 'jwt-token');
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminMessages />);
    fireEvent.click(await screen.findByTitle('Mark as read'));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/messages/m1/read', {
        method: 'PUT',
        headers: { Authorization: 'Bearer jwt-token' },
      }),
    );
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('deletes a message and refetches the list', async () => {
    localStorage.setItem('adminToken', 'jwt-token');
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminMessages />);
    fireEvent.click((await screen.findAllByTitle('Delete message'))[0]);

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/messages/m1', {
        method: 'DELETE',
        headers: { Authorization: 'Bearer jwt-token' },
      }),
    );
  });

  it('does not refetch when the delete request fails', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(listResponse())
      .mockResolvedValueOnce({ ok: false, json: async () => ({}) });
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminMessages />);
    fireEvent.click((await screen.findAllByTitle('Delete message'))[0]);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(screen.getByText('Unread Sender')).toBeInTheDocument();
  });
});
