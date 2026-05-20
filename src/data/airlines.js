// src/data/airlines.js
// Dataset de aerolíneas con código IATA real y país de origen.

export const AIRLINES = [
  { code: 'AR', name: 'AEROLINEAS ARGENTINAS', country: 'AR' },
  { code: 'FO', name: 'FLYBONDI', country: 'AR' },
  { code: 'WJ', name: 'JETSMART', country: 'AR' },
  { code: 'LA', name: 'LATAM AIRLINES', country: 'CL' },
  { code: 'H2', name: 'SKY AIRLINE', country: 'CL' },
  { code: 'AV', name: 'AVIANCA', country: 'CO' },
  { code: 'CM', name: 'COPA AIRLINES', country: 'PA' },
  { code: 'G3', name: 'GOL LINHAS AEREAS', country: 'BR' },
  { code: 'IB', name: 'IBERIA', country: 'ES' },
  { code: 'UX', name: 'AIR EUROPA', country: 'ES' },
  { code: 'AF', name: 'AIR FRANCE', country: 'FR' },
  { code: 'BA', name: 'BRITISH AIRWAYS', country: 'GB' },
  { code: 'AZ', name: 'ITA AIRWAYS', country: 'IT' },
  { code: 'TP', name: 'TAP AIR PORTUGAL', country: 'PT' },
  { code: 'AA', name: 'AMERICAN AIRLINES', country: 'US' },
  { code: 'DL', name: 'DELTA AIR LINES', country: 'US' },
  { code: 'AM', name: 'AEROMEXICO', country: 'MX' },
];

const BY_CODE = new Map(AIRLINES.map((a) => [a.code, a]));

export function getAirline(code) {
  return BY_CODE.get(code);
}

export function isAirline(code) {
  return BY_CODE.has(code);
}

/** Busca código(s) de aerolínea por nombre (coincidencia parcial). */
export function findAirlinesByName(query) {
  const q = query.toUpperCase();
  return AIRLINES.filter((a) => a.name.includes(q));
}
