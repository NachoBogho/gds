// src/commands/sell.js
// Comando SS: vende asientos desde una línea de la disponibilidad mostrada.
// Formato: SS<asientos><clase><linea>   Ej: SS1Y1, SS2Y3
// Vende TODOS los segmentos de la opción elegida (directo o conexión).

import { GdsError, ERR } from '../engine/errors.js';
import { newWorkPnr } from '../core/session.js';
import { segmentFromAvailability, formatSegmentLine } from '../core/pnr.js';
import { hasSeats } from '../generator/availability.js';

export default {
  id: 'SS',
  names: ['SS'],
  help: 'SS<asientos><clase><linea> - Vender desde disponibilidad. Ej: SS2Y1',

  match(norm) {
    return /^SS\d/.test(norm);
  },

  parse(norm) {
    const m = /^SS(\d+)([A-Z])(\d+)$/.exec(norm.replace(/\s+/g, ''));
    if (!m) throw new GdsError(ERR.FORMAT, 'CHECK SELL ENTRY - SS<SEATS><CLASS><LINE>');
    return { seats: parseInt(m[1], 10), cls: m[2], line: parseInt(m[3], 10) };
  },

  validate(parsed, session) {
    if (!session.lastAvailability) throw new GdsError(ERR.NO_DISPLAY);
    if (parsed.seats < 1 || parsed.seats > 9) throw new GdsError(ERR.FORMAT, 'SEATS 1-9');

    const opts = session.lastAvailability.options;
    if (parsed.line < 1 || parsed.line > opts.length) throw new GdsError(ERR.INVALID_LINE);

    const option = opts[parsed.line - 1];
    // La clase debe existir y tener cupo en TODOS los segmentos de la opción.
    for (const seg of option.segments) {
      if (!seg.classes.some((c) => c.code === parsed.cls)) {
        throw new GdsError(ERR.INVALID_CLASS, `${parsed.cls} NOT OFFERED`);
      }
      if (!hasSeats(seg.classes, parsed.cls, parsed.seats)) {
        throw new GdsError(ERR.CHECK_SEATS, `CLASS ${parsed.cls}`);
      }
    }
    parsed._option = option;
  },

  execute(parsed, session) {
    if (!session.workPnr) session.workPnr = newWorkPnr();
    const added = [];
    for (const seg of parsed._option.segments) {
      const pnrSeg = segmentFromAvailability(seg, parsed.cls, parsed.seats, 'DK');
      session.workPnr.segments.push(pnrSeg);
      added.push(pnrSeg);
    }
    return { added };
  },

  format(result, parsed, session) {
    const lines = [];
    const start = session.workPnr.segments.length - result.added.length;
    result.added.forEach((seg, i) => {
      lines.push(formatSegmentLine(start + i + 1, seg));
    });
    return lines;
  },
};
