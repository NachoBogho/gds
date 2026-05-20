// src/commands/pnr.js
// Comandos de construcción y gestión de PNR:
//   NM  agregar nombre de pasajero
//   RF  received from (responsable de la reserva)
//   ET  end transaction (guarda y confirma)  /  ER (guarda y redisplaya)
//   RT  recuperar/redisplayar PNR (por localizador o /APELLIDO)
//   XE  cancelar segmento

import { GdsError, ERR } from '../engine/errors.js';
import { newWorkPnr } from '../core/session.js';
import { formatPnr, confirmSegments, passengerName } from '../core/pnr.js';
import { generateLocator } from '../generator/pnr-generator.js';

const TITLES = new Set(['MR', 'MRS', 'MS', 'MISS', 'MSTR', 'DR']);

function parsePerson(chunk) {
  const parts = chunk.trim().split(/\s+/);
  let title = null;
  if (parts.length > 1 && TITLES.has(parts[parts.length - 1])) {
    title = parts.pop();
  }
  return { firstName: parts.join(' '), title: title || 'MR' };
}

// ---------------------------------------------------------------------------
// NM - Nombre de pasajero
// ---------------------------------------------------------------------------
export const nameCmd = {
  id: 'NM',
  names: ['NM'],
  help: 'NM<cant><APELLIDO>/<NOMBRE> <TITULO> - Agregar pasajero. Ej: NM1GOMEZ/JUAN MR',

  match(norm) {
    return /^NM\d/.test(norm);
  },

  parse(norm) {
    const m = /^NM(\d+)([A-Z]+)\/(.+)$/.exec(norm);
    if (!m) throw new GdsError(ERR.FORMAT, 'CHECK NAME ENTRY - NM1SURNAME/FIRST TITLE');
    const surname = m[2];
    const people = m[3].split('/').map((c) => parsePerson(c));
    if (!surname || people.some((p) => !p.firstName)) {
      throw new GdsError(ERR.FORMAT, 'CHECK NAME ENTRY');
    }
    return { passengers: people.map((p) => ({ surname, firstName: p.firstName, title: p.title })) };
  },

  execute(parsed, session) {
    if (!session.workPnr) session.workPnr = newWorkPnr();
    session.workPnr.passengers.push(...parsed.passengers);
    return {};
  },

  format(_r, _p, session) {
    return formatPnr(session.workPnr, { locator: '------' });
  },
};

// ---------------------------------------------------------------------------
// RF - Received from
// ---------------------------------------------------------------------------
export const rfCmd = {
  id: 'RF',
  names: ['RF'],
  help: 'RF<texto> - Received from (responsable). Ej: RFPROFESOR',

  match(norm) {
    return /^RF.+/.test(norm);
  },

  parse(norm) {
    return { text: norm.slice(2).trim() };
  },

  execute(parsed, session) {
    if (!session.workPnr) session.workPnr = newWorkPnr();
    session.workPnr.receivedFrom = parsed.text;
    return {};
  },

  format() {
    return ['RF OK'];
  },
};

// ---------------------------------------------------------------------------
// ET / ER - End transaction
// ---------------------------------------------------------------------------
export const etCmd = {
  id: 'ET',
  names: ['ET', 'ER'],
  help: 'ET / ER - Finalizar transacción (guarda el PNR). ER además lo redisplaya.',

  match(norm) {
    return norm === 'ET' || norm === 'ER';
  },

  parse(norm) {
    return { redisplay: norm === 'ER' };
  },

  validate(_parsed, session) {
    const w = session.workPnr;
    if (!w) throw new GdsError(ERR.NO_PNR);
    if (w.passengers.length === 0) throw new GdsError(ERR.NEED_NAME);
    if (w.segments.length === 0) throw new GdsError(ERR.NEED_SEGMENT);
  },

  execute(_parsed, session) {
    const w = session.workPnr;
    confirmSegments(w);
    const locator = generateLocator();
    const pnr = {
      locator,
      passengers: w.passengers,
      segments: w.segments,
      receivedFrom: w.receivedFrom,
      contacts: w.contacts || [],
      ticketing: w.ticketing || null,
      remarks: w.remarks || [],
      ssrs: w.ssrs || [],
      tst: w.tst || null,
      createdAt: Date.now(),
    };
    session.pnrDb.set(locator, pnr);
    session.displayedPnr = pnr;
    session.workPnr = null;
    session.lastAvailability = null;
    return { pnr };
  },

  format(result, parsed) {
    const head = `END OF TRANSACTION COMPLETE - ${result.pnr.locator}`;
    if (parsed.redisplay) {
      return [head, '', ...formatPnr(result.pnr, { locator: result.pnr.locator })];
    }
    return [head];
  },
};

