import { STATUS_LABELS } from '../utils/constants.js';
import { formatDate } from '../utils/constants.js';

export default function ReportTimeline({ report, updates = [] }) {
  const events = [
    {
      id: 'created',
      status: 'submitted',
      note: 'Your civic issue report was received.',
      created_at: report.created_at,
      initial: true,
    },
    ...updates.map((update) => ({
      ...update,
      status: update.new_status,
      note: update.note || '',
    })),
  ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

  return (
    <section className="panel timeline-panel" aria-label="Report status timeline">
      <div className="timeline-heading">
        <div>
          <h2 className="panel-title">Resolution timeline</h2>
          <p className="muted small">A transparent history of actions taken on this report.</p>
        </div>
        <span className="chip">{events.length} {events.length === 1 ? 'event' : 'events'}</span>
      </div>
      <ol className="report-timeline">
        {events.map((event, index) => (
          <li className="timeline-event" key={event.id || `${event.created_at}-${index}`}>
            <span className={`timeline-dot ${event.status === 'resolved' ? 'is-resolved' : ''}`} />
            <div className="timeline-content">
              <div className="timeline-topline">
                <strong>{STATUS_LABELS[event.status] || event.status}</strong>
                <time className="muted small" dateTime={event.created_at}>{formatDate(event.created_at)}</time>
              </div>
              {event.note && <p className="small">{event.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
