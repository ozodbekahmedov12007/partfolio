import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminSettings from './AdminSettings';

// A token whose payload decodes to { email: 'admin@example.com' }.
const TOKEN = `header.${btoa(JSON.stringify({ email: 'admin@example.com' }))}.signature`;

function jsonResponse(body: unknown, ok = true) {
  return { ok, json: async () => body };
}

// Most inputs are only labelled visually, so they are addressed by their name attribute.
function field(name: string): HTMLInputElement | HTMLTextAreaElement {
  const element = document.querySelector(`[name="${name}"]`);
  if (!element) throw new Error(`No settings field named ${name}`);
  return element as HTMLInputElement | HTMLTextAreaElement;
}

describe('AdminSettings', () => {
  beforeEach(() => {
    vi.stubGlobal('alert', vi.fn());
  });

  it('shows a spinner while the settings load', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));

    const { container } = render(<AdminSettings />);

    expect(container.querySelector('.animate-spin')).not.toBeNull();
  });

  it('merges the fetched settings over the defaults', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ heroName: 'Fetched Name' })));

    render(<AdminSettings />);

    await waitFor(() => expect(field('heroName')).toHaveValue('Fetched Name'));
    expect(field('experienceYears')).toHaveValue('3+');
  });

  it('keeps the defaults when the settings response is empty', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({})));

    render(<AdminSettings />);

    await waitFor(() => expect(field('heroName')).toHaveValue('Ozodbek'));
  });

  it('prefills the admin email from the stored token', async () => {
    localStorage.setItem('adminToken', TOKEN);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({})));

    render(<AdminSettings />);

    expect(await screen.findByDisplayValue('admin@example.com')).toBeInTheDocument();
  });

  it('switches the localised fields when another language tab is selected', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({})));

    render(<AdminSettings />);
    await waitFor(() => expect(field('heroGreeting_en')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'RU' }));

    expect(document.querySelector('[name="heroGreeting_en"]')).toBeNull();
    expect(field('heroGreeting_ru')).toHaveValue('Привет, я');
  });

  it('saves the edited settings and confirms with an alert', async () => {
    localStorage.setItem('adminToken', TOKEN);
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminSettings />);
    await waitFor(() => expect(field('heroName')).toBeInTheDocument());
    fireEvent.change(field('heroName'), { target: { value: 'New Name' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const [url, options] = fetchMock.mock.calls[1];
    expect(url).toBe('/api/settings');
    expect(options.method).toBe('POST');
    expect(options.headers.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(JSON.parse(options.body).heroName).toBe('New Name');
    expect(alert).toHaveBeenCalledWith('Settings saved successfully!');
  });

  it('alerts when saving the settings fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(jsonResponse({})).mockResolvedValueOnce(jsonResponse({}, false)),
    );

    render(<AdminSettings />);
    await waitFor(() => expect(field('heroName')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/ }));

    await waitFor(() => expect(alert).toHaveBeenCalledWith('Failed to save settings.'));
  });

  it('disables the bot test until a bot token is configured', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({})));

    render(<AdminSettings />);

    const testButton = await screen.findByRole('button', { name: /Test Bot Connection/ });
    expect(testButton).toBeDisabled();

    fireEvent.change(field('telegramBotToken'), { target: { value: 'bot-token' } });
    expect(testButton).toBeEnabled();
  });

  it('sends a test bot message', async () => {
    localStorage.setItem('adminToken', TOKEN);
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ success: true }));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminSettings />);
    await waitFor(() => expect(field('telegramBotToken')).toBeInTheDocument());
    fireEvent.change(field('telegramBotToken'), { target: { value: 'bot-token' } });
    fireEvent.click(screen.getByRole('button', { name: /Test Bot Connection/ }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/test-bot', {
        method: 'POST',
        headers: { Authorization: `Bearer ${TOKEN}` },
      }),
    );
    expect(alert).toHaveBeenCalledWith('Sinov xabari yuborildi! Telegram botingizni tekshiring.');
  });

  it('surfaces the bot error message', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(jsonResponse({ telegramBotToken: 'bot-token' }))
        .mockResolvedValueOnce(jsonResponse({ error: 'bot down' }, false)),
    );

    render(<AdminSettings />);
    fireEvent.click(await screen.findByRole('button', { name: /Test Bot Connection/ }));

    await waitFor(() => expect(alert).toHaveBeenCalledWith('Xatolik: bot down'));
  });

  it('updates the admin credentials and clears the password field', async () => {
    localStorage.setItem('adminToken', TOKEN);
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminSettings />);
    const passwordInput = await screen.findByPlaceholderText('Min 6 characters');
    fireEvent.change(passwordInput, { target: { value: 'new-password' } });
    fireEvent.click(screen.getByRole('button', { name: /Update Admin Credentials/ }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/admin/update-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
        body: JSON.stringify({ email: 'admin@example.com', password: 'new-password' }),
      }),
    );
    await waitFor(() => expect(passwordInput).toHaveValue(''));
  });

  it('requires an admin email before updating credentials', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminSettings />);
    fireEvent.click(await screen.findByRole('button', { name: /Update Admin Credentials/ }));

    expect(alert).toHaveBeenCalledWith('Email is required');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('surfaces a credentials update failure', async () => {
    localStorage.setItem('adminToken', TOKEN);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(jsonResponse({})).mockResolvedValueOnce(jsonResponse({ error: 'nope' }, false)),
    );

    render(<AdminSettings />);
    fireEvent.click(await screen.findByRole('button', { name: /Update Admin Credentials/ }));

    await waitFor(() => expect(alert).toHaveBeenCalledWith('Failed: nope'));
  });
});
