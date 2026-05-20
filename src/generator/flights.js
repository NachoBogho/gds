// src/generator/flights.js
// Motor procedural de vuelos. A partir de (fecha, origen, destino) genera un
// conjunto coherente de opciones: vuelos directos y conexiones de 1 escala,
// con horarios, equipos y disponibilidad de clases.
//
// CLAVE: el escenario es determinístico por (fecha+origen+destino). La misma
// consulta devuelve siempre el mismo resultado, por lo que las líneas de
// disponibilidad son estables entre redisplays y los SS referencian opciones
// consistentes.

import { Rng } from '../utils/rng.js';
import { haversineKm, flightDurationMin } from '../utils/geo.js';
import { addDays, formatGdsDate } from '../utils/dates.js';
import {
  getAirport,
  airportsOfCity,
  isAirport,
  HUBS,
  regionOf,
} from '../data/airports.js';
import { airlinesForRoute, routePopularity } from '../data/routes.js';
import { aircraftForDistance } from '../data/aircraft.js';
import { generateClassAvailability } from './availability.js';

const LONG_HAUL_KM = 4500;

/** Resuelve un código a un aeropuerto concreto (aeropuerto tal cual, o el
 *  principal de la ciudad). Usado por la venta directa. */
export function resolvePoint(code) {
  if (isAirport(code)) return code;
  const aps = airportsOfCity(code);
  return aps.length ? aps[0] : null;
}

/**
 * Sintetiza un vuelo concreto (para venta directa SS por número de vuelo,
 * sin pasar por la disponibilidad). Horarios determinísticos por la entrada.
 * @returns genSeg compatible con segmentFromAvailability
 */
export function synthFlight(airline, flightNo, date, fromCode, toCode) {
  const from = resolvePoint(fromCode);
  const to = resolvePoint(toCode);
  if (!from || !to) return null;
  const fromA = getAirport(from);
  const toA = getAirport(to);
  const km = haversineKm(fromA, toA);
  const dur = flightDurationMin(km);
  const rng = new Rng(`${airline}${flightNo}${formatGdsDate(date)}${from}${to}`);
  const depTimeMin = Math.round(rng.int(6 * 60, 21 * 60) / 5) * 5;
  let arrTotal = depTimeMin + dur + (toA.tz - fromA.tz) * 60;
  while (arrTotal < 0) arrTotal += 1440;
  return {
    airline,
    flightNumber: flightNo,
    from,
    to,
    date,
    depTimeMin,
    arrTimeMin: ((arrTotal % 1440) + 1440) % 1440,
    arrDayOffset: Math.floor(arrTotal / 1440),
    durationMin: dur,
    distanceKm: km,
    aircraft: rng.pick(aircraftForDistance(km)).code,
    classes: [],
  };
}

/** Resuelve un código de ciudad/aeropuerto a un aeropuerto concreto. */
function pickAirport(code, isInternational) {
  const aps = airportsOfCity(code);
  if (aps.length === 1) return aps[0];
  // Buenos Aires: Aeroparque para doméstico/regional, Ezeiza para internacional.
  if (code === 'BUE') return isInternational ? 'EZE' : 'AEP';
  return aps[0];
}

/** Construye un segmento de vuelo con llegada calculada por distancia y huso. */
function buildSegment(rng, from, to, date, depTimeMin, airline, longHaul) {
  const fromA = getAirport(from);
  const toA = getAirport(to);
  const km = haversineKm(fromA, toA);
  const dur = flightDurationMin(km);
  const tzDiff = (toA.tz - fromA.tz) * 60;

  let arrTotal = depTimeMin + dur + tzDiff;
  while (arrTotal < 0) arrTotal += 1440; // salvaguarda anti-offset negativo
  const arrTimeMin = ((arrTotal % 1440) + 1440) % 1440;
  const arrDayOffset = Math.floor(arrTotal / 1440);

  return {
    airline,
    flightNumber: rng.int(100, 8999),
    from,
    to,
    date,
    depTimeMin,
    arrTimeMin,
    arrDayOffset,
    durationMin: dur,
    distanceKm: km,
    aircraft: rng.pick(aircraftForDistance(km)).code,
    classes: generateClassAvailability(rng, { longHaul }),
  };
}

/** Distribuye horarios de salida a lo largo del día (06:00–22:00). */
function spreadDepartureTimes(rng, count) {
  if (count <= 0) return [];
  const start = 6 * 60;
  const end = 22 * 60;
  const slot = (end - start) / count;
  const times = [];
  for (let i = 0; i < count; i++) {
    const base = start + slot * i;
    const jitter = rng.int(0, Math.max(0, Math.floor(slot * 0.7)));
    times.push(Math.round((base + jitter) / 5) * 5);
  }
  return times;
}

function decideDirectCount(rng, km, pop) {
  if (km > 11000) return rng.bool(0.5) ? 1 : 0;
  if (km > 7000) return rng.int(0, 2);
  const base = Math.round(pop * 5);
  return Math.max(1, Math.min(6, rng.int(Math.max(1, base - 2), base + 1)));
}

function decideConnectionCount(rng, km, directCount) {
  // Rutas cortas (doméstico/regional) son punto a punto: no se conecta por un
  // hub lejano para un vuelo de ~1h. Sólo hay conexiones en medio/largo radio.
  let n = 0;
  if (km > 1500) n = rng.int(1, 3);
  if (directCount === 0) n = Math.max(n, rng.int(1, 3));
  return Math.min(3, n);
}

