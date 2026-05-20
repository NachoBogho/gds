// src/engine/validators.js
// Validaciones reutilizables por los comandos: fechas, códigos IATA, clases.
// Cada validador devuelve datos normalizados o lanza un GdsError.

import { parseGdsDate } from '../utils/dates.js';
import { isAirport, isCity, airportsOfCity } from '../data/airports.js';
import { isClass } from '../data/classes.js';
import { GdsError, ERR } from './errors.js';

/** Valida y parsea una fecha GDS. */
export function validateDate(token, refDate) {
  const parsed = parseGdsDate(token, refDate);
  if (!parsed) throw new GdsError(ERR.INVALID_DATE, `CHECK ${token}`);
  return parsed;
}

/** Valida un punto (ciudad o aeropuerto). Devuelve el código en mayúsculas. */
export function validatePoint(code) {
  const c = code.toUpperCase();
  if (!isCity(c) && !isAirport(c)) {
    throw new GdsError(ERR.INVALID_CITY, c);
  }
  if (airportsOfCity(c).length === 0) {
    throw new GdsError(ERR.INVALID_CITY, c);
  }
  return c;
}

/** Valida un par origen/destino y que no sean el mismo punto. */
export function validateCityPair(origin, dest) {
  const o = validatePoint(origin);
  const d = validatePoint(dest);
  if (o === d) throw new GdsError(ERR.INVALID_CITY_PAIR, 'ORIGIN AND DESTINATION ARE THE SAME');
  return { origin: o, dest: d };
}

/** Valida un código de clase de reserva. */
export function validateClass(code) {
  const c = code.toUpperCase();
  if (!isClass(c)) throw new GdsError(ERR.INVALID_CLASS, c);
  return c;
}
