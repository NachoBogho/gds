// src/commands/itinerary.js
// XI - Cancela el itinerario completo (todos los segmentos aéreos) del PNR
// actual, conservando pasajeros y elementos.

import { GdsError, ERR } from '../engine/errors.js';
import { formatPnr } from '../core/pnr.js';

export default {
  id: 'XI',
  names: ['XI'],
  help: 'XI - Cancelar el itinerario completo (todos los segmentos).',

  match(norm) {
    return norm === 'XI';
  },

  parse() {
    return {};
  },

  validate(_parsed, session) {
    const pnr = session.displayedPnr || session.workPnr;
    if (!pnr) throw new GdsError(ERR.NO_PNR);
    if (!pnr.segments.length) throw new GdsError(ERR.NEED_SEGMENT, 'NO ITINERARY TO CANCEL');
    _parsed._pnr = pnr;
  },

  execute(parsed, session) {
    const pnr = parsed._pnr;
    pnr.segments = [];
    pnr.tst = null; // la tarifa deja de ser válida sin itinerario
    if (pnr.locator && session.pnrDb.has(pnr.locator)) session.pnrDb.set(pnr.locator, pnr);
    return { pnr };
  },

  format(result) {
    return ['ITINERARY CANCELLED', ...formatPnr(result.pnr, { locator: result.pnr.locator || '------' })];
  },
};
