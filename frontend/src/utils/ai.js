// Convert the AI columns of a saved report into the same shape the /ai endpoints return.
export function analysisFromReport(report) {
  if (!report?.ai_analyzed_at) return null;
  return {
    category: report.category,
    severity: report.severity,
    summary: report.ai_summary,
    recommendedAction: report.ai_recommended_action,
    safetyConcern: report.ai_safety_concern,
    confidence: report.ai_confidence == null ? null : Number(report.ai_confidence),
    reasoning: report.ai_reasoning,
    model: report.ai_model,
  };
}
