import { useEffect, useState } from 'react';
import { adminListReports, adminUpdateStatus, getAnalytics } from '../api/api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { STATUSES, STATUS_LABELS, formatDate } from '../utils/constants.js';

function Bars({ title, data }) {
  const entries = Object.entries(data || {});
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <div className="panel">
      <h3 className="panel-title">{title}</h3>
      {entries.length === 0 ? <p className="muted small">No data yet.</p> : entries.map(([k, v]) => (
        <div className="bar-row" key={k}>
          <span className="bar-label">{STATUS_LABELS[k] || k}</span>
          <span className="bar-track"><span className="bar-fill" style={{ width: `${(v / max) * 100}%` }} /></span>
          <span className="bar-num">{v}</span>
        </div>
      ))}
    </div>
  );
}

function AdminRow({ report, onUpdated }) {
  const [status, setStatus] = useState(report.status);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  async function save() {
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const data = await adminUpdateStatus(report.id, status, note.trim());
      onUpdated({ ...report, ...data.report });
      setNote('');
      setMsg({ type: 'ok', text: 'Status updated. The reporter was notified.' });
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="report-card admin-card">
      <div className="report-body">
        <div className="report-top">
          <h3>{report.title}</h3>
          <StatusBadge status={report.status} />
        </div>
        <p className="muted small">{report.category}{report.location_name ? ` · 📍 ${report.location_name}` : ''} · {formatDate(report.created_at)}</p>
        <p className="report-desc">{report.description}</p>
        <div className="chips">
          <span className={`sev sev-${report.severity}`}>{report.severity}</span>
          <span className="chip">Priority {report.priority?.score ?? report.priority_score} ({report.priority?.level})</span>
          {report.ai_safety_concern && <span className="badge badge-rejected">⚠ Safety concern</span>}
        </div>
        {report.ai_summary && <p className="small"><strong>AI:</strong> {report.ai_summary}</p>}
        <div className="admin-controls">
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="New status">
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" aria-label="Admin note" />
          <button className="btn btn-primary btn-sm" onClick={save} disabled={busy || status === report.status}>
            {busy ? 'Saving…' : 'Update status'}
          </button>
        </div>
        {msg.text && <div className={msg.type === 'ok' ? 'ok-text' : 'error-text'}>{msg.text}</div>}
      </div>
    </article>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('reports');
  const [reports, setReports] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    Promise.all([adminListReports(), getAnalytics()])
      .then(([r, a]) => { if (alive) { setReports(r.reports); setAnalytics(a); } })
      .catch((err) => alive && setError(err.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  const replace = (updated) => setReports((list) => list.map((r) => (r.id === updated.id ? updated : r)));
  const o = analytics?.overview;

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <div>
            <h1>Admin dashboard</h1>
            <p>Reports are sorted by calculated priority.</p>
          </div>
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'reports'} className={tab === 'reports' ? 'tab on' : 'tab'} onClick={() => setTab('reports')}>Reports</button>
            <button role="tab" aria-selected={tab === 'analytics'} className={tab === 'analytics' ? 'tab on' : 'tab'} onClick={() => setTab('analytics')}>Analytics</button>
          </div>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {loading ? <p className="muted">Loading…</p> : tab === 'reports' ? (
          reports.length === 0 ? <div className="empty"><div className="icon">📭</div><p>No reports yet.</p></div> : (
            <div className="report-list">
              {reports.map((r) => <AdminRow key={r.id} report={r} onUpdated={replace} />)}
            </div>
          )
        ) : analytics && (
          <>
            <div className="stat-cards">
              <div className="panel"><div className="stat-num">{o.totalReports}</div><div className="muted">Total reports</div></div>
              <div className="panel"><div className="stat-num">{o.openReports}</div><div className="muted">Open</div></div>
              <div className="panel"><div className="stat-num">{o.resolvedReports}</div><div className="muted">Resolved</div></div>
              <div className="panel"><div className="stat-num">{o.registeredUsers}</div><div className="muted">Users</div></div>
            </div>
            <div className="grid-3">
              <Bars title="By category" data={analytics.byCategory} />
              <Bars title="By status" data={analytics.byStatus} />
              <Bars title="By severity" data={analytics.bySeverity} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
