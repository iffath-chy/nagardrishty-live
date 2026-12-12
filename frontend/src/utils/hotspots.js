// Lightweight, deterministic proximity clustering for geolocated open civic reports.
const OPEN_STATUSES = new Set(['submitted', 'under_review', 'in_progress']);
const HOTSPOT_RADIUS_KM = 0.5;

function distanceKm(a, b) {
  const rad = (value) => value * Math.PI / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const x = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

// Greedy proximity clustering: each geolocated open report is assigned once.
export function findHotspots(reports) {
  const remaining = reports
    .filter((report) => OPEN_STATUSES.has(report.status)
      && report.latitude != null && report.longitude != null
      && Number.isFinite(Number(report.latitude)) && Number.isFinite(Number(report.longitude)))
    .map((report) => ({ ...report, latitude: Number(report.latitude), longitude: Number(report.longitude) }));

  const clusters = [];
  while (remaining.length) {
    const anchor = remaining.shift();
    const members = [anchor];
    for (let index = remaining.length - 1; index >= 0; index -= 1) {
      if (distanceKm(anchor, remaining[index]) <= HOTSPOT_RADIUS_KM) {
        members.push(remaining.splice(index, 1)[0]);
      }
    }
    if (members.length < 2) continue;
    const latitude = members.reduce((sum, item) => sum + item.latitude, 0) / members.length;
    const longitude = members.reduce((sum, item) => sum + item.longitude, 0) / members.length;
    const categories = members.reduce((counts, item) => {
      counts[item.category] = (counts[item.category] || 0) + 1;
      return counts;
    }, {});
    const topCategory = Object.entries(categories).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Mixed issues';
    const criticalCount = members.filter((item) => ['critical', 'high'].includes(item.severity)).length;
    clusters.push({
      id: `${latitude.toFixed(4)}-${longitude.toFixed(4)}`,
      latitude, longitude, count: members.length, topCategory, criticalCount,
      label: members.find((item) => item.location_name)?.location_name || 'Nearby reported area',
      reports: members,
    });
  }
  return clusters.sort((a, b) => b.count - a.count);
}

