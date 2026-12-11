import { useEffect, useState, useCallback } from 'react';
import {
  BookOpen,
  Plus,
  Trash2,
  Upload,
  Loader2,
  CheckCircle2,
  Clock,
  Search,
  Pencil,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import { knowledgeService } from '../services/helpdeskService';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { TICKET_CATEGORIES, formatDate } from '../utils/constants';

export default function KnowledgeBasePage() {
  const toast = useToast();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editingDoc, setEditingDoc] = useState(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Wi-Fi',
    content: '',
    isPublished: true,
  });
  const [file, setFile] = useState(null);

  const loadDocs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (categoryFilter) params.category = categoryFilter;
      const { data } = await knowledgeService.list(params);
      setDocs(data.documents || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load knowledge base.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, toast]);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', form.title);
      formData.append('description', form.description);
      formData.append('category', form.category);
      formData.append('isPublished', String(form.isPublished));
      if (file) {
        formData.append('file', file);
      } else {
        formData.append('content', form.content);
      }

      const { data } = await knowledgeService.create(formData);
      toast.success(data.message || 'Document saved.');
      setForm({ title: '', description: '', category: 'Wi-Fi', content: '', isPublished: true });
      setFile(null);
      await loadDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save knowledge document.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateDoc = async (e) => {
    e.preventDefault();
    if (!editingDoc) return;
    setSubmitting(true);
    try {
      await knowledgeService.update(editingDoc._id, {
        title: editingDoc.title,
        description: editingDoc.description,
        category: editingDoc.category,
        content: editingDoc.content,
        isPublished: editingDoc.isPublished,
      });
      toast.success('Knowledge article updated.');
      setEditingDoc(null);
      await loadDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update article.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePublish = async (doc) => {
    try {
      const { data } = await knowledgeService.togglePublish(doc._id);
      toast.success(data.message);
      await loadDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to toggle publish state.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await knowledgeService.remove(deleteTarget._id);
      toast.success('Document deleted.');
      setDeleteTarget(null);
      await loadDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete document.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Troubleshooting Knowledge Base</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Add, edit, publish, and index troubleshooting articles for Gemini + Pinecone RAG
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Document Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 h-fit"
        >
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-blue-600" />
            Add Knowledge Article
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Title</label>
            <input
              type="text"
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Campus Wi-Fi Setup & Reset Guide"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white"
            >
              {TICKET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brief summary of this guide"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Upload PDF or TXT (Optional)
            </label>
            <label className="flex items-center gap-2 px-3.5 py-2.5 border border-dashed border-slate-300 rounded-xl cursor-pointer hover:bg-slate-50 text-xs text-slate-600">
              <Upload className="w-4 h-4 text-slate-400" />
              <span className="truncate">{file ? file.name : 'Choose .pdf or .txt file'}</span>
              <input
                type="file"
                accept=".pdf,.txt"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          {!file && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Article Content
              </label>
              <textarea
                rows={5}
                required={!file}
                minLength={20}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="Paste step-by-step troubleshooting instructions..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
          )}

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
              className="rounded border-slate-300 text-blue-600"
            />
            Publish immediately
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            Save &amp; Index Article
          </button>
        </form>

        {/* Indexed Documents List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search articles by title or content..."
                className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white"
            >
              <option value="">All Categories</option>
              {TICKET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600" />
                Knowledge Articles ({docs.length})
              </h2>
            </div>

            {loading ? (
              <div className="py-16 flex justify-center">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : docs.length === 0 ? (
              <div className="py-16 text-center px-4">
                <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-medium text-slate-700">No matching articles</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {docs.map((doc) => (
                  <div key={doc._id} className="p-5 flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                          {doc.category}
                        </span>
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                            doc.isPublished !== false
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {doc.isPublished !== false ? 'Published' : 'Unpublished'}
                        </span>
                        {doc.isIndexed ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" />
                            Indexed ({doc.chunkCount} chunks)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                            <Clock className="w-3 h-3" />
                            Saved (Not indexed)
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mt-1.5">{doc.title}</h3>
                      {doc.description && (
                        <p className="text-xs text-slate-600 mt-0.5">{doc.description}</p>
                      )}
                      <p className="text-xs text-slate-400 mt-1.5">
                        Updated {formatDate(doc.updatedAt)} • Source: {doc.sourceType.toUpperCase()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(doc)}
                        className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl"
                        title={doc.isPublished !== false ? 'Unpublish' : 'Publish'}
                      >
                        {doc.isPublished !== false ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingDoc({ ...doc })}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-xl"
                        title="Edit article"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(doc)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-xl"
                        title="Delete document"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Edit Knowledge Article</h2>
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUpdateDoc} className="space-y-4">
              <input
                type="text"
                required
                value={editingDoc.title}
                onChange={(e) => setEditingDoc({ ...editingDoc, title: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
              <select
                value={editingDoc.category}
                onChange={(e) => setEditingDoc({ ...editingDoc, category: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white"
              >
                {TICKET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={editingDoc.description || ''}
                onChange={(e) => setEditingDoc({ ...editingDoc, description: e.target.value })}
                placeholder="Description"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
              <textarea
                rows={6}
                required
                value={editingDoc.content}
                onChange={(e) => setEditingDoc({ ...editingDoc, content: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl"
              >
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Knowledge Document"
        message={`Delete "${deleteTarget?.title}" and remove its vectors from Pinecone?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
