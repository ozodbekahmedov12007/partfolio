import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Code2 } from 'lucide-react';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminFormCard from '../../components/admin/AdminFormCard';
import AdminTable from '../../components/admin/AdminTable';
import { AdminInputField } from '../../components/admin/AdminField';
import { apiDelete, apiList, apiPost } from '../../lib/api';
import { adminDeleteButton, adminPrimaryButton } from '../../lib/styles';

const EMPTY_SKILL = { name: '', category: '', category_uz: '', category_ru: '', percentage: 80 };

export default function AdminSkills() {
  const [skills, setSkills] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newSkill, setNewSkill] = useState(EMPTY_SKILL);

  const fetchSkills = async () => setSkills(await apiList<any>('/api/skills'));

  useEffect(() => { fetchSkills(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiPost('/api/skills', newSkill, { auth: true });
      setIsAdding(false);
      setNewSkill(EMPTY_SKILL);
      fetchSkills();
    } catch {
      alert('Failed to add skill');
    }
  };

  const handleDelete = async (id: string) => {
    await apiDelete(`/api/skills/${id}`, { auth: true });
    fetchSkills();
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Manage Skills">
        <button onClick={() => setIsAdding(!isAdding)} className={adminPrimaryButton}>
          <Plus size={20} /> {isAdding ? 'Cancel' : 'Add New Skill'}
        </button>
      </AdminPageHeader>

      {isAdding && (
        <AdminFormCard
          title="Add New Skill"
          subtitle="Add a new technical skill to your portfolio."
          submitLabel="Save Skill"
          onSubmit={handleAdd}
          onCancel={() => setIsAdding(false)}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <AdminInputField
                label="Skill Name *"
                required
                type="text"
                value={newSkill.name}
                onChange={e => setNewSkill({ ...newSkill, name: e.target.value })}
                placeholder="e.g. React, Node.js, Docker"
              />
              <AdminInputField
                label="Proficiency (%) *"
                required
                type="number"
                min="0"
                max="100"
                value={newSkill.percentage}
                onChange={e => setNewSkill({ ...newSkill, percentage: parseInt(e.target.value) || 0 })}
                placeholder="80"
              />
            </div>
            <div className="space-y-4">
              <AdminInputField
                label="Category (EN) *"
                required
                type="text"
                value={newSkill.category}
                onChange={e => setNewSkill({ ...newSkill, category: e.target.value })}
                placeholder="e.g. Frontend"
              />
              <div className="grid grid-cols-2 gap-4">
                <AdminInputField
                  label="Category (UZ)"
                  type="text"
                  value={newSkill.category_uz}
                  onChange={e => setNewSkill({ ...newSkill, category_uz: e.target.value })}
                  placeholder="e.g. Frontend"
                />
                <AdminInputField
                  label="Category (RU)"
                  type="text"
                  value={newSkill.category_ru}
                  onChange={e => setNewSkill({ ...newSkill, category_ru: e.target.value })}
                  placeholder="e.g. Frontend"
                />
              </div>
            </div>
          </div>
        </AdminFormCard>
      )}

      <AdminTable
        columns={[
          { label: 'Skill Name' },
          { label: 'Category' },
          { label: 'Proficiency' },
          { label: 'Actions', align: 'right' },
        ]}
        rows={skills}
        empty={{ icon: Code2, title: 'No skills found', description: 'Get started by adding your first skill.' }}
        renderRow={(skill: any) => (
          <tr key={skill.id} className="hover:bg-gray-50 transition-colors">
            <td className="px-6 py-5 font-bold text-gray-900">{skill.name}</td>
            <td className="px-6 py-5">
              <span className={`px-3 py-1 text-xs font-medium rounded-full border ${
                skill.category.toLowerCase() === 'frontend' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                skill.category.toLowerCase() === 'backend' ? 'bg-purple-50 text-purple-700 border-purple-100' :
                'bg-gray-50 text-gray-700 border-gray-200'
              }`}>
                {skill.category}
              </span>
            </td>
            <td className="px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="w-full bg-gray-200 rounded-full h-2 max-w-[100px]">
                  <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${skill.percentage}%` }}></div>
                </div>
                <span className="text-sm font-medium text-gray-600">{skill.percentage}%</span>
              </div>
            </td>
            <td className="px-6 py-5 text-right">
              <button onClick={() => handleDelete(skill.id)} className={adminDeleteButton} title="Delete Skill">
                <Trash2 size={18} />
              </button>
            </td>
          </tr>
        )}
      />
    </div>
  );
}
