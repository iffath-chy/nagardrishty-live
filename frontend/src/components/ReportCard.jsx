import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge.jsx';
import { formatDate } from '../utils/constants.js';

// `footer` is optional extra content (e.g. verify buttons).
export default function ReportCard({ report, linkToDetail = true, footer }) {
  const title = linkToDetail ? <Link to={`/reports/${report.id}`}>{report.title}</Link> : report.title;
  return (
    <article className="report-card">
      {report.image_url && <img className="report-thumb" src={report.image_url} alt="" loading="lazy" />}
      <div className="report-body">
        <div className="report-top">
          <h3>{title}</h3>
          <StatusBadge status={report.status} />
        </div>
        <p className="muted small">
          {report.category}
          {report.location_name ? ` · 📍 ${report.location_name}` : ''} · {formatDate(report.created_at)}
        </p>
        <p className="report-desc">{report.description}</p>
        <div className="chips">
          <span className={`sev sev-${report.severity}`}>{report.severity}</span>
          {report.priority && <span className="chip">Priority {report.priority.score} ({report.priority.level})</span>}
          {report.verification && (
            <span className="chip">👍 {report.verification.confirmed} · 👎 {report.verification.disputed}</span>
          )}
        </div>
        {footer}
      </div>
    </article>
  );
}
