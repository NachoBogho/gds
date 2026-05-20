// src/utils/format.js
// Helpers de formato de texto para alinear columnas como una terminal real.

export function padRight(s, n) {
  s = String(s);
  return s.length >= n ? s.slice(0, n) : s + ' '.repeat(n - s.length);
}

export function padLeft(s, n) {
  s = String(s);
  return s.length >= n ? s.slice(0, n) : ' '.repeat(n - s.length) + s;
}

export function repeat(ch, n) {
  return ch.repeat(Math.max(0, n));
}

/** Normaliza una entrada de comando: mayúsculas y espacios colapsados. */
export function normalizeEntry(raw) {
  return String(raw).trim().toUpperCase().replace(/\s+/g, ' ');
}
