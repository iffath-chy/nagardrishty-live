// Shows an AI analysis. `analysis` uses the backend /ai response shape:
// { category, severity, summary, recommendedAction, safetyConcern, confidence, reasoning, model }
export default function AiResult({ analysis, title = 'AI analysis' }) {
  if (!analysis) return null;
  const confidence = analysis.confidence == null ? null : Math.round(analysis.confidence * 100);
  return (
    <div className="ai-box">
      <div className="ai-head">
        <strong>🤖 {title}</strong>
        {analysis.safetyConcern && <span className="badge badge-rejected">⚠ Safety concern</span>}
      </div>
      <dl className="ai-grid">
        <div><dt>Category</dt><dd>{analysis.category}</dd></div>
        <div><dt>Severity</dt><dd><span className={`sev sev-${analysis.severity}`}>{analysis.severity}</span></dd></div>
        {confidence !== null && <div><dt>Confidence</dt><dd>{confidence}%</dd></div>}
      </dl>
      {analysis.summary && <p><strong>Summary:</strong> {analysis.summary}</p>}
      {analysis.recommendedAction && <p><strong>Recommended action:</strong> {analysis.recommendedAction}</p>}
      {analysis.reasoning && <p className="muted small">{analysis.reasoning}</p>}
      <p className="muted small">AI output is a suggestion and should be reviewed by a person.</p>
    </div>
  );
}
