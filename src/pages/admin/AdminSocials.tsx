import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Link as LinkIcon } from 'lucide-react';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminFormCard from '../../components/admin/AdminFormCard';
import AdminTable from '../../components/admin/AdminTable';
import { AdminField, AdminInputField } from '../../components/admin/AdminField';
import { apiDelete, apiList, apiPost } from '../../lib/api';
import { adminDeleteButton, adminInput, adminPrimaryButton } from '../../lib/styles';

const EMPTY_SOCIAL = { platform: 'GitHub', url: '' };
const PLATFORMS = ['GitHub', 'LinkedIn', 'Instagram', 'Twitter', 'Other'];

export default function AdminSocials() {
  const [socials, setSocials] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newSocial, setNewSocial] = useState(EMPTY_SOCIAL);

  const fetchSocials = async () => setSocials(await apiList<any>('/api/socials'));

  useEffect(() => { fetchSocials(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiPost('/api/socials', newSocial, { auth: true });
      setIsAdding(false);
      setNewSocial(EMPTY_SOCIAL);
      fetchSocials();
    } catch {
      alert('Failed to add social link');
    }
  };

  const handleDelete = async (id: string) => {
    await apiDelete(`/api/socials/${id}`, { auth: true });
    fetchSocials();
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Manage Social Links">
        <button onClick={() => setIsAdding(!isAdding)} className={adminPrimaryButton}>
          <Plus size={20} /> {isAdding ? 'Cancel' : 'Add New Link'}
        </button>
      </AdminPageHeader>

      {isAdding && (
        <AdminFormCard
          title="Add Social Link"
          subtitle="Add a link to your social media profiles."
          submitLabel="Save"
          onSubmit={handleAdd}
          onCancel={() => setIsAdding(false)}
          formClassName="flex flex-col md:flex-row gap-6 items-end"
          actionsClassName="flex gap-3 w-full md:w-auto"
        >
          <AdminField label="Platform *" className="flex-1 w-full">
            <select
              value={newSocial.platform}
              onChange={e => setNewSocial({ ...newSocial, platform: e.target.value })}
              className={adminInput}
            >
              {PLATFORMS.map(platform => (
                <option key={platform} value={platform}>
                  {platform === 'Twitter' ? 'Twitter / X' : platform}
                </option>
              ))}
            </select>
          </AdminField>
          <AdminInputField
            label="URL *"
            className="flex-[2] w-full"
            required
            type="url"
            value={newSocial.url}
            onChange={e => setNewSocial({ ...newSocial, url: e.target.value })}
            placeholder="https://..."
          />
        </AdminFormCard>
      )}

      <AdminTable
        columns={[{ label: 'Platform' }, { label: 'URL' }, { label: 'Actions', align: 'right' }]}
        rows={socials}
        empty={{
          icon: LinkIcon,
          title: 'No social links found',
          description: 'Get started by adding your first social link.',
        }}
        renderRow={(social: any) => (
          <tr key={social.id} className="hover:bg-gray-50 transition-colors">
            <td className="px-6 py-5 font-bold text-gray-900">{social.platform}</td>
            <td className="px-6 py-5 text-blue-600 hover:underline">
              <a href={social.url} target="_blank" rel="noreferrer">{social.url}</a>
            </td>
            <td className="px-6 py-5 text-right">
              <button onClick={() => handleDelete(social.id)} className={adminDeleteButton} title="Delete Link">
                <Trash2 size={18} />
              </button>
            </td>
          </tr>
        )}
      />
    </div>
  );
}
