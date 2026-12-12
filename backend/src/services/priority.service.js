export function calculatePriority(report, confirmations = 0) {
  const severityPoints = { critical: 50, high: 35, medium: 20, low: 10 };
  const severity = String(report.severity || "medium").toLowerCase();
  const severityScore = severityPoints[severity] || 20;
  const ageHours = Math.max(0, (Date.now() - new Date(report.created_at).getTime()) / 36e5);
  const ageScore = Math.min(20, Math.floor(ageHours / 6));
  const communityScore = Math.min(20, Math.max(0, confirmations) * 2);
  const score = Math.min(100, severityScore + ageScore + communityScore);
  return {
    score,
    level: score >= 75 ? "critical" : score >= 55 ? "high" : score >= 30 ? "medium" : "low",
    factors: { severityScore, ageScore, communityScore }
  };
}
