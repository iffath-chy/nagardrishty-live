import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { DEFAULT_CENTER } from '../utils/constants.js';

// Click the map to choose a location. `value` is { lat, lng } or null.
export default function LocationPicker({ value, onChange }) {
  const el = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  useEffect(() => {
    const map = L.map(el.current).setView(DEFAULT_CENTER, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    map.on('click', (e) => onChangeRef.current({ lat: e.latlng.lat, lng: e.latlng.lng }));
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; markerRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!value) {
      if (markerRef.current) { markerRef.current.remove(); markerRef.current = null; }
      return;
    }
    if (markerRef.current) markerRef.current.setLatLng([value.lat, value.lng]);
    else markerRef.current = L.circleMarker([value.lat, value.lng], {
      radius: 10, color: '#fff', weight: 2, fillColor: '#e50914', fillOpacity: 0.95,
    }).addTo(map);
    map.setView([value.lat, value.lng], Math.max(map.getZoom(), 15));
  }, [value]);

  return <div ref={el} className="map-box" style={{ height: 260 }} role="region" aria-label="Choose location on map" />;
}
