import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MessageSquare,
  Clock,
  Trash2,
  UserCheck,
  Send,
  RotateCcw,
  CheckCircle2,
  Paperclip,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ticketService, userService } from '../services/helpdeskService';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import { TICKET_PRIORITIES, TICKET_STATUSES, formatDate } from '../utils/constants';

export default function TicketDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [commentText, setCommentText] = useState('');
  const [statusForm, setStatusForm] = useState({ status: '', resolutionNotes: '' });
  const [selectedTech, setSelectedTech] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await ticketService.get(id);
      setTicket(data.ticket);
      setComments(data.comments || []);
      setActivities(data.activities || []);
      setStatusForm({
        status: data.ticket.status,
        resolutionNotes: data.ticket.resolutionNotes || '',
      });
      setSelectedTech(data.ticket.assignedTo?._id || '');
      setSelectedPriority(data.ticket.priority);
      setAdminRemarks(data.ticket.adminRemarks || '');

      if (user?.role === 'admin') {
        const techRes = await userService.getTechnicians();
        setTechnicians(techRes.data.technicians || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load ticket details.');
    } finally {
      setLoading(false);
    }
  }, [id, user?.role]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  const handleAssign = async () => {
    if (!selectedTech) return;
    setSaving(true);
    try {
      await ticketService.assign(id, selectedTech);
      toast.success('Technician assigned.');
      await loadTicket();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed.');
    } finally {
      setSaving(false);
    }
  };

  const handlePriorityUpdate = async () => {
    setSaving(true);
    try {
      await ticketService.update(id, { priority: selectedPriority });
      toast.success('Ticket priority updated.');
      await loadTicket();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update priority.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAdminRemarks = async () => {
    setSaving(true);
    try {
      await ticketService.update(id, { adminRemarks });
      toast.success('Admin remarks saved.');
      await loadTicket();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save admin remarks.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await ticketService.updateStatus(id, {
        status: statusForm.status,
        resolutionNotes: statusForm.resolutionNotes,
      });
      toast.success('Ticket status updated.');
      await loadTicket();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleReopen = async () => {
    setSaving(true);
    try {
      await ticketService.updateStatus(id, {
        status: 'Open',
        comment: 'Reopened by user',
      });
      toast.success('Ticket reopened.');
      await loadTicket();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to reopen ticket.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSaving(true);
    try {
      await ticketService.addComment(id, commentText.trim());
      setCommentText('');
      toast.success('Comment added.');
      await loadTicket();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add comment.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await ticketService.remove(id);
      toast.success('Ticket deleted.');
      navigate('/tickets');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete ticket.');
      setSaving(false);
      setConfirmDelete(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700">
        {error || 'Ticket not found.'}
      </div>
    );
  }

  const canDelete =
    user?.role === 'admin' ||
    (String(ticket.createdBy?._id) === String(user?.id) && ticket.status === 'Open');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/tickets')}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-semibold text-blue-600">
                {ticket.ticketNumber}
              </span>
              <StatusBadge value={ticket.status} />
              <PriorityBadge value={ticket.priority} />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">{ticket.title}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user?.role === 'user' && ticket.status === 'Resolved' && (
            <button
              type="button"
              onClick={handleReopen}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl hover:bg-amber-100"
            >
              <RotateCcw className="w-4 h-4" />
              Reopen Ticket
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Ticket Content & Comments */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
              Description
            </h2>
            <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
              {ticket.description}
            </p>

            {ticket.attachments?.length > 0 && (
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-500 mb-2">Attachments</p>
                <div className="flex flex-wrap gap-2">
                  {ticket.attachments.map((att, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-xs text-slate-700"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      {att.originalName}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {ticket.resolutionNotes && (
              <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm mb-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Resolution Notes
                </div>
                <p className="text-sm text-emerald-900 whitespace-pre-wrap">
                  {ticket.resolutionNotes}
                </p>
              </div>
            )}

            {ticket.adminRemarks && (
              <div className="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-200">
                <p className="text-blue-900 font-semibold text-sm mb-1">Admin Remarks</p>
                <p className="text-sm text-blue-900 whitespace-pre-wrap">{ticket.adminRemarks}</p>
              </div>
            )}
          </div>

          {/* Comments */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Comments ({comments.length})
              </h2>
            </div>

            {comments.length === 0 ? (
              <p className="text-sm text-slate-500">No comments yet.</p>
            ) : (
              <div className="space-y-3">
                {comments.map((c) => (
                  <div key={c._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                      <span className="font-semibold text-slate-800">
                        {c.author?.name || 'User'} ({c.author?.role})
                      </span>
                      <span>{formatDate(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{c.message}</p>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddComment} className="flex gap-2 pt-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment or update..."
                className="flex-1 px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={saving || !commentText.trim()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                Post
              </button>
            </form>
          </div>
        </div>

        {/* Sidebar Metadata & Role Actions */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3 text-sm">
            <h2 className="text-base font-semibold text-slate-900">Ticket Information</h2>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Category</span>
              <span className="font-medium text-slate-900">{ticket.category}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Created By</span>
              <span className="font-medium text-slate-900">{ticket.createdBy?.name}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Assigned Staff</span>
              <span className="font-medium text-slate-900">
                {ticket.assignedTo?.name || 'Unassigned'}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Created</span>
              <span className="text-slate-700">{formatDate(ticket.createdAt)}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Last Updated</span>
              <span className="text-slate-700">{formatDate(ticket.updatedAt)}</span>
            </div>
          </div>

          {/* Admin Assign & Priority */}
          {user?.role === 'admin' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-600" />
                Admin Controls
              </h2>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-600">
                  Assign IT Technician
                </label>
                <div className="flex gap-2">
                  <select
                    value={selectedTech}
                    onChange={(e) => setSelectedTech(e.target.value)}
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="">Select technician...</option>
                    {technicians.map((tech) => (
                      <option key={tech._id} value={tech._id}>
                        {tech.name} ({tech.department})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAssign}
                    disabled={saving || !selectedTech}
                    className="px-3.5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl disabled:opacity-50"
                  >
                    Assign
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-600">Change Priority</label>
                <div className="flex gap-2">
                  <select
                    value={selectedPriority}
                    onChange={(e) => setSelectedPriority(e.target.value)}
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    {TICKET_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handlePriorityUpdate}
                    disabled={saving}
                    className="px-3.5 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl disabled:opacity-50"
                  >
                    Save
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-600">Admin Remarks</label>
                <textarea
                  rows={2}
                  value={adminRemarks}
                  onChange={(e) => setAdminRemarks(e.target.value)}
                  placeholder="Add official admin remarks..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
                <button
                  type="button"
                  onClick={handleSaveAdminRemarks}
                  disabled={saving}
                  className="w-full py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl disabled:opacity-50"
                >
                  Save Remarks
                </button>
              </div>
            </div>
          )}

          {/* Staff / Admin Status & Resolution Update */}
          {(user?.role === 'technician' || user?.role === 'admin') && (
            <form
              onSubmit={handleStatusUpdate}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
            >
              <h2 className="text-base font-semibold text-slate-900">Update Status &amp; Resolution</h2>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
                <select
                  value={statusForm.status}
                  onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  {TICKET_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Resolution Notes
                </label>
                <textarea
                  rows={3}
                  value={statusForm.resolutionNotes}
                  onChange={(e) =>
                    setStatusForm({ ...statusForm, resolutionNotes: e.target.value })
                  }
                  placeholder="Document troubleshooting steps and root cause..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl disabled:opacity-50"
              >
                {saving ? 'Updating...' : 'Save Status Update'}
              </button>
            </form>
          )}

          {/* Activity Timeline */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              Activity History
            </h2>
            <div className="space-y-3 max-h-72 overflow-y-auto">
              {activities.map((a) => (
                <div key={a._id} className="text-xs border-l-2 border-blue-200 pl-3 py-0.5">
                  <p className="font-semibold text-slate-800">{a.performedBy?.name || 'System'}</p>
                  <p className="text-slate-600">{a.comment}</p>
                  <p className="text-slate-400 mt-0.5">{formatDate(a.createdAt)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete Support Ticket"
        message={`Are you sure you want to permanently delete ${ticket.ticketNumber}? This cannot be undone.`}
        confirmLabel="Delete Ticket"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
        loading={saving}
      />
    </div>
  );
}
