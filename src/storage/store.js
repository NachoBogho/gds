// src/storage/store.js
// Capa de persistencia sobre localStorage con respaldo en memoria (para que
// el núcleo siga funcionando en Node/tests donde no existe localStorage).
// Centraliza claves y (de)serialización; el resto del código no toca
// localStorage directamente.

const PREFIX = 'gdsedu:';
const MEM = new Map();

function backend() {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch (_e) {
    /* acceso bloqueado (modo privado) -> usamos memoria */
  }
  return null;
}

function readRaw(key) {
  const be = backend();
  if (be) return be.getItem(PREFIX + key);
  return MEM.has(PREFIX + key) ? MEM.get(PREFIX + key) : null;
}

function writeRaw(key, value) {
  const be = backend();
  if (be) be.setItem(PREFIX + key, value);
  else MEM.set(PREFIX + key, value);
}

export function getJSON(key, fallback) {
  const raw = readRaw(key);
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw);
  } catch (_e) {
    return fallback;
  }
}

export function setJSON(key, value) {
  writeRaw(key, JSON.stringify(value));
}

// --- PNR: requiere revivir las fechas (Date) tras deserializar ----------------

export function loadPnrDb() {
  const arr = getJSON('pnrs', []);
  const map = new Map();
  for (const pnr of arr) {
    pnr.segments = pnr.segments.map((s) => ({ ...s, date: new Date(s.date) }));
    map.set(pnr.locator, pnr);
  }
  return map;
}

export function savePnrDb(map) {
  const arr = [...map.values()].map((pnr) => ({
    ...pnr,
    segments: pnr.segments.map((s) => ({
      ...s,
      date: s.date instanceof Date ? s.date.toISOString() : s.date,
    })),
  }));
  setJSON('pnrs', arr);
}

// --- Config / Historial -------------------------------------------------------

export function loadConfig() {
  return getJSON('config', { delay: true, theme: 'green', sound: false });
}
export function saveConfig(cfg) {
  setJSON('config', cfg);
}

export function loadHistory() {
  return getJSON('history', []);
}
export function saveHistory(arr) {
  // Limitamos el historial persistido a las últimas 200 entradas.
  setJSON('history', arr.slice(-200));
}

/** Borra TODOS los datos del simulador (usado por /configuracion). */
export function clearAll() {
  const keys = ['pnrs', 'config', 'history', 'stats', 'exams'];
  const be = backend();
  for (const k of keys) {
    if (be) be.removeItem(PREFIX + k);
    else MEM.delete(PREFIX + k);
  }
}
