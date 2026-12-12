import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listReports } from '../api/api.js';
import IssueMap from '../components/IssueMap.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { findHotspots } from '../utils/hotspots.js';

const OPEN_STATUSES = new Set(['submitted', 'under_review', 'in_progress']);


export default function MapPage() {
  const { user, loading: authLoading } = useAuth();
  const [reports, setReports] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return undefined;
    let alive = true;
    listReports({ limit: 100 })
      .then((data) => alive && setReports(data.reports || []))
      .catch((err) => alive && setError(err.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [user]);

  const hotspots = useMemo(() => findHotspots(reports), [reports]);
  const withCoords = reports.filter((report) => report.latitude != null && report.longitude != null).length;
  const openCount = reports.filter((report) => OPEN_STATUSES.has(report.status)).length;

  if (authLoading) return <div className="page"><div className="container"><p className="muted">Loading…</p></div></div>;

  if (!user) {
    return (
      <div className="page"><div className="container">
        <div className="empty">
          <div className="icon">🗺️</div>
          <p>Please log in to see reported issues on the map.</p>
          <Link to="/login" className="btn btn-primary">Log in</Link>
        </div>
      </div></div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <div>
            <h1>Issue map & hotspot intelligence</h1>
            <p>{withCoords} of {reports.length} reports have a map location. Hotspots group open reports within 500 metres.</p>
          </div>
          <Link to="/report/new" className="btn btn-primary">+ New report</Link>
        </div>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {loading ? <p className="muted">Loading civic intelligence…</p> : (
          <>
            <div className="stat-cards hotspot-stats">
              <div className="panel"><div className="stat-num">{reports.length}</div><div className="muted">Reports scanned</div></div>
              <div className="panel"><div className="stat-num">{openCount}</div><div className="muted">Open issues</div></div>
              <div className="panel"><div className="stat-num">{hotspots.length}</div><div className="muted">Detected hotspots</div></div>
              <div className="panel"><div className="stat-num">{hotspots.reduce((sum, item) => sum + item.criticalCount, 0)}</div><div className="muted">High / critical in hotspots</div></div>
            </div>

            <section className="panel hotspot-panel">
              <div className="timeline-heading">
                <div>
                  <h2 className="panel-title">Community pressure points</h2>
                  <p className="muted small">Areas with multiple unresolved reports close to one another.</p>
                </div>
                <span className="chip">500 m radius</span>
              </div>
              {hotspots.length === 0 ? (
                <p className="muted small">No multi-report hotspots detected in the currently loaded reports.</p>
              ) : (
                <div className="hotspot-grid">
                  {hotspots.slice(0, 6).map((hotspot, index) => (
                    <article className="hotspot-card" key={hotspot.id}>
                      <div className="hotspot-number">#{index + 1}</div>
                      <div className="hotspot-count">{hotspot.count} <span>open reports</span></div>
                      <strong>{hotspot.label}</strong>
                      <p className="muted small">{hotspot.topCategory} · {hotspot.criticalCount} high/critical</p>
                      <p className="muted tiny">{hotspot.latitude.toFixed(4)}, {hotspot.longitude.toFixed(4)}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <IssueMap reports={reports} hotspots={hotspots} />
            <div className="legend">
              <span><i style={{ background: '#16a34a' }} /> low</span>
              <span><i style={{ background: '#d97706' }} /> medium</span>
              <span><i style={{ background: '#e50914' }} /> high</span>
              <span><i style={{ background: '#7f1d1d' }} /> critical</span>
              <span><i style={{ background: '#2563eb' }} /> hotspot zone</span>
            </div>
            <p className="muted tiny hotspot-disclaimer">Hotspots are calculated from available report coordinates, not official ward boundaries or an AI risk prediction. Only the latest 100 reports are scanned.</p>
          </>
        )}
      </div>
    </div>
  );
}
