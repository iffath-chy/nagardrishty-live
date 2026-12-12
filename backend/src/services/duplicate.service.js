import { supabaseAdmin } from "../config/supabase.js";

function distanceKm(a, b) {
  if (a.latitude == null || a.longitude == null || b.latitude == null || b.longitude == null) return Infinity;
  const rad = (value) => value * Math.PI / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const x = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function tokenSimilarity(a = "", b = "") {
  const words = (value) => new Set(value.toLowerCase().match(/[a-z0-9]+/g) || []);
  const aa = words(a), bb = words(b);
  if (!aa.size || !bb.size) return 0;
  const intersection = [...aa].filter((word) => bb.has(word)).length;
  return intersection / new Set([...aa, ...bb]).size;
}

export async function findPotentialDuplicates(report) {
  const { data, error } = await supabaseAdmin.from("reports")
    .select("id,title,description,category,location_name,latitude,longitude,status,created_at")
    .eq("category", report.category).neq("id", report.id)
    .not("status", "in", '("resolved","rejected")')
    .order("created_at", { ascending: false }).limit(100);
  if (error) throw error;

  return (data || []).map((candidate) => {
    const km = distanceKm(report, candidate);
    const textScore = tokenSimilarity(`${report.title} ${report.description}`, `${candidate.title} ${candidate.description}`);
    const near = km <= 1.5;
    const score = Math.round((textScore * 0.65 + (near ? (1 - km / 1.5) * 0.35 : 0)) * 100);
    return { ...candidate, distanceKm: Number.isFinite(km) ? Number(km.toFixed(2)) : null, similarityScore: score };
  }).filter((item) => item.similarityScore >= 35)
    .sort((a, b) => b.similarityScore - a.similarityScore).slice(0, 5);
}
