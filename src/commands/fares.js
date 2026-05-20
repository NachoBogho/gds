// src/commands/fares.js
// Comandos de tarifas (modelo educativo determinístico):
//   FQD<orig><dest>  display de tarifas por clase
//   FXP              tarifar (price) el PNR actual -> guarda un TST
//   TQT              mostrar el TST guardado

import { GdsError, ERR } from '../engine/errors.js';
import { validateCityPair } from '../engine/validators.js';
import { resolvePoint } from '../generator/flights.js';
import { fareTable, priceItinerary, CURRENCY } from '../generator/fares.js';
import { padRight, padLeft } from '../utils/format.js';

// ---------------------------------------------------------------------------
// FQD - Fare Quote Display
// ---------------------------------------------------------------------------
export const fqdCmd = {
  id: 'FQD',
  names: ['FQD'],
  help: 'FQD<orig><dest> - Mostrar tarifas por clase. Ej: FQDBUEMAD',

  match(norm) {
    return /^FQD\s*[A-Z]{3}\s*[A-Z]{3}$/.test(norm);
  },

  parse(norm) {
    const s = norm.replace(/\s+/g, '');
    return { origin: s.slice(3, 6), dest: s.slice(6, 9) };
  },

  validate(parsed) {
    const pair = validateCityPair(parsed.origin, parsed.dest);
    parsed.origin = pair.origin;
    parsed.dest = pair.dest;
  },

  execute(parsed) {
    const from = resolvePoint(parsed.origin);
    const to = resolvePoint(parsed.dest);
    return { from, to, rows: fareTable(from, to) };
  },

  format(result) {
    const lines = [`** TARIFAS ** ${result.from}-${result.to}  (${CURRENCY}, c/impuestos)`];
    for (const r of result.rows) {
      lines.push(`  ${padRight(r.cls, 3)} ${padLeft(r.fare, 8)}`);
    }
    return lines;
  },
};

// ---------------------------------------------------------------------------
// FXP - Price PNR
// ---------------------------------------------------------------------------
export const fxpCmd = {
  id: 'FXP',
  names: ['FXP'],
  help: 'FXP - Tarifar el PNR actual (genera el TST).',

  match(norm) {
    return norm === 'FXP';
  },

  parse() {
    return {};
  },

  validate(_parsed, session) {
    const pnr = session.displayedPnr || session.workPnr;
    if (!pnr) throw new GdsError(ERR.NO_PNR);
    if (!pnr.segments.length) throw new GdsError(ERR.NEED_SEGMENT);
    _parsed._pnr = pnr;
  },

  execute(parsed) {
    const price = priceItinerary(parsed._pnr);
    parsed._pnr.tst = { perPax: price.perPax, total: price.total, currency: price.currency };
    return { price };
  },

  format(result) {
    const p = result.price;
    return [
      '** TST CREADO **',
      `TARIFA POR PAX : ${p.currency} ${p.perPax}`,
      `PASAJEROS      : ${p.pax}`,
      `TOTAL          : ${p.currency} ${p.total}`,
    ];
  },
};

// ---------------------------------------------------------------------------
// TQT - Display TST
// ---------------------------------------------------------------------------
export const tqtCmd = {
  id: 'TQT',
  names: ['TQT'],
  help: 'TQT - Mostrar el TST (tarifa guardada) del PNR.',

  match(norm) {
    return norm === 'TQT';
  },

  parse() {
    return {};
  },

  validate(_parsed, session) {
    const pnr = session.displayedPnr || session.workPnr;
    if (!pnr || !pnr.tst) throw new GdsError(ERR.INVALID_ENTRY, 'NO TST');
    _parsed._tst = pnr.tst;
  },

  execute(parsed) {
    return { tst: parsed._tst };
  },

  format(result) {
    const t = result.tst;
    return ['** TST **', `TARIFA/PAX ${t.currency} ${t.perPax}`, `TOTAL ${t.currency} ${t.total}`];
  },
};

export default [fqdCmd, fxpCmd, tqtCmd];
