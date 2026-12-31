// Di Vercel, /api diarahkan ke service backend lewat rewrite di vercel.json.
// Saat pengembangan lokal, Vite mem-proxy /api ke http://localhost:3000 (lihat vite.config.js).
// Bisa diarahkan ke origin lain lewat VITE_API_BASE_URL bila backend di-host terpisah.
const rawBase = import.meta.env.VITE_API_BASE_URL?.trim() || "/api";

export const API_BASE = rawBase.replace(/\/+$/, "");
