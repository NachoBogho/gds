// src/data/routes.js
// Reglas de negocio sobre rutas: qué aerolíneas operan según el tipo de
// trayecto y cuán "popular" es una ruta (para decidir frecuencias y si hay
// vuelo directo o hay que conectar). No es una tabla exhaustiva real, sino un
// modelo coherente que evita combinaciones absurdas.

import { regionOf } from './airports.js';

/**
 * Aerolíneas candidatas para un par de países.
 * @param {string} cFrom país origen
 * @param {string} cTo país destino
 * @returns {string[]} códigos de aerolínea
 */
export function airlinesForRoute(cFrom, cTo) {
  const rFrom = regionOf(cFrom);
  const rTo = regionOf(cTo);

  // Doméstico Argentina
  if (cFrom === 'AR' && cTo === 'AR') return ['AR', 'FO', 'WJ', 'LA'];

  // Intra-Sudamérica
  if (rFrom === 'SA' && rTo === 'SA') return ['AR', 'LA', 'AV', 'CM', 'G3', 'H2'];

  // Sudamérica <-> Europa
  if ((rFrom === 'SA' && rTo === 'EU') || (rFrom === 'EU' && rTo === 'SA')) {
    return ['AR', 'IB', 'UX', 'AF', 'BA', 'AZ', 'TP', 'LA'];
  }

  // Sudamérica <-> Norteamérica
  if ((rFrom === 'SA' && rTo === 'NA') || (rFrom === 'NA' && rTo === 'SA')) {
    return ['AR', 'AA', 'DL', 'LA', 'CM', 'AV', 'AM'];
  }

  // Fallback razonable
  return ['AR', 'LA', 'AA', 'IB'];
}

/**
 * Puntaje de popularidad de una ruta (0..1) en función de la distancia y de
 * si conecta hubs grandes. Determina cantidad de directos y probabilidad de
 * que existan conexiones.
 */
export function routePopularity(km, fromCity, toCity) {
  const bigCities = new Set(['BUE', 'SAO', 'SCL', 'LIM', 'BOG', 'MAD', 'MIA', 'NYC', 'LON']);
  let score = 0.5;
  if (bigCities.has(fromCity)) score += 0.2;
  if (bigCities.has(toCity)) score += 0.2;
  if (km < 1500) score += 0.1; // corto radio = más frecuencias
  if (km > 9000) score -= 0.2; // ultra largo radio = menos directos
  return Math.max(0.1, Math.min(1, score));
}
