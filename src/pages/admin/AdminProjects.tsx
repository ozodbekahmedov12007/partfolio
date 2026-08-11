import React, { useState, useEffect } from 'react';
import { Plus, Trash2, ExternalLink, Github, Image as ImageIcon, FolderKanban } from 'lucide-react';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminFormCard from '../../components/admin/AdminFormCard';
import AdminTable from '../../components/admin/AdminTable';
import { AdminField, AdminInputField, AdminTextareaField } from '../../components/admin/AdminField';
import { apiDelete, apiList, apiPost, apiPut } from '../../lib/api';
import {
  adminDeleteButton,
  adminEditButton,
  adminInput,
  adminPrimaryButton,
} from '../../lib/styles';

const EMPTY_PROJECT = {
  title: '',
  title_uz: '',
  title_ru: '',
  description: '',
  description_uz: '',
  description_ru: '',
  techStack: '',
  githubLink: '',
  liveLink: '',
  imageUrl: '',
};

export default function AdminProjects() {
  const [projects, setProjects] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newProject, setNewProject] = useState(EMPTY_PROJECT);

  const fetchProjects = async () => setProjects(await apiList<any>('/api/projects'));

  useEffect(() => { fetchProjects(); }, []);

  const closeForm = () => {
    setIsAdding(false);
    setEditingId(null);
    setNewProject(EMPTY_PROJECT);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewProject({ ...newProject, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...newProject,
      techStack: newProject.techStack.split(',').map(s => s.trim()).filter(Boolean),
    };

    try {
      if (editingId) {
        await apiPut(`/api/projects/${editingId}`, payload, { auth: true });
      } else {
        await apiPost('/api/projects', payload, { auth: true });
      }
      closeForm();
      fetchProjects();
    } catch {
      alert('Failed to save project');
    }
  };

  const handleEdit = (project: any) => {
    setEditingId(project.id);
    setNewProject({
      title: project.title || '',
      title_uz: project.title_uz || '',
      title_ru: project.title_ru || '',
      description: project.description || '',
      description_uz: project.description_uz || '',
      description_ru: project.description_ru || '',
      techStack: Array.isArray(project.techStack) ? project.techStack.join(', ') : project.techStack || '',
      githubLink: project.githubLink || '',
      liveLink: project.liveLink || '',
      imageUrl: project.imageUrl || '',
    });
    setIsAdding(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    await apiDelete(`/api/projects/${id}`, { auth: true });
    fetchProjects();
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Manage Projects">
        <button onClick={() => (isAdding ? closeForm() : setIsAdding(true))} className={adminPrimaryButton}>
          <Plus size={20} /> {isAdding ? 'Cancel' : 'Add New Project'}
        </button>
      </AdminPageHeader>

      {isAdding && (
        <AdminFormCard
          title={editingId ? 'Edit Project' : 'Create New Project'}
          subtitle={
            editingId
              ? 'Update your existing project details.'
              : 'Fill in the details below to add a new project to your portfolio.'
          }
          submitLabel={editingId ? 'Update Project' : 'Publish Project'}
          onSubmit={handleAddProject}
          onCancel={closeForm}
          actionsClassName="flex justify-end gap-3 pt-4 border-t border-gray-100"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <AdminInputField
                label="Project Title (EN) *"
                required
                type="text"
                placeholder="e.g. E-Commerce Platform"
                value={newProject.title}
                onChange={e => setNewProject({ ...newProject, title: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-4">
                <AdminInputField
                  label="Title (UZ)"
                  type="text"
                  placeholder="Loyiha nomi"
                  value={newProject.title_uz}
                  onChange={e => setNewProject({ ...newProject, title_uz: e.target.value })}
                />
                <AdminInputField
                  label="Title (RU)"
                  type="text"
                  placeholder="Название проекта"
                  value={newProject.title_ru}
                  onChange={e => setNewProject({ ...newProject, title_ru: e.target.value })}
                />
              </div>
              <AdminInputField
                label="Tech Stack *"
                hint="Separate technologies with commas."
                required
                type="text"
                placeholder="e.g. React, Node.js, Tailwind CSS"
                value={newProject.techStack}
                onChange={e => setNewProject({ ...newProject, techStack: e.target.value })}
              />
            </div>

            <div className="space-y-4">
              <AdminField label="Project Image">
                <input type="file" accept="image/*" onChange={handleImageUpload} className={adminInput} />
                {newProject.imageUrl && (
                  <div className="mt-2">
                    <img
                      src={newProject.imageUrl}
                      alt="Preview"
                      className="h-20 w-auto rounded-md object-cover border border-gray-200"
                    />
                  </div>
                )}
              </AdminField>

              <div className="grid grid-cols-2 gap-4">
                <AdminField label="GitHub Link">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Github size={18} className="text-gray-400" />
                    </div>
                    <input
                      type="url"
                      placeholder="https://github.com/..."
                      value={newProject.githubLink}
                      onChange={e => setNewProject({ ...newProject, githubLink: e.target.value })}
                      className={`pl-10 ${adminInput}`}
                    />
                  </div>
                </AdminField>
                <AdminField label="Live Demo Link">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <ExternalLink size={18} className="text-gray-400" />
                    </div>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={newProject.liveLink}
                      onChange={e => setNewProject({ ...newProject, liveLink: e.target.value })}
                      className={`pl-10 ${adminInput}`}
                    />
                  </div>
                </AdminField>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <AdminTextareaField
              label="Short Description (EN) *"
              required
              rows={3}
              placeholder="Describe what the project does..."
              value={newProject.description}
              onChange={e => setNewProject({ ...newProject, description: e.target.value })}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AdminTextareaField
                label="Description (UZ)"
                rows={3}
                placeholder="Loyiha haqida qisqacha..."
                value={newProject.description_uz}
                onChange={e => setNewProject({ ...newProject, description_uz: e.target.value })}
              />
              <AdminTextareaField
                label="Description (RU)"
                rows={3}
                placeholder="Краткое описание проекта..."
                value={newProject.description_ru}
                onChange={e => setNewProject({ ...newProject, description_ru: e.target.value })}
              />
            </div>
          </div>
        </AdminFormCard>
      )}

      <AdminTable
        columns={[
          { label: 'Project Details' },
          { label: 'Tech Stack' },
          { label: 'Links' },
          { label: 'Actions', align: 'right' },
        ]}
        rows={projects}
        empty={{
          icon: FolderKanban,
          title: 'No projects found',
          description: 'Get started by adding your first project.',
        }}
        renderRow={(project: any) => (
          <tr key={project.id} className="hover:bg-gray-50 transition-colors">
            <td className="px-6 py-5">
              <div className="flex items-center">
                {project.imageUrl ? (
                  <img
                    className="h-12 w-12 rounded-lg object-cover mr-4 border border-gray-200 shadow-sm"
                    src={project.imageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-lg bg-gray-100 flex items-center justify-center mr-4 border border-gray-200 text-gray-400">
                    <ImageIcon size={20} />
                  </div>
                )}
                <div>
                  <div className="text-sm font-bold text-gray-900">{project.title}</div>
                  <div className="text-sm text-gray-500 truncate max-w-xs mt-0.5">{project.description}</div>
                </div>
              </div>
            </td>
            <td className="px-6 py-5">
              <div className="flex flex-wrap gap-1.5">
                {project.techStack.slice(0, 3).map((tech: string) => (
                  <span
                    key={tech}
                    className="px-2.5 py-1 text-[11px] font-medium bg-blue-50 text-blue-700 rounded-md border border-blue-100"
                  >
                    {tech}
                  </span>
                ))}
                {project.techStack.length > 3 && (
                  <span className="px-2.5 py-1 text-[11px] font-medium bg-gray-100 text-gray-600 rounded-md border border-gray-200">
                    +{project.techStack.length - 3}
                  </span>
                )}
              </div>
            </td>
            <td className="px-6 py-5">
              <div className="flex gap-3 text-gray-400">
                {project.githubLink && (
                  <a
                    href={project.githubLink}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 hover:bg-gray-100 rounded-md hover:text-gray-900 transition-colors"
                    title="GitHub Repository"
                  >
                    <Github size={18} />
                  </a>
                )}
                {project.liveLink && (
                  <a
                    href={project.liveLink}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 hover:bg-gray-100 rounded-md hover:text-blue-600 transition-colors"
                    title="Live Demo"
                  >
                    <ExternalLink size={18} />
                  </a>
                )}
              </div>
            </td>
            <td className="px-6 py-5 text-right text-sm font-medium space-x-2">
              <button onClick={() => handleEdit(project)} className={adminEditButton} title="Edit Project">
                <Plus size={18} className="rotate-45" />
              </button>
              <button onClick={() => handleDelete(project.id)} className={adminDeleteButton} title="Delete Project">
                <Trash2 size={18} />
              </button>
            </td>
          </tr>
        )}
      />
    </div>
  );
}
