import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminArticles from './AdminArticles';

const articles = [
  {
    id: 'a1',
    title: 'Published post',
    content: 'Body',
    published: true,
    views: 10,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'a2',
    title: 'Draft post',
    content: 'Draft body',
    published: false,
    views: 0,
    createdAt: '2026-01-02T00:00:00.000Z',
  },
];

function listResponse(rows: unknown[] = articles) {
  return { ok: true, json: async () => rows };
}

const emptyArticle = {
  title: '',
  title_uz: '',
  title_ru: '',
  content: '',
  content_uz: '',
  content_ru: '',
  published: false,
};

function fillRequiredFields(title: string, content: string) {
  fireEvent.change(screen.getByPlaceholderText('Article Title'), { target: { value: title } });
  fireEvent.change(screen.getByPlaceholderText('Write your article here...'), {
    target: { value: content },
  });
}

describe('AdminArticles', () => {
  beforeEach(() => {
    localStorage.setItem('adminToken', 'jwt-token');
    vi.stubGlobal('scrollTo', vi.fn());
  });

  it('renders the empty state when there are no articles', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(listResponse([])));

    render(<AdminArticles />);

    expect(await screen.findByText('No articles found')).toBeInTheDocument();
  });

  it('lists articles with their publish status', async () => {
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminArticles />);

    expect(await screen.findByText('Published post')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Published' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Draft' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/articles/all', {
      headers: { Authorization: 'Bearer jwt-token' },
    });
  });

  it('creates a new article', async () => {
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminArticles />);
    fireEvent.click(await screen.findByRole('button', { name: /Write Article/ }));
    fillRequiredFields('New post', 'New body');
    fireEvent.click(screen.getByLabelText('Publish immediately'));
    fireEvent.click(screen.getByRole('button', { name: 'Save Article' }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt-token' },
        body: JSON.stringify({ ...emptyArticle, title: 'New post', content: 'New body', published: true }),
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Write New Article' })).not.toBeInTheDocument(),
    );
  });

  it('prefills the form and sends a PUT when editing', async () => {
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminArticles />);
    fireEvent.click((await screen.findAllByTitle('Edit Article'))[1]);

    expect(screen.getByRole('heading', { name: 'Edit Article' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Article Title')).toHaveValue('Draft post');

    fireEvent.click(screen.getByRole('button', { name: 'Update Article' }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/articles/a2', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt-token' },
        body: JSON.stringify({ ...emptyArticle, title: 'Draft post', content: 'Draft body' }),
      }),
    );
  });

  it('resets the form when the header toggle cancels editing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(listResponse()));

    render(<AdminArticles />);
    fireEvent.click((await screen.findAllByTitle('Edit Article'))[0]);
    expect(screen.getByPlaceholderText('Article Title')).toHaveValue('Published post');

    // Index 0 is the header toggle, which also reads "Cancel" while the form is open.
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Write Article/ }));

    expect(screen.getByRole('heading', { name: 'Write New Article' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Article Title')).toHaveValue('');
  });

  it('resets the form when the form cancel button is used', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(listResponse()));

    render(<AdminArticles />);
    fireEvent.click((await screen.findAllByTitle('Edit Article'))[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' })[1]);

    expect(screen.queryByRole('heading', { name: 'Edit Article' })).not.toBeInTheDocument();
  });

  it('toggles the publish status of an article', async () => {
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminArticles />);
    fireEvent.click(await screen.findByRole('button', { name: 'Draft' }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/articles/a2', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt-token' },
        body: JSON.stringify({ published: true }),
      }),
    );
  });

  it('deletes an article', async () => {
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminArticles />);
    fireEvent.click((await screen.findAllByTitle('Delete Article'))[0]);

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/articles/a1', {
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

    render(<AdminArticles />);
    fireEvent.click(await screen.findByRole('button', { name: /Write Article/ }));
    fillRequiredFields('Broken', 'Body');
    fireEvent.click(screen.getByRole('button', { name: 'Save Article' }));

    await waitFor(() => expect(alertMock).toHaveBeenCalledWith('Failed to save article'));
  });
});
