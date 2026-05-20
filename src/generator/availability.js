// src/generator/availability.js
// Genera la matriz de disponibilidad de clases para un vuelo concreto.
// Salida tipo: [{code:'Y', seats:9}, {code:'B', seats:7}, ...]
// donde seats 0..9 (9 = "9 o más", 0 = cerrada).

import { BOOKING_CLASSES } from '../data/classes.js';

/**
 * @param {Rng} rng
 * @param {object} opts
 * @param {boolean} opts.longHaul ¿es largo radio? (habilita más cabinas)
 * @returns {Array<{code:string, seats:number}>}
 */
export function generateClassAvailability(rng, { longHaul = false } = {}) {
  const offered = [];

  // Business sólo en parte de los vuelos; siempre en largo radio.
  const hasBusiness = longHaul || rng.bool(0.45);
  const hasPremium = longHaul && rng.bool(0.6);

  for (const cls of BOOKING_CLASSES) {
    if (cls.cabin === 'BUSINESS' && !hasBusiness) continue;
    if (cls.cabin === 'PREMIUM' && !hasPremium) continue;

    let seats;
    if (cls.cabin === 'BUSINESS') {
      // Cabina chica: cupos bajos, a veces cerrada.
      seats = rng.bool(0.2) ? 0 : rng.int(0, 7);
    } else if (cls.cabin === 'PREMIUM') {
      seats = rng.bool(0.25) ? 0 : rng.int(0, 6);
    } else {
      // Economy: las clases altas (Y, B) suelen tener cupo; las bajas se cierran.
      if (cls.rank <= 6) {
        seats = rng.bool(0.1) ? rng.int(2, 8) : 9;
      } else {
        seats = rng.bool(0.35) ? 0 : rng.int(0, 9);
      }
    }
    offered.push({ code: cls.code, seats });
  }

  return offered;
}

/** Formatea la disponibilidad como "Y9B9M7H4K0". */
export function formatAvailability(classes) {
  return classes.map((c) => c.code + c.seats).join('');
}

/** ¿Hay cupo en la clase pedida? */
export function hasSeats(classes, code, requested = 1) {
  const c = classes.find((x) => x.code === code);
  if (!c) return false;
  return c.seats >= requested;
}