/** Hubs candidatos para conectar origen y destino (excluye los extremos). */
function chooseHubs(originCity, destCity, oCountry, dCountry) {
  const pool = new Set([
    ...(HUBS[regionOf(oCountry)] || []),
    ...(HUBS[regionOf(dCountry)] || []),
    ...HUBS.SA, // los hubs sudamericanos sirven de puente general
  ]);
  const exclude = new Set([
    ...airportsOfCity(originCity),
    ...airportsOfCity(destCity),
    originCity,
    destCity,
  ]);
  return [...pool].filter((h) => !exclude.has(h) && getAirport(h));
}

function buildConnectionOption(rng, origin, dest, date, oCountry, dCountry, directKm) {
  const hubs = chooseHubs(getAirport(origin).city, getAirport(dest).city, oCountry, dCountry);
  if (!hubs.length) return null;

  const hub = rng.pick(hubs);
  const hubA = getAirport(hub);
  const oA = getAirport(origin);
  const dA = getAirport(dest);
  const km1 = haversineKm(oA, hubA);
  const km2 = haversineKm(hubA, dA);
  if (km1 === 0 || km2 === 0) return null;
  // Descarta desvíos absurdos (el rodeo no puede más que duplicar la distancia).
  if (km1 + km2 > directKm * 2.6) return null;

  const dep1 = Math.round(rng.int(6 * 60, 14 * 60) / 5) * 5;
  const air1 = rng.pick(airlinesForRoute(oCountry, hubA.country));
  const seg1 = buildSegment(rng, origin, hub, date, dep1, air1, km1 > LONG_HAUL_KM);

  // Cálculo de la conexión en UTC para respetar el tiempo mínimo entre tramos
  // aunque origen, hub y destino estén en husos horarios distintos.
  const depUtc1 = seg1.depTimeMin - oA.tz * 60;
  const arrUtc1 = depUtc1 + seg1.durationMin;
  const connect = rng.int(60, 150);
  const depUtc2 = Math.ceil((arrUtc1 + connect) / 5) * 5;
  const dep2LocalTotal = depUtc2 + hubA.tz * 60; // hora local en el hub
  const dep2DayOffset = Math.floor(dep2LocalTotal / 1440);
  const dep2Min = ((dep2LocalTotal % 1440) + 1440) % 1440;
  const date2 = addDays(date, dep2DayOffset);
  const air2 = rng.pick(airlinesForRoute(hubA.country, dCountry));
  const seg2 = buildSegment(rng, hub, dest, date2, dep2Min, air2, km2 > LONG_HAUL_KM);
  seg2.depDayOffset = dep2DayOffset;

  return { type: 'connection', stops: 1, hub, connectMin: connect, segments: [seg1, seg2] };
}

/**
 * Genera el escenario de disponibilidad para una consulta.
 * @param {Date} date fecha de salida
 * @param {string} originCode código de ciudad o aeropuerto
 * @param {string} destCode código de ciudad o aeropuerto
 * @param {{airline?:string}} opts filtro opcional por aerolínea
 * @returns {{date:Date, origin:string, dest:string, originCity:string, destCity:string, options:Array}}
 */
export function generateAvailability(date, originCode, destCode, opts = {}) {
  const oAps = airportsOfCity(originCode);
  const dAps = airportsOfCity(destCode);
  const oCountry = getAirport(oAps[0]).country;
  const dCountry = getAirport(dAps[0]).country;
  const intl = oCountry !== dCountry;

  const origin = pickAirport(originCode, intl);
  const dest = pickAirport(destCode, intl);
  const km = haversineKm(getAirport(origin), getAirport(dest));

  const seed = `${formatGdsDate(date)}${date.getUTCFullYear()}|${origin}|${dest}`;
  const rng = new Rng(seed);
  const pop = routePopularity(km, getAirport(origin).city, getAirport(dest).city);

  const options = [];

  const directCount = decideDirectCount(rng, km, pop);
  const depTimes = spreadDepartureTimes(rng, directCount);
  const candAirlines = airlinesForRoute(oCountry, dCountry);
  for (let i = 0; i < directCount; i++) {
    const seg = buildSegment(rng, origin, dest, date, depTimes[i], rng.pick(candAirlines), km > LONG_HAUL_KM);
    options.push({ type: 'direct', stops: 0, segments: [seg] });
  }

  let connCount = decideConnectionCount(rng, km, directCount);
  for (let i = 0; i < connCount; i++) {
    const opt = buildConnectionOption(rng, origin, dest, date, oCountry, dCountry, km);
    if (opt) options.push(opt);
  }

  // Garantía: siempre al menos una opción para no dejar la pantalla vacía.
  if (options.length === 0) {
    const opt = buildConnectionOption(rng, origin, dest, date, oCountry, dCountry, km);
    if (opt) options.push(opt);
  }

  options.sort((a, b) => a.segments[0].depTimeMin - b.segments[0].depTimeMin);

  // Filtro por aerolínea (marketing carrier del primer segmento).
  let filtered = options;
  if (opts.airline) {
    filtered = options.filter((o) => o.segments[0].airline === opts.airline);
  }

  return {
    date,
    origin,
    dest,
    originCity: originCode,
    destCity: destCode,
    options: filtered,
  };
}
