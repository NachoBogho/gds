// src/utils/geo.js
// Cálculos geográficos para que las duraciones de vuelo sean coherentes con
// la distancia real entre aeropuertos. Evita escenarios absurdos como un
// BUE-COR de 19 horas.

/** Distancia ortodrómica (haversine) en kilómetros. */
export function haversineKm(a, b) {
  const R = 6371; // radio terrestre medio
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

/**
 * Duración de vuelo estimada en minutos a partir de la distancia.
 * Modelo simple: velocidad de crucero ~820 km/h + 35 min fijos por
 * rodaje, ascenso y descenso. Da resultados realistas en todos los rangos.
 */
export function flightDurationMin(km) {
  const cruiseKmh = 820;
  const overheadMin = 35;
  return Math.round((km / cruiseKmh) * 60 + overheadMin);
}
