import { STATUS_LABELS } from '../utils/constants.js';

const CLASS = {
  submitted: 'badge-reported',
  reported: 'badge-reported',
  under_review: 'badge-review',
  in_progress: 'badge-progress',
  resolved: 'badge-resolved',
  rejected: 'badge-rejected',
};

export default function StatusBadge({ status }) {
  const key = status || 'submitted';
  return <span className={`badge ${CLASS[key] || 'badge-reported'}`}>{STATUS_LABELS[key] || 'Reported'}</span>;
}
