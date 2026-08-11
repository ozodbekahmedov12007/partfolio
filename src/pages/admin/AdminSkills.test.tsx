import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AdminSkills from './AdminSkills';

const skills = [
  { id: 'sk1', name: 'React', category: 'Frontend', percentage: 90 },
  { id: 'sk2', name: 'Express', category: 'Backend', percentage: 75 },
];

function listResponse(rows: unknown[] = skills) {
  return { ok: true, json: async () => rows };
}

function openForm() {
  fireEvent.click(screen.getByRole('button', { name: /Add New Skill/ }));
}

function fillRequiredFields(name = 'Prisma', category = 'Backend') {
  fireEvent.change(screen.getByPlaceholderText('e.g. React, Node.js, Docker'), {
    target: { value: name },
  });
  // The EN, UZ and RU category inputs share a placeholder; the first one is EN.
  fireEvent.change(screen.getAllByPlaceholderText('e.g. Frontend')[0], {
    target: { value: category },
  });
}

describe('AdminSkills', () => {
  it('renders the empty state when there are no skills', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(listResponse([])));

    render(<AdminSkills />);

    expect(await screen.findByText('No skills found')).toBeInTheDocument();
  });

  it('lists skills with their categories and proficiency', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(listResponse()));

    render(<AdminSkills />);

    expect(await screen.findByText('React')).toBeInTheDocument();
    expect(screen.getByText('Frontend')).toBeInTheDocument();
    expect(screen.getByText('90%')).toBeInTheDocument();
    expect(screen.getByText('Express')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
  });

  it('posts a new skill with the default proficiency and resets the form', async () => {
    localStorage.setItem('adminToken', 'jwt-token');
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminSkills />);
    await screen.findByText('React');
    openForm();
    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: 'Save Skill' }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt-token' },
        body: JSON.stringify({
          name: 'Prisma',
          category: 'Backend',
          category_uz: '',
          category_ru: '',
          percentage: 80,
        }),
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Add New Skill' })).not.toBeInTheDocument(),
    );
  });

  it('coerces a non-numeric proficiency to zero', async () => {
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminSkills />);
    await screen.findByText('React');
    openForm();
    fillRequiredFields();
    fireEvent.change(screen.getByPlaceholderText('80'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Skill' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).percentage).toBe(0);
  });

  it('alerts when creation fails', async () => {
    const alertMock = vi.fn();
    vi.stubGlobal('alert', alertMock);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(listResponse()).mockResolvedValueOnce({ ok: false, json: async () => ({}) }),
    );

    render(<AdminSkills />);
    await screen.findByText('React');
    openForm();
    fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: 'Save Skill' }));

    await waitFor(() => expect(alertMock).toHaveBeenCalledWith('Failed to add skill'));
  });

  it('deletes a skill with the admin token', async () => {
    localStorage.setItem('adminToken', 'jwt-token');
    const fetchMock = vi.fn().mockResolvedValue(listResponse());
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminSkills />);
    fireEvent.click((await screen.findAllByTitle('Delete Skill'))[1]);

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/skills/sk2', {
        method: 'DELETE',
        headers: { Authorization: 'Bearer jwt-token' },
      }),
    );
  });
});
