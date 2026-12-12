import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { DEFAULT_CENTER } from '../utils/constants.js';

const COLORS = { critical: '#7f1d1d', high: '#e50914', medium: '#d97706', low: '#16a34a' };

function popupNode(report) {
  // Built with textContent so user-written titles can never inject HTML.
  const box = document.createElement('div');
  const strong = document.createElement('strong');
  strong.textContent = report.title;
  const meta = document.createElement('div');
  meta.textContent = `${report.category} · ${report.status.replaceAll('_', ' ')}`;
  box.append(strong, meta);
  return box;
}

// Displays reports as markers. Reports without coordinates are skipped safely.
export default function IssueMap({ reports, hotspots = [], height = 480, zoom = 12 }) {
  const el = useRef(null);

  useEffect(() => {
    const map = L.map(el.current).setView(DEFAULT_CENTER, zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const points = [];
    (reports || []).forEach((r) => {
      const lat = Number(r.latitude);
      const lng = Number(r.longitude);
      if (r.latitude == null || r.longitude == null || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
      points.push([lat, lng]);
      L.circleMarker([lat, lng], {
        radius: 9, color: '#fff', weight: 2, fillOpacity: 0.9, fillColor: COLORS[r.severity] || COLORS.medium,
      }).bindPopup(popupNode(r)).addTo(map);
    });
    (hotspots || []).forEach((hotspot) => {
      const radius = Math.min(260, 90 + hotspot.count * 18);
      L.circle([hotspot.latitude, hotspot.longitude], {
        radius, color: '#2563eb', weight: 2, fillColor: '#3b82f6', fillOpacity: 0.12,
      }).bindPopup(`${hotspot.count} open reports within a 500 m cluster`).addTo(map);
    });
    if (points.length) map.fitBounds(points, { padding: [40, 40], maxZoom: 15 });

    return () => map.remove();
  }, [reports, hotspots, zoom]);

  return <div ref={el} className="map-box" style={{ height }} role="region" aria-label="Issue map" />;
}
