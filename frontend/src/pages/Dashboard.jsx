import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyReports, getNotifications, markNotificationRead } from '../api/api.js';
import ReportCard from '../components/ReportCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate } from '../utils/constants.js';

export default function Dashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [mine, notes] = await Promise.all([getMyReports(), getNotifications()]);
      setReports(mine.reports);
      setNotifications(notes.notifications);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function markRead(n) {
    if (n.is_read) return;
    try {
      await markNotificationRead(n.id);
      setNotifications((list) => list.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
    } catch (err) {
      setError(err.message);
    }
  }

  const unread = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <div>
            <h1>Hello, {user.name.split(' ')[0]} 👋</h1>
            <p>Here are the problems you've reported.</p>
          </div>
          <Link to="/report/new" className="btn btn-primary">+ New report</Link>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        {notifications.length > 0 && (
          <section className="panel" aria-label="Notifications">
            <h2 className="panel-title">Notifications {unread > 0 && <span className="badge badge-reported">{unread} new</span>}</h2>
            <ul className="notes">
              {notifications.slice(0, 8).map((n) => (
                <li key={n.id} className={n.is_read ? '' : 'unread'}>
                  <div>
                    <div>{n.message}</div>
                    <span className="muted small">{formatDate(n.created_at)}</span>
                  </div>
                  {!n.is_read && <button className="btn btn-outline btn-sm" onClick={() => markRead(n)}>Mark read</button>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {loading ? <p className="muted">Loading…</p> : reports.length === 0 ? (
          <div className="empty">
            <div className="icon">📭</div>
            <p>You haven't reported anything yet.</p>
            <Link to="/report/new" className="btn btn-primary">Report your first problem</Link>
          </div>
        ) : (
          <div className="report-list">
            {reports.map((r) => <ReportCard key={r.id} report={r} />)}
          </div>
        )}
      </div>
    </div>
  );
}
