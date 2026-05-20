// src/commands/timetable.js
// TN - Timetable (horarios). Muestra los vuelos del día para una ruta sin la
// matriz de clases: sólo aerolínea, vuelo, horarios y equipo.
// Formato: TN<fecha><origen><destino>   Ej: TN20JUNBUEMAD

import { GdsError, ERR } from '../engine/errors.js';
import { validateDate, validateCityPair } from '../engine/validators.js';
import { generateAvailability } from '../generator/flights.js';
import { minutesToHHMM, formatGdsDate, weekday } from '../utils/dates.js';
import { padRight, padLeft } from '../utils/format.js';

function leg(seg) {
  const arr = minutesToHHMM(seg.arrTimeMin) + (seg.arrDayOffset ? `+${seg.arrDayOffset}` : '');
  return `${padRight(seg.airline + seg.flightNumber, 7)} ${seg.from}${seg.to} ${minutesToHHMM(seg.depTimeMin)} ${arr} ${seg.aircraft}`;
}

export default {
  id: 'TN',
  names: ['TN'],
  help: 'TN<fecha><orig><dest> - Horarios de la ruta (timetable). Ej: TN20JUNBUEMAD',

  match(norm) {
    return /^TN\s*\d/.test(norm);
  },

  parse(norm) {
    const s = norm.slice(2).replace(/\s+/g, '');
    const m = /^(\d{1,2}[A-Z]{3}\d{0,2})([A-Z]{3})([A-Z]{3})$/.exec(s);
    if (!m) throw new GdsError(ERR.FORMAT, 'CHECK TIMETABLE ENTRY');
    return { dateTok: m[1], origin: m[2], dest: m[3] };
  },

  validate(parsed, session) {
    parsed._date = validateDate(parsed.dateTok, session.contextDate);
    const pair = validateCityPair(parsed.origin, parsed.dest);
    parsed.origin = pair.origin;
    parsed.dest = pair.dest;
  },

  execute(parsed) {
    const avail = generateAvailability(parsed._date.date, parsed.origin, parsed.dest);
    if (!avail.options.length) throw new GdsError(ERR.NO_AVAILABILITY);
    return avail;
  },

  format(avail, parsed) {
    const d = parsed._date.date;
    const lines = [`** HORARIOS ** ${avail.originCity}-${avail.destCity}  ${weekday(d)} ${formatGdsDate(d)}`];
    avail.options.forEach((opt, i) => {
      const num = padLeft(String(i + 1), 2);
      if (opt.type === 'direct') {
        lines.push(`${num}  ${leg(opt.segments[0])}`);
      } else {
        lines.push(`${num}  ${leg(opt.segments[0])}`);
        lines.push(`    ${leg(opt.segments[1])} X/${opt.hub}`);
      }
    });
    return lines;
  },
};
