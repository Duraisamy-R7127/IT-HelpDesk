import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  Clock,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  Bot,
  Users,
  UserCheck,
  BookOpen,
  Activity,
  ArrowRight,
  Flame,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { dashboardService } from '../services/helpdeskService';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { formatDate } from '../utils/constants';

function StatCard({ label, value, icon: Icon, tone = 'blue' }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    slate: 'bg-slate-100 text-slate-700',
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">{value ?? 0}</p>
        </div>
        <div className={`p-3 rounded-xl ${tones[tone] || tones.blue}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    dashboardService
      .getStats()
      .then((res) => {
        if (active) {
          setData(res.data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load dashboard statistics.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700">
        <p className="font-semibold">Dashboard Error</p>
        <p className="text-sm mt-1">{error}</p>
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentTickets = data?.recentTickets || [];
  const recentActivities = data?.recentActivities || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {user?.role === 'admin'
              ? 'Admin Overview'
              : user?.role === 'technician'
              ? 'Technician Dashboard'
              : `Welcome back, ${user?.name}`}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time helpdesk metrics and ticket status overview
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/ai-assistant"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors"
          >
            <Bot className="w-4 h-4" />
            AI Assistant
          </Link>
          {user?.role === 'user' && (
            <Link
              to="/tickets/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              Create Ticket
            </Link>
          )}
        </div>
      </div>

      {/* Role-specific KPI cards */}
      {user?.role === 'admin' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Users" value={stats.totalUsers} icon={Users} tone="slate" />
          <StatCard label="Total Tickets" value={stats.totalTickets} icon={Ticket} tone="blue" />
          <StatCard label="Open Tickets" value={stats.openTickets} icon={AlertCircle} tone="indigo" />
          <StatCard label="In Progress" value={stats.inProgressTickets} icon={Clock} tone="amber" />
          <StatCard label="Resolved Tickets" value={stats.resolvedTickets} icon={CheckCircle2} tone="emerald" />
          <StatCard label="Closed Tickets" value={stats.closedTickets} icon={CheckCircle2} tone="slate" />
          <StatCard label="High Priority" value={stats.highPriorityTickets} icon={Flame} tone="amber" />
          <StatCard label="Critical Tickets" value={stats.criticalTickets} icon={Flame} tone="red" />
        </div>
      ) : user?.role === 'technician' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Assigned Tickets" value={stats.totalTickets} icon={Ticket} tone="blue" />
          <StatCard label="Pending (Assigned)" value={stats.assignedTickets} icon={Clock} tone="indigo" />
          <StatCard label="In Progress" value={stats.inProgressTickets} icon={AlertCircle} tone="amber" />
          <StatCard label="Resolved" value={stats.resolvedTickets} icon={CheckCircle2} tone="emerald" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Tickets" value={stats.totalTickets} icon={Ticket} tone="blue" />
          <StatCard label="Open Tickets" value={stats.openTickets} icon={AlertCircle} tone="indigo" />
          <StatCard label="In Progress" value={stats.inProgressTickets} icon={Clock} tone="amber" />
          <StatCard label="Resolved Tickets" value={stats.resolvedTickets} icon={CheckCircle2} tone="emerald" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Tickets */}
        <div className={`${recentActivities.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden`}>
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Tickets</h2>
            <Link
              to="/tickets"
              className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {recentTickets.length === 0 ? (
            <div className="p-10 text-center">
              <Ticket className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700">No tickets found yet</p>
              <p className="text-xs text-slate-500 mt-1">
                {user?.role === 'user'
                  ? 'Submit your first support ticket or ask the AI assistant for help.'
                  : 'Tickets assigned or created will appear here.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTickets.map((ticket) => (
                <Link
                  key={ticket._id}
                  to={`/tickets/${ticket._id}`}
                  className="block px-6 py-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-semibold text-blue-600">
                          {ticket.ticketNumber}
                        </span>
                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs text-slate-500">{ticket.category}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                        {ticket.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <PriorityBadge value={ticket.priority} />
                      <StatusBadge value={ticket.status} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activities (Staff & Admin) */}
        {recentActivities.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
            </div>
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {recentActivities.map((act) => (
                <div key={act._id} className="px-5 py-3.5 text-sm">
                  <p className="font-medium text-slate-900">
                    {act.performedBy?.name || 'System'}{' '}
                    <span className="font-normal text-slate-600">{act.comment}</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {act.ticketId?.ticketNumber} • {formatDate(act.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
