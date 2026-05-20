// src/commands/elements.js
// Elementos complementarios del PNR:
//   AP / APM / APE   contactos (teléfono / móvil / email)
//   TK               arreglo de emisión (TKOK / TKTL/<fecha>)
//   RM               remark general (texto libre)
//   SR               servicio especial (SSR), ej: SRVGML/P1

import { GdsError, ERR } from '../engine/errors.js';
import { newWorkPnr } from '../core/session.js';
import { formatPnr } from '../core/pnr.js';
import { validateDate } from '../engine/validators.js';

function ensurePnr(session) {
  if (!session.workPnr) session.workPnr = newWorkPnr();
  return session.workPnr;
}

// ---------------------------------------------------------------------------
// AP / APM / APE - Contactos
// ---------------------------------------------------------------------------
export const contactCmd = {
  id: 'AP',
  names: ['AP', 'APM', 'APE'],
  help: 'AP/APM/APE <valor> - Contacto: teléfono / móvil / email. Ej: APE ALU@MAIL.COM',

  match(norm) {
    return /^AP[ME]?[ \-/].+/.test(norm);
  },

  parse(norm) {
    const m = /^AP([ME])?[ \-/](.+)$/.exec(norm);
    if (!m) throw new GdsError(ERR.FORMAT, 'CHECK CONTACT ENTRY');
    const type = m[1] === 'M' ? 'M' : m[1] === 'E' ? 'E' : 'P';
    const value = m[2].trim();
    if (!value) throw new GdsError(ERR.FORMAT, 'CHECK CONTACT ENTRY');
    if (type === 'E' && !value.includes('@')) throw new GdsError(ERR.FORMAT, 'INVALID EMAIL');
    return { type, value };
  },

  execute(parsed, session) {
    ensurePnr(session).contacts.push({ type: parsed.type, value: parsed.value });
    return {};
  },

  format(_r, _p, session) {
    return formatPnr(session.workPnr, { locator: '------' });
  },
};

// ---------------------------------------------------------------------------
// TK - Ticketing
// ---------------------------------------------------------------------------
export const ticketingCmd = {
  id: 'TK',
  names: ['TK'],
  help: 'TKOK / TKTL/<fecha> - Arreglo de emisión. Ej: TKOK, TKTL/25JUN',

  match(norm) {
    return /^TK(OK|TL)/.test(norm.replace(/\s+/g, ''));
  },

  parse(norm) {
    const rest = norm.replace(/\s+/g, '').slice(2);
    if (rest.startsWith('OK')) return { type: 'OK' };
    if (rest.startsWith('TL')) {
      const dateTok = rest.slice(2).replace(/^\//, '');
      if (!dateTok) throw new GdsError(ERR.FORMAT, 'TKTL NEEDS DATE');
      return { type: 'TL', dateTok };
    }
    throw new GdsError(ERR.FORMAT, 'CHECK TICKETING ENTRY');
  },

  validate(parsed, session) {
    if (parsed.type === 'TL') parsed._date = validateDate(parsed.dateTok, session.contextDate).date;
  },

  execute(parsed, session) {
    const w = ensurePnr(session);
    w.ticketing = parsed.type === 'TL' ? { type: 'TL', limit: parsed._date } : { type: 'OK' };
    return {};
  },

  format(_r, _p, session) {
    return formatPnr(session.workPnr, { locator: '------' });
  },
};

// ---------------------------------------------------------------------------
// RM - Remark general
// ---------------------------------------------------------------------------
export const remarkCmd = {
  id: 'RM',
  names: ['RM'],
  help: 'RM<texto> - Remark / observación libre. Ej: RM PASAJERO VIP',

  match(norm) {
    return /^RM.+/.test(norm);
  },

  parse(norm) {
    const text = norm.slice(2).trim();
    if (!text) throw new GdsError(ERR.FORMAT, 'CHECK REMARK ENTRY');
    return { text };
  },

  execute(parsed, session) {
    ensurePnr(session).remarks.push(parsed.text);
    return {};
  },

  format(_r, _p, session) {
    return formatPnr(session.workPnr, { locator: '------' });
  },
};

// ---------------------------------------------------------------------------
// SR - Special Service Request (SSR)
// ---------------------------------------------------------------------------
export const ssrCmd = {
  id: 'SR',
  names: ['SR'],
  help: 'SR<CODE>[/P<pax>] [texto] - Servicio especial. Ej: SRVGML/P1, SRWCHR',

  match(norm) {
    return /^SR[A-Z]{4}/.test(norm.replace(/\s+/g, ''));
  },

  parse(norm) {
    const m = /^SR\s*([A-Z]{4})(?:\/P(\d+))?(?:\s+(.+))?$/.exec(norm);
    if (!m) throw new GdsError(ERR.FORMAT, 'CHECK SSR ENTRY - SR<CODE>');
    return { code: m[1], paxRef: m[2] ? parseInt(m[2], 10) : null, text: m[3] || null };
  },

  validate(parsed, session) {
    if (parsed.paxRef && (!session.workPnr || parsed.paxRef > session.workPnr.passengers.length)) {
      throw new GdsError(ERR.FORMAT, `NO PASSENGER P${parsed.paxRef}`);
    }
  },

  execute(parsed, session) {
    ensurePnr(session).ssrs.push({ code: parsed.code, paxRef: parsed.paxRef, text: parsed.text });
    return {};
  },

  format(_r, _p, session) {
    return formatPnr(session.workPnr, { locator: '------' });
  },
};

export default [contactCmd, ticketingCmd, remarkCmd, ssrCmd];
