import { useEffect, useState, useCallback } from 'react';
import { BarChart3, Ticket, CheckCircle2, Clock, Timer } from 'lucide-react';
import { dashboardService } from '../services/helpdeskService';

function BarBreakdown({ title, items, colorClass = 'bg-blue-600' }) {
  const max = Math.max(...items.map((i) => i.count), 1);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No data available for selected range.</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item._id || 'Unknown'} className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>{item._id || 'Unspecified'}</span>
                <span>{item.count}</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${colorClass}`}
                  style={{ width: `${Math.round((item.count / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ReportsPage() {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dateFilter, setDateFilter] = useState({ startDate: '', endDate: '' });

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (dateFilter.startDate) params.startDate = dateFilter.startDate;
      if (dateFilter.endDate) params.endDate = dateFilter.endDate;
      const res = await dashboardService.getReports(params);
      setReports(res.data.reports);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reports.');
    } finally {
      setLoading(false);
    }
  }, [dateFilter]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const summary = reports?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-blue-600" />
            Analytics &amp; Reports
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ticket volume, resolution time, category distribution, and staff performance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-2 shadow-sm">
          <input
            type="date"
            value={dateFilter.startDate}
            onChange={(e) => setDateFilter({ ...dateFilter, startDate: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={dateFilter.endDate}
            onChange={(e) => setDateFilter({ ...dateFilter, endDate: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
          />
          {(dateFilter.startDate || dateFilter.endDate) && (
            <button
              type="button"
              onClick={() => setDateFilter({ startDate: '', endDate: '' })}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700">{error}</div>
      ) : (
        <>
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">Total Tickets</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{summary.totalTickets ?? 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
                <Ticket className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">Resolved / Closed</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {summary.resolvedTickets ?? 0}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">Pending Tickets</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {summary.pendingTickets ?? 0}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
                <Clock className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">Avg Resolution Time</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {summary.avgResolutionHours ?? 0} hrs
                </p>
              </div>
              <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
                <Timer className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <BarBreakdown
              title="Monthly Ticket Volume"
              items={reports?.monthlyStats || []}
              colorClass="bg-indigo-600"
            />
            <BarBreakdown
              title="Tickets by Category"
              items={reports?.byCategory || []}
              colorClass="bg-blue-600"
            />
            <BarBreakdown
              title="Tickets by Status"
              items={reports?.byStatus || []}
              colorClass="bg-emerald-600"
            />
            <BarBreakdown
              title="Tickets by Priority"
              items={reports?.byPriority || []}
              colorClass="bg-amber-500"
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">IT Staff Performance</h2>
            </div>
            {!reports?.technicianPerformance?.length ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No technician assignment metrics recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                      <th className="px-6 py-3.5">Technician</th>
                      <th className="px-6 py-3.5">Total Assigned</th>
                      <th className="px-6 py-3.5">In Progress</th>
                      <th className="px-6 py-3.5">Resolved / Closed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reports.technicianPerformance.map((tech) => (
                      <tr key={tech._id}>
                        <td className="px-6 py-4">
                          <p className="font-semibold text-slate-900">{tech.name}</p>
                          <p className="text-xs text-slate-500">{tech.email}</p>
                        </td>
                        <td className="px-6 py-4 font-medium">{tech.totalAssigned}</td>
                        <td className="px-6 py-4 text-amber-700 font-medium">
                          {tech.inProgressCount}
                        </td>
                        <td className="px-6 py-4 text-emerald-700 font-medium">
                          {tech.resolvedCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
