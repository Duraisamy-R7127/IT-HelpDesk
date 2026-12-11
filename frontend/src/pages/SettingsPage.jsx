import { useEffect, useState } from 'react';
import { Settings, Server, Database, Cpu, Save, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { systemService } from '../services/helpdeskService';

function StatusRow({ label, ok, detail }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0 text-sm">
      <span className="text-slate-600">{label}</span>
      <span
        className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
          ok
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : 'bg-amber-50 text-amber-700 border-amber-200'
        }`}
      >
        {detail}
      </span>
    </div>
  );
}

export default function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [department, setDepartment] = useState(user?.department || 'IT Administration');
  const [saving, setSaving] = useState(false);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    systemService
      .getHealth()
      .then((res) => setHealth(res.data))
      .catch(() => setHealth(null));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name, department });
      toast.success('Administrator settings saved.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-blue-600" />
          System &amp; Admin Settings
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Monitor connected infrastructure services and manage administrator profile
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Server className="w-4 h-4 text-blue-600" />
            Service Health Status
          </h2>
          {health ? (
            <div>
              <StatusRow
                label="MongoDB Database"
                ok={health.database === 'connected'}
                detail={health.database}
              />
              <StatusRow
                label="Redis Cache"
                ok={health.redis?.connected}
                detail={health.redis?.connected ? 'Connected' : 'Fallback Mode'}
              />
              <StatusRow
                label="Google Gemini AI"
                ok={health.ai?.geminiConfigured}
                detail={health.ai?.geminiConfigured ? 'Configured' : 'Missing Key'}
              />
              <StatusRow
                label="Pinecone Vector DB"
                ok={health.ai?.pineconeConfigured}
                detail={health.ai?.pineconeConfigured ? 'Configured' : 'Missing Key'}
              />
            </div>
          ) : (
            <p className="text-sm text-slate-500">Checking system status...</p>
          )}
        </div>

        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-blue-600" />
            Administrator Account
          </h2>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Display Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Department</label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50 text-slate-500"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Settings
          </button>
        </form>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-start gap-3 text-sm text-slate-600">
        <Database className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <p>
          API keys and database URIs are managed securely through server environment variables (
          <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">backend/.env</code>
          ) and are never exposed to the browser.
        </p>
      </div>
    </div>
  );
}
