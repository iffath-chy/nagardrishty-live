import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { analyzeSavedReport, getReport } from '../api/api.js';
import AiResult from '../components/AiResult.jsx';
import { analysisFromReport } from '../utils/ai.js';
import DuplicateWarning from '../components/DuplicateWarning.jsx';
import IssueMap from '../components/IssueMap.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import VerifyButtons from '../components/VerifyButtons.jsx';
import ReportTimeline from '../components/ReportTimeline.jsx';
import { formatDate } from '../utils/constants.js';

export default function ReportDetail() {
  const { id } = useParams();
  const location = useLocation();
  const [report, setReport] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [duplicates, setDuplicates] = useState(location.state?.duplicates || []);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState(location.state?.aiFailed ? 'AI analysis could not run. You can try again below.' : '');

  const load = useCallback(async () => {
    try {
      const data = await getReport(id);
      setReport(data.report);
      setUpdates(data.updates || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function runAi() {
    setAiBusy(true);
    setAiError('');
    try {
      const data = await analyzeSavedReport(id);
      setDuplicates(data.potentialDuplicates || []);
      await load();
    } catch (err) {
      setAiError(err.message);
    } finally {
      setAiBusy(false);
    }
  }

  if (loading) return <div className="page"><div className="container"><p className="muted">Loading…</p></div></div>;
  if (error || !report) {
    return (
      <div className="page"><div className="container narrow">
        <div className="alert alert-error" role="alert">{error || 'Report not found.'}</div>
        <Link to="/dashboard" className="btn btn-outline">Back to dashboard</Link>
      </div></div>
    );
  }

  const analysis = analysisFromReport(report);
  const hasCoords = report.latitude != null && report.longitude != null;

  return (
    <div className="page">
      <div className="container narrow">
        {location.state?.justCreated && <div className="alert alert-ok" role="status">Your report was submitted. Thank you!</div>}
        <div className="page-head">
          <div>
            <h1>{report.title}</h1>
            <p>{report.category}{report.location_name ? ` · 📍 ${report.location_name}` : ''} · {formatDate(report.created_at)}</p>
          </div>
          <StatusBadge status={report.status} />
        </div>

        <DuplicateWarning duplicates={duplicates} />

        <div className="panel">
          {report.image_url && <img className="detail-img" src={report.image_url} alt="Reported issue" />}
          <p>{report.description}</p>

          <div className="chips">
            <span className={`sev sev-${report.severity}`}>Severity: {report.severity}</span>
            {report.priority && <span className="chip">Priority {report.priority.score}/100 ({report.priority.level})</span>}
            {report.verification && <span className="chip">👍 {report.verification.confirmed} confirmed · 👎 {report.verification.disputed} disputed</span>}
          </div>
          {report.priority?.factors && (
            <p className="muted small">
              Priority = severity {report.priority.factors.severityScore} + age {report.priority.factors.ageScore} + community {report.priority.factors.communityScore}
            </p>
          )}
          <VerifyButtons report={report} onDone={load} />
        </div>

        <ReportTimeline report={report} updates={updates} />

        {analysis ? <AiResult analysis={analysis} /> : <p className="muted">This report has not been analyzed by AI yet.</p>}
        <div className="ai-actions">
          <button className="btn btn-outline" onClick={runAi} disabled={aiBusy}>
            {aiBusy ? 'Analyzing…' : analysis ? '🔄 Re-run AI analysis' : '🤖 Run AI analysis'}
          </button>
          {aiError && <span className="error-text">{aiError}</span>}
        </div>

        {hasCoords && <IssueMap reports={[report]} height={280} zoom={15} />}
        <p><Link to="/dashboard">← Back to dashboard</Link></p>
      </div>
    </div>
  );
}