// ---------------------------------------------------------------------------
// RT - Retrieve / redisplay
// ---------------------------------------------------------------------------
export const retrieveCmd = {
  id: 'RT',
  names: ['RT'],
  help: 'RT [<localizador>|/<APELLIDO>] - Recuperar o redisplayar PNR. Ej: RTABC123, RT/GOMEZ',

  match(norm) {
    return /^RT($|[A-Z0-9/ ])/.test(norm);
  },

  parse(norm) {
    const rest = norm.slice(2).trim();
    if (rest === '') return { mode: 'redisplay' };
    if (rest.startsWith('/')) return { mode: 'surname', surname: rest.slice(1).trim() };
    return { mode: 'locator', locator: rest.replace(/\s+/g, '') };
  },

  execute(parsed, session) {
    if (parsed.mode === 'redisplay') {
      const pnr = session.displayedPnr || session.workPnr;
      if (!pnr) throw new GdsError(ERR.NO_PNR);
      return { pnr, locator: pnr.locator };
    }
    if (parsed.mode === 'locator') {
      const pnr = session.pnrDb.get(parsed.locator);
      if (!pnr) throw new GdsError(ERR.PNR_NOT_FOUND, parsed.locator);
      session.displayedPnr = pnr;
      return { pnr, locator: pnr.locator };
    }
    // Búsqueda por apellido.
    const matches = [...session.pnrDb.values()].filter((p) =>
      p.passengers.some((x) => x.surname === parsed.surname)
    );
    if (matches.length === 0) throw new GdsError(ERR.PNR_NOT_FOUND, parsed.surname);
    if (matches.length === 1) {
      session.displayedPnr = matches[0];
      return { pnr: matches[0], locator: matches[0].locator };
    }
    return { list: matches };
  },

  format(result) {
    if (result.list) {
      const lines = [`RT LISTA - ${result.list.length} PNR ENCONTRADOS`];
      result.list.forEach((p, i) => {
        lines.push(`${i + 1}  ${p.locator}  ${passengerName(p.passengers[0])}  (${p.segments.length} SEG)`);
      });
      return lines;
    }
    return formatPnr(result.pnr, { locator: result.locator });
  },
};

// ---------------------------------------------------------------------------
// XE - Cancelar segmento
// ---------------------------------------------------------------------------
export const cancelCmd = {
  id: 'XE',
  names: ['XE'],
  help: 'XE<linea> - Cancelar segmento por número. Ej: XE2',

  match(norm) {
    return /^XE\d/.test(norm);
  },

  parse(norm) {
    const m = /^XE(\d+)$/.exec(norm.replace(/\s+/g, ''));
    if (!m) throw new GdsError(ERR.FORMAT, 'CHECK CANCEL ENTRY - XE<LINE>');
    return { line: parseInt(m[1], 10) };
  },

  validate(parsed, session) {
    const pnr = session.displayedPnr || session.workPnr;
    if (!pnr) throw new GdsError(ERR.NO_PNR);
    if (parsed.line < 1 || parsed.line > pnr.segments.length) throw new GdsError(ERR.INVALID_LINE);
    parsed._pnr = pnr;
  },

  execute(parsed, session) {
    const pnr = parsed._pnr;
    pnr.segments.splice(parsed.line - 1, 1);
    // Si era un PNR guardado, actualizamos la base.
    if (pnr.locator && session.pnrDb.has(pnr.locator)) {
      session.pnrDb.set(pnr.locator, pnr);
    }
    return { pnr };
  },

  format(result) {
    if (result.pnr.segments.length === 0 && result.pnr.passengers.length === 0) {
      return ['SEGMENT CANCELLED - PNR EMPTY'];
    }
    return ['SEGMENT CANCELLED', ...formatPnr(result.pnr, { locator: result.pnr.locator || '------' })];
  },
};

export default [nameCmd, rfCmd, etCmd, retrieveCmd, cancelCmd];
