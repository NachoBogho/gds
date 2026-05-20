// src/utils/dates.js
// Manejo de fechas en formato GDS (DDMMM, ej: 20JUN) y de horas en minutos.
// Trabajamos siempre en UTC internamente para evitar sorpresas de zona horaria
// del navegador; la zona horaria de cada aeropuerto se aplica explícitamente.

export const MONTHS = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
];

export const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/**
 * Parsea una fecha GDS tipo "20JUN" o "20JUN26".
 * Si no se especifica el año, se asume el año de referencia (o el actual);
 * si la fecha ya pasó respecto a refDate, se asume el año siguiente.
 * @returns {{day:number, month:number, year:number, date:Date}|null}
 */
export function parseGdsDate(token, refDate = new Date()) {
  const m = /^(\d{1,2})([A-Z]{3})(\d{2})?$/.exec(String(token).toUpperCase());
  if (!m) return null;

  const day = parseInt(m[1], 10);
  const month = MONTHS.indexOf(m[2]);
  if (month < 0) return null;

  let year;
  if (m[3]) {
    year = 2000 + parseInt(m[3], 10);
  } else {
    year = refDate.getUTCFullYear();
    // Si la fecha sin año ya pasó, asumimos el próximo año (comportamiento GDS).
    const candidate = Date.UTC(year, month, day);
    const refUtc = Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth(), refDate.getUTCDate());
    if (candidate < refUtc) year += 1;
  }

  const date = new Date(Date.UTC(year, month, day));
  // Rechaza fechas imposibles (31FEB, 30FEB, etc.)
  if (date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;

  return { day, month, year, date };
}

/** Formatea un Date a "20JUN". */
export function formatGdsDate(date) {
  const d = String(date.getUTCDate()).padStart(2, '0');
  return d + MONTHS[date.getUTCMonth()];
}

/** Devuelve el código de día de semana ("MO", "TU"...). */
export function weekday(date) {
  return WEEKDAYS[date.getUTCDay()];
}

/** Minutos desde medianoche -> "HHMM" (envuelve módulo 24h). */
export function minutesToHHMM(mins) {
  const m = (((mins % 1440) + 1440) % 1440);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return String(h).padStart(2, '0') + String(mm).padStart(2, '0');
}

/** Cantidad de días que se desbordan respecto a medianoche. */
export function dayOffset(mins) {
  return Math.floor(mins / 1440);
}

/** Suma días a un Date (UTC) devolviendo uno nuevo. */
export function addDays(date, days) {
  return new Date(date.getTime() + days * 86400000);
}
