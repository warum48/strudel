// Shared one-line helpers for the panel modules.
export const $ = (id) => document.getElementById(id);
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const clamp01 = (n) => Math.max(0, Math.min(1, n));
export const EPS = 0.001;
