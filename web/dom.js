// Shared one-line helpers for the panel modules.
export { clamp, clamp01 } from './pure.js';
export const $ = (id) => document.getElementById(id);
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const EPS = 0.001;
