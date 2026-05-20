// src/data/aircraft.js
// Equipos (aeronaves) clasificados por tipo, para elegir avión coherente
// según la distancia: regional/narrowbody en corto y medio radio,
// widebody en largo radio.

export const AIRCRAFT = [
  { code: 'AT7', name: 'ATR 72', type: 'regional', maxKm: 1200 },
  { code: 'E90', name: 'EMBRAER 190', type: 'regional', maxKm: 2800 },
  { code: '320', name: 'AIRBUS A320', type: 'narrow', maxKm: 6000 },
  { code: '32N', name: 'AIRBUS A320NEO', type: 'narrow', maxKm: 6500 },
  { code: '321', name: 'AIRBUS A321', type: 'narrow', maxKm: 7400 },
  { code: '738', name: 'BOEING 737-800', type: 'narrow', maxKm: 5700 },
  { code: '332', name: 'AIRBUS A330-200', type: 'wide', maxKm: 13000 },
  { code: '333', name: 'AIRBUS A330-300', type: 'wide', maxKm: 11000 },
  { code: '359', name: 'AIRBUS A350-900', type: 'wide', maxKm: 15000 },
  { code: '788', name: 'BOEING 787-8', type: 'wide', maxKm: 13600 },
  { code: '789', name: 'BOEING 787-9', type: 'wide', maxKm: 14100 },
  { code: '77W', name: 'BOEING 777-300ER', type: 'wide', maxKm: 13600 },
];

const BY_CODE = new Map(AIRCRAFT.map((a) => [a.code, a]));

export function getAircraft(code) {
  return BY_CODE.get(code);
}

/** Tipos de avión candidatos según la distancia del tramo. */
export function aircraftForDistance(km) {
  if (km < 900) return AIRCRAFT.filter((a) => a.type === 'regional' || a.code === '320' || a.code === '738');
  if (km < 4500) return AIRCRAFT.filter((a) => a.type === 'narrow' || a.code === 'E90');
  return AIRCRAFT.filter((a) => a.type === 'wide');
}
