// src/commands/sell-direct.js
// Venta directa de un segmento por número de vuelo, sin pasar por la
// disponibilidad (long sell). Útil cuando ya se conoce el vuelo.
// Formato: SS<AL><nro><clase><fecha><origen><destino>[asientos]
//   Ej: SSAR1234Y20JUNEZEMAD   ó   SSAR1234Y20JUNEZEMAD2

import { GdsError, ERR } from '../engine/errors.js';
import { newWorkPnr } from '../core/session.js';
import { segmentFromAvailability, formatSegmentLine } from '../core/pnr.js';
import { synthFlight } from '../generator/flights.js';
import { isAirline } from '../data/airlines.js';
import { validateDate, validateClass, validatePoint } from '../engine/validators.js';

export default {
  id: 'SSV',
  names: ['SS'],
  help: 'SS<AL><nro><clase><fecha><orig><dest>[asientos] - Venta directa por vuelo. Ej: SSAR1234Y20JUNEZEMAD',

  // Sólo cuando tras SS viene una letra (código de aerolínea); la venta desde
  // disponibilidad (SS<digito>...) la maneja el comando SS estándar.
  match(norm) {
    return /^SS[A-Z]/.test(norm.replace(/\s+/g, ''));
  },

  parse(norm) {
    const s = norm.replace(/\s+/g, '');
    const m = /^SS([A-Z]{2})(\d{1,4})([A-Z])(\d{1,2}[A-Z]{3}\d{0,2})([A-Z]{3})([A-Z]{3})(?:NN)?(\d)?$/.exec(s);
    if (!m) throw new GdsError(ERR.FORMAT, 'CHECK DIRECT SELL - SS<AL><NRO><CLASE><FECHA><ORIG><DEST>');
    return {
      airline: m[1],
      flightNo: parseInt(m[2], 10),
      cls: m[3],
      dateTok: m[4],
      origin: m[5],
      dest: m[6],
      seats: m[7] ? parseInt(m[7], 10) : 1,
    };
  },

  validate(parsed, session) {
    if (!isAirline(parsed.airline)) throw new GdsError(ERR.FORMAT, `UNKNOWN AIRLINE ${parsed.airline}`);
    parsed.cls = validateClass(parsed.cls);
    parsed._date = validateDate(parsed.dateTok, session.contextDate).date;
    parsed.origin = validatePoint(parsed.origin);
    parsed.dest = validatePoint(parsed.dest);
    if (parsed.origin === parsed.dest) throw new GdsError(ERR.INVALID_CITY_PAIR);
    if (parsed.seats < 1 || parsed.seats > 9) throw new GdsError(ERR.FORMAT, 'SEATS 1-9');
  },

  execute(parsed, session) {
    const genSeg = synthFlight(parsed.airline, parsed.flightNo, parsed._date, parsed.origin, parsed.dest);
    if (!genSeg) throw new GdsError(ERR.INVALID_CITY);
    if (!session.workPnr) session.workPnr = newWorkPnr();
    const seg = segmentFromAvailability(genSeg, parsed.cls, parsed.seats, 'DK');
    session.workPnr.segments.push(seg);
    return { seg };
  },

  format(result, _p, session) {
    return [formatSegmentLine(session.workPnr.segments.length, result.seg)];
  },
};
