import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge.jsx';

export default function DuplicateWarning({ duplicates }) {
  if (!duplicates?.length) return null;
  return (
    <div className="alert alert-warn" role="status">
      <strong>Possible duplicate reports found</strong>
      <p className="small">
        Similar open reports already exist. You can{' '}
        <Link to="/reports">verify an existing report</Link> instead of creating a new one.
      </p>
      <ul className="dup-list">
        {duplicates.map((d) => (
          <li key={d.id}>
            <span>
              {d.title}
              {d.location_name ? ` · ${d.location_name}` : ''}
              {d.distanceKm != null ? ` · ${d.distanceKm} km away` : ''}
            </span>
            <span><StatusBadge status={d.status} /> <em>{d.similarityScore}% similar</em></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
