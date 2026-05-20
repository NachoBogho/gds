// src/generator/fares.js
// Modelo de tarifas simple y determinístico (educativo, no comercial).
// La tarifa depende de la distancia y de la clase de reserva; se agregan
// impuestos aproximados. No pretende reflejar precios reales.

import { getAirport } from '../data/airports.js';
import { haversineKm } from '../utils/geo.js';
import { isClass } from '../data/classes.js';

// Multiplicador por clase respecto de la económica plena (Y = 1.0).
const CLASS_MULT = {
  J: 3.2, C: 3.0, D: 2.7, W: 1.7,
  Y: 1.0, B: 0.92, M: 0.85, H: 0.78, K: 0.7, Q: 0.64, T: 0.58,
};

const TAX_RATE = 0.18;
export const CURRENCY = 'USD';

/** Tarifa (con impuestos) para una distancia y clase. */
export function fareForKm(km, cls) {
  const baseY = 40 + km * 0.06; // económica plena
  const mult = CLASS_MULT[cls] || 1;
  const net = baseY * mult;
  return Math.round(net * (1 + TAX_RATE));
}

/** Tarifa para un par de puntos (resuelve aeropuertos por código). */
export function fareForRoute(fromCode, toCode, cls) {
  const a = getAirport(fromCode);
  const b = getAirport(toCode);
  if (!a || !b) return null;
  return fareForKm(haversineKm(a, b), cls);
}

/** Tabla de tarifas por clase para un par de puntos. */
export function fareTable(fromCode, toCode) {
  return Object.keys(CLASS_MULT)
    .filter(isClass)
    .map((cls) => ({ cls, fare: fareForRoute(fromCode, toCode, cls) }));
}

/** Precio total de un PNR: suma de segmentos por la cantidad de pasajeros. */
export function priceItinerary(pnr) {
  const pax = Math.max(1, pnr.passengers.length);
  let perPax = 0;
  for (const seg of pnr.segments) {
    const a = getAirport(seg.from);
    const b = getAirport(seg.to);
    if (!a || !b) continue;
    perPax += fareForKm(haversineKm(a, b), seg.class);
  }
  return { perPax, total: perPax * pax, currency: CURRENCY, pax };
}
