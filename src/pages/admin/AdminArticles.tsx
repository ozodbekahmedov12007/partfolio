import React, { useState, useEffect } from 'react';
import { Plus, Trash2, FileText, Check, X } from 'lucide-react';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminFormCard from '../../components/admin/AdminFormCard';
import AdminTable from '../../components/admin/AdminTable';
import { AdminInputField, AdminTextareaField } from '../../components/admin/AdminField';
import { apiDelete, apiList, apiPost, apiPut } from '../../lib/api';
import { adminDeleteButton, adminEditButton, adminMonoTextarea, adminPrimaryButton } from '../../lib/styles';

const EMPTY_ARTICLE = {
  title: '',
  title_uz: '',
  title_ru: '',
  content: '',
  content_uz: '',
  content_ru: '',
  published: false,
};

export default function AdminArticles() {
  const [articles, setArticles] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newArticle, setNewArticle] = useState(EMPTY_ARTICLE);

  const fetchArticles = async () => setArticles(await apiList<any>('/api/articles/all', { auth: true }));

  useEffect(() => { fetchArticles(); }, []);

  const closeForm = () => {
    setIsAdding(false);
    setEditingId(null);
    setNewArticle(EMPTY_ARTICLE);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiPut(`/api/articles/${editingId}`, newArticle, { auth: true });
      } else {
        await apiPost('/api/articles', newArticle, { auth: true });
      }
      closeForm();
      fetchArticles();
    } catch {
      alert('Failed to save article');
    }
  };

  const handleEdit = (article: any) => {
    setEditingId(article.id);
    setNewArticle({
      title: article.title || '',
      title_uz: article.title_uz || '',
      title_ru: article.title_ru || '',
      content: article.content || '',
      content_uz: article.content_uz || '',
      content_ru: article.content_ru || '',
      published: article.published || false,
    });
    setIsAdding(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTogglePublish = async (id: string, currentStatus: boolean) => {
    await apiPut(`/api/articles/${id}`, { published: !currentStatus }, { auth: true });
    fetchArticles();
  };

  const handleDelete = async (id: string) => {
    await apiDelete(`/api/articles/${id}`, { auth: true });
    fetchArticles();
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Manage Articles">
        <button onClick={() => (isAdding ? closeForm() : setIsAdding(true))} className={adminPrimaryButton}>
          <Plus size={20} /> {isAdding ? 'Cancel' : 'Write Article'}
        </button>
      </AdminPageHeader>

      {isAdding && (
        <AdminFormCard
          title={editingId ? 'Edit Article' : 'Write New Article'}
          subtitle={editingId ? 'Update your existing article.' : 'Share your knowledge with the world.'}
          submitLabel={editingId ? 'Update Article' : 'Save Article'}
          onSubmit={handleAdd}
          onCancel={closeForm}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <AdminInputField
              label="Title (EN) *"
              required
              type="text"
              value={newArticle.title}
              onChange={e => setNewArticle({ ...newArticle, title: e.target.value })}
              placeholder="Article Title"
            />
            <AdminInputField
              label="Title (UZ)"
              type="text"
              value={newArticle.title_uz}
              onChange={e => setNewArticle({ ...newArticle, title_uz: e.target.value })}
              placeholder="Maqola sarlavhasi"
            />
            <AdminInputField
              label="Title (RU)"
              type="text"
              value={newArticle.title_ru}
              onChange={e => setNewArticle({ ...newArticle, title_ru: e.target.value })}
              placeholder="Заголовок статьи"
            />
          </div>

          <div className="space-y-4">
            <AdminTextareaField
              label="Content (EN) *"
              required
              rows={5}
              value={newArticle.content}
              onChange={e => setNewArticle({ ...newArticle, content: e.target.value })}
              placeholder="Write your article here..."
              textareaClassName={adminMonoTextarea}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AdminTextareaField
                label="Content (UZ)"
                rows={5}
                value={newArticle.content_uz}
                onChange={e => setNewArticle({ ...newArticle, content_uz: e.target.value })}
                placeholder="Maqola matni..."
                textareaClassName={adminMonoTextarea}
              />
              <AdminTextareaField
                label="Content (RU)"
                rows={5}
                value={newArticle.content_ru}
                onChange={e => setNewArticle({ ...newArticle, content_ru: e.target.value })}
                placeholder="Текст статьи..."
                textareaClassName={adminMonoTextarea}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="published"
              checked={newArticle.published}
              onChange={e => setNewArticle({ ...newArticle, published: e.target.checked })}
              className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
            />
            <label htmlFor="published" className="text-sm font-medium text-gray-700">Publish immediately</label>
          </div>
        </AdminFormCard>
      )}

      <AdminTable
        columns={[
          { label: 'Title' },
          { label: 'Status' },
          { label: 'Views' },
          { label: 'Date' },
          { label: 'Actions', align: 'right' },
        ]}
        rows={articles}
        empty={{ icon: FileText, title: 'No articles found', description: 'Start writing to share your thoughts.' }}
        renderRow={(article: any) => (
          <tr key={article.id} className="hover:bg-gray-50 transition-colors">
            <td className="px-6 py-5 font-bold text-gray-900">{article.title}</td>
            <td className="px-6 py-5">
              <button
                onClick={() => handleTogglePublish(article.id, article.published)}
                className={`px-3 py-1 text-xs font-medium rounded-full border flex items-center gap-1 w-max ${
                  article.published
                    ? 'bg-green-50 text-green-700 border-green-100 hover:bg-green-100'
                    : 'bg-yellow-50 text-yellow-700 border-yellow-100 hover:bg-yellow-100'
                }`}
              >
                {article.published ? <Check size={12} /> : <X size={12} />}
                {article.published ? 'Published' : 'Draft'}
              </button>
            </td>
            <td className="px-6 py-5 text-sm text-gray-500">{article.views}</td>
            <td className="px-6 py-5 text-sm text-gray-500">{new Date(article.createdAt).toLocaleDateString()}</td>
            <td className="px-6 py-5 text-right space-x-2">
              <button onClick={() => handleEdit(article)} className={adminEditButton} title="Edit Article">
                <Plus size={18} className="rotate-45" />
              </button>
              <button onClick={() => handleDelete(article.id)} className={adminDeleteButton} title="Delete Article">
                <Trash2 size={18} />
              </button>
            </td>
          </tr>
        )}
      />
    </div>
  );
}
