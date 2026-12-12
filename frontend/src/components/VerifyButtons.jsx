import { useState } from 'react';
import { verifyReport } from '../api/api.js';
import { useAuth } from '../context/AuthContext.jsx';

// Community verification. Users cannot verify their own report (backend also blocks it).
export default function VerifyButtons({ report, onDone }) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!user || report.user_id === user.id) {
    return <p className="muted small">{report.user_id === user.id ? 'This is your report.' : ''}</p>;
  }

  async function vote(confirmation) {
    setBusy(true);
    setError('');
    try {
      await verifyReport(report.id, confirmation);
      await onDone?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const mine = report.verification?.mine;
  return (
    <div className="verify-row">
      <span className="small">Can you confirm this problem?</span>
      <button className={`btn btn-outline btn-sm ${mine === true ? 'is-active' : ''}`} disabled={busy} onClick={() => vote(true)}>
        👍 Yes, it exists
      </button>
      <button className={`btn btn-outline btn-sm ${mine === false ? 'is-active' : ''}`} disabled={busy} onClick={() => vote(false)}>
        👎 Not an issue
      </button>
      {error && <span className="error-text">{error}</span>}
    </div>
  );
}
