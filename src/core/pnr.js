// src/core/pnr.js
// Modelo de PNR (Passenger Name Record) y su formato de pantalla.
// Centralizado aquí para que tanto SS (venta) como RT (display) compartan
// la misma representación y evitar dependencias circulares entre comandos.

import { minutesToHHMM, formatGdsDate, weekday } from '../utils/dates.js';
import { padLeft } from '../utils/format.js';

/** Convierte un segmento generado (disponibilidad) en segmento de PNR. */
export function segmentFromAvailability(genSeg, cls, seats, status = 'HK') {
  return {
    airline: genSeg.airline,
    flightNumber: genSeg.flightNumber,
    class: cls,
    date: genSeg.date,
    from: genSeg.from,
    to: genSeg.to,
    depTimeMin: genSeg.depTimeMin,
    arrTimeMin: genSeg.arrTimeMin,
    arrDayOffset: genSeg.arrDayOffset,
    aircraft: genSeg.aircraft,
    status,
    seats,
  };
}

/** Nombre formateado del pasajero: "GOMEZ/JUAN MR". */
export function passengerName(p) {
  return `${p.surname}/${p.firstName} ${p.title}`.trim();
}

/** Línea de segmento estilo Amadeus dentro del PNR. */
export function formatSegmentLine(idx, seg) {
  const arr = minutesToHHMM(seg.arrTimeMin) + (seg.arrDayOffset ? `+${seg.arrDayOffset}` : '');
  return (
    `  ${padLeft(String(idx), 2)} ${seg.airline}${seg.flightNumber} ${seg.class} ` +
    `${formatGdsDate(seg.date)} ${weekday(seg.date)} ${seg.from}${seg.to} ` +
    `${seg.status}${seg.seats} ${minutesToHHMM(seg.depTimeMin)} ${arr}`
  );
}

/**
 * Formatea el PNR completo para mostrar en pantalla.
 * @param {object} pnr {passengers, segments, receivedFrom}
 * @param {{locator?:string}} opts
 */
export function formatPnr(pnr, opts = {}) {
  const loc = opts.locator || '------';
  const lines = [`RP/GDSEDU/GDSEDU            ${loc}`];

  pnr.passengers.forEach((p, i) => {
    lines.push(`${i + 1}.${passengerName(p)}`);
  });

  pnr.segments.forEach((seg, i) => {
    lines.push(formatSegmentLine(i + 1, seg));
  });

  // Elementos complementarios (contactos, ticketing, SSR, remarks).
  for (const c of pnr.contacts || []) {
    const tag = c.type === 'M' ? 'APM' : c.type === 'E' ? 'APE' : 'AP';
    lines.push(`${tag} ${c.value}`);
  }
  if (pnr.ticketing) {
    lines.push(pnr.ticketing.type === 'TL' ? `TK TL${formatGdsDate(pnr.ticketing.limit)}` : 'TK OK');
  }
  for (const sr of pnr.ssrs || []) {
    lines.push(`SR ${sr.code}${sr.paxRef ? '/P' + sr.paxRef : ''}${sr.text ? ' ' + sr.text : ''}`);
  }
  for (const rm of pnr.remarks || []) {
    lines.push(`RM ${rm}`);
  }
  if (pnr.tst) {
    lines.push(`TST TOTAL ${pnr.tst.currency} ${pnr.tst.total} (${pnr.tst.perPax}/PAX)`);
  }
  if (pnr.receivedFrom) lines.push(`RF ${pnr.receivedFrom}`);
  return lines;
}

/** Marca todos los segmentos como confirmados (HK) al finalizar transacción. */
export function confirmSegments(pnr) {
  for (const seg of pnr.segments) {
    if (seg.status === 'DK' || seg.status === 'SS') seg.status = 'HK';
  }
}
