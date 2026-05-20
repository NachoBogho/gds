// src/data/classes.js
// Clases de reserva (booking classes) estilo GDS, ordenadas por jerarquía
// dentro de cada cabina. El número que acompaña a la clase en disponibilidad
// indica asientos: 9 = "9 o más", 0 = cerrada/sin cupo.

export const BOOKING_CLASSES = [
  // Cabina Business
  { code: 'J', cabin: 'BUSINESS', rank: 1 },
  { code: 'C', cabin: 'BUSINESS', rank: 2 },
  { code: 'D', cabin: 'BUSINESS', rank: 3 },
  // Premium Economy
  { code: 'W', cabin: 'PREMIUM', rank: 4 },
  // Economy (de mayor a menor tarifa)
  { code: 'Y', cabin: 'ECONOMY', rank: 5 },
  { code: 'B', cabin: 'ECONOMY', rank: 6 },
  { code: 'M', cabin: 'ECONOMY', rank: 7 },
  { code: 'H', cabin: 'ECONOMY', rank: 8 },
  { code: 'K', cabin: 'ECONOMY', rank: 9 },
  { code: 'Q', cabin: 'ECONOMY', rank: 10 },
  { code: 'T', cabin: 'ECONOMY', rank: 11 },
];

const BY_CODE = new Map(BOOKING_CLASSES.map((c) => [c.code, c]));

export const CLASS_CODES = BOOKING_CLASSES.map((c) => c.code);

export function getClass(code) {
  return BY_CODE.get(code);
}

export function isClass(code) {
  return BY_CODE.has(code);
}

export function classesByCabin(cabin) {
  return BOOKING_CLASSES.filter((c) => c.cabin === cabin);
}
