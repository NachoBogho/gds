// src/commands/availability.js
// Comandos de disponibilidad AD / AN.
// Formato soportado:
//   AD20JUNBUEMAD            (concatenado)
//   AD 20JUN BUE MAD         (con espacios)
//   AN20JUNBUEMAD/AAR        (filtro de aerolínea)
//   AD 20JUN BUE MAD /IB
//
// Sigue la separación parse -> validate -> execute -> format.

import { GdsError, ERR } from '../engine/errors.js';
import { validateDate, validateCityPair } from '../engine/validators.js';
import { generateAvailability } from '../generator/flights.js';
import { isAirline } from '../data/airlines.js';
import { minutesToHHMM, formatGdsDate, weekday } from '../utils/dates.js';
import { padRight, padLeft } from '../utils/format.js';

/** Interpreta un token de filtro tipo "AAR", "ALA", "IB", "AA". */
function parseAirlineFilter(token) {
  const t = token.toUpperCase();
  let code = null;
  if (t.length === 3 && t[0] === 'A') code = t.slice(1);
  else if (t.length === 2) code = t;
  if (!code || !isAirline(code)) throw new GdsError(ERR.FORMAT, `UNKNOWN AIRLINE ${token}`);
  return code;
}

function formatSegmentLine(num, seg, prefix) {
  const flight = padRight(seg.airline + seg.flightNumber, 7);
  const classes = seg.classes.map((c) => c.code + c.seats).join(' ');
  const route = seg.from + seg.to;
  const dep = minutesToHHMM(seg.depTimeMin);
  const arr = minutesToHHMM(seg.arrTimeMin) + (seg.arrDayOffset ? `+${seg.arrDayOffset}` : '  ');
  const numCol = num === null ? '    ' : padLeft(String(num), 2) + '  ';
  return `${numCol}${flight} ${padRight(classes, 28)} ${route} ${dep} ${arr} ${seg.aircraft}${prefix ? '  ' + prefix : ''}`;
}

export default {
  id: 'AD',
  names: ['AD', 'AN'],
  help: 'AD/AN<fecha><origen><destino>[/<aerolinea>] - Mostrar disponibilidad. Ej: AD20JUNBUEMAD/AAR',

  match(norm) {
    return /^(AD|AN)\s*\d/.test(norm);
  },

  parse(norm) {
    let rest = norm.slice(2);
    // Separa filtro de aerolínea si existe.
    let airlineToken = null;
    const slash = rest.indexOf('/');
    if (slash >= 0) {
      airlineToken = rest.slice(slash + 1).replace(/\s+/g, '');
      rest = rest.slice(0, slash);
    }
    rest = rest.replace(/\s+/g, '');

    const m = /^(\d{1,2}[A-Z]{3}\d{0,2})([A-Z]{3})([A-Z]{3})$/.exec(rest);
    if (!m) throw new GdsError(ERR.FORMAT, 'CHECK AVAILABILITY ENTRY');

    return {
      dateToken: m[1],
      origin: m[2],
      dest: m[3],
      airline: airlineToken ? parseAirlineFilter(airlineToken) : null,
    };
  },

  validate(parsed, session) {
    parsed._date = validateDate(parsed.dateToken, session.contextDate);
    const pair = validateCityPair(parsed.origin, parsed.dest);
    parsed.origin = pair.origin;
    parsed.dest = pair.dest;
  },

  execute(parsed, session) {
    const avail = generateAvailability(parsed._date.date, parsed.origin, parsed.dest, {
      airline: parsed.airline,
    });
    if (!avail.options.length) {
      throw new GdsError(ERR.NO_AVAILABILITY);
    }
    // Guardamos en la sesión para que SS pueda referenciar por número de línea.
    session.lastAvailability = avail;
    return avail;
  },

  format(avail, parsed) {
    const d = parsed._date.date;
    const header =
      `** GDS DISPONIBILIDAD ** ${avail.originCity}-${avail.destCity}  ` +
      `${weekday(d)} ${formatGdsDate(d)}`;
    const lines = [header];

    avail.options.forEach((opt, i) => {
      const num = i + 1;
      if (opt.type === 'direct') {
        lines.push(formatSegmentLine(num, opt.segments[0], null));
      } else {
        lines.push(formatSegmentLine(num, opt.segments[0], null));
        lines.push(formatSegmentLine(null, opt.segments[1], `X/${opt.hub}`));
      }
    });
    return lines;
  },
};
