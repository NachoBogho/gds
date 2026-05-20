// src/generator/pnr-generator.js
// Generación de localizadores PNR y de pasajeros aleatorios coherentes,
// usados tanto al crear reservas como al poblar escenarios de práctica.

import { Rng } from '../utils/rng.js';

// Amadeus evita caracteres ambiguos; usamos un alfabeto sin O/0/I/1.
const LOCATOR_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const SURNAMES = [
  'GOMEZ', 'PEREZ', 'RODRIGUEZ', 'FERNANDEZ', 'LOPEZ', 'MARTINEZ',
  'GARCIA', 'SANCHEZ', 'ROMERO', 'SOSA', 'DIAZ', 'ALVAREZ',
  'TORRES', 'RUIZ', 'RAMIREZ', 'FLORES', 'BENITEZ', 'ACOSTA',
];
const FIRST_M = ['JUAN', 'CARLOS', 'LUIS', 'JORGE', 'MARTIN', 'PABLO', 'DIEGO', 'JOSE'];
const FIRST_F = ['MARIA', 'ANA', 'LUCIA', 'SOFIA', 'PAULA', 'LAURA', 'CARLA', 'JULIA'];

/** Genera un localizador de 6 caracteres alfanuméricos. */
export function generateLocator(seed) {
  const rng = seed instanceof Rng ? seed : new Rng(seed ?? Date.now() ^ Math.floor(Math.random() * 1e9));
  let out = '';
  for (let i = 0; i < 6; i++) out += LOCATOR_CHARS[rng.int(0, LOCATOR_CHARS.length - 1)];
  return out;
}

/** Genera un pasajero al azar: {surname, firstName, title}. */
export function generatePassenger(rng) {
  const male = rng.bool();
  const first = male ? rng.pick(FIRST_M) : rng.pick(FIRST_F);
  return {
    surname: rng.pick(SURNAMES),
    firstName: first,
    title: male ? 'MR' : 'MRS',
  };
}
