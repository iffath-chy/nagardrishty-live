import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listReports } from '../api/api.js';
import ReportCard from '../components/ReportCard.jsx';
import VerifyButtons from '../components/VerifyButtons.jsx';
import { CATEGORIES, STATUSES, STATUS_LABELS } from '../utils/constants.js';
import { useAuth } from '../context/AuthContext.jsx';

// Community feed: every report, with verification buttons.
export default function Reports() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ category: '', status: '' });
  const [reports, setReports] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await listReports({ ...filters, limit: 100 });
      setReports(data.reports);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const onFilter = (e) => { setLoading(true); setFilters({ ...filters, [e.target.name]: e.target.value }); };

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <div>
            <h1>Community reports</h1>
            <p>Help your neighbours: confirm problems you can see too.</p>
          </div>
          <Link to="/report/new" className="btn btn-primary">+ New report</Link>
        </div>

        <div className="filters">
          <select name="category" value={filters.category} onChange={onFilter} aria-label="Filter by category">
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select name="status" value={filters.status} onChange={onFilter} aria-label="Filter by status">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {loading ? <p className="muted">Loading…</p> : reports.length === 0 ? (
          <div className="empty"><div className="icon">🔎</div><p>No reports match these filters.</p></div>
        ) : (
          <div className="report-list">
            {reports.map((r) => (
              <ReportCard
                key={r.id}
                report={r}
                linkToDetail={r.user_id === user.id || user.role === 'admin'}
                footer={<VerifyButtons report={r} onDone={load} />}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
