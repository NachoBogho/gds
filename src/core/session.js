// src/core/session.js
// Estado en memoria del GDS durante una sesión de trabajo. Es el "contexto"
// que un terminal real mantiene: última disponibilidad mostrada, PNR en
// construcción, PNR mostrado y la base de PNR guardados.
//
// Es deliberadamente PURO (sin DOM ni localStorage) para poder testearlo en
// Node. La capa de UI sincroniza pnrDb con localStorage.

/** Crea una sesión nueva. */
export function createSession(opts = {}) {
  return {
    contextDate: opts.contextDate || new Date(),
    lastAvailability: null, // { date, origin, dest, options }
    workPnr: null, // PNR en construcción (sin guardar)
    displayedPnr: null, // último PNR mostrado/creado
    pnrDb: opts.pnrDb || new Map(), // localizador -> PNR guardado
    config: opts.config || { delay: true, theme: 'green' },
  };
}

/** PNR vacío en construcción. */
export function newWorkPnr() {
  return {
    passengers: [],
    segments: [],
    receivedFrom: null,
    contacts: [], // AP / APM / APE -> { type, value }
    ticketing: null, // TK -> { type:'OK'|'TL', limit?:Date }
    remarks: [], // RM -> string
    ssrs: [], // SR -> { code, paxRef?, text? }
    tst: null, // FXP -> { perPax, total, currency }
  };
}

/** Descarta el trabajo en curso (usado por IG/IR). */
export function ignoreWork(session) {
  session.workPnr = null;
  session.lastAvailability = null;
  session.displayedPnr = null;
}
