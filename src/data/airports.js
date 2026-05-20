// src/data/airports.js
// Dataset de aeropuertos con datos reales (código IATA, ciudad, país,
// coordenadas y offset UTC). Las coordenadas alimentan el cálculo de
// distancia/duración; el offset UTC hace que las horas de llegada sean
// coherentes en vuelos que cruzan husos horarios.
//
// Estructura de cada registro:
//   code      código IATA del aeropuerto
//   name      nombre del aeropuerto
//   city      código IATA de ciudad (metropolitano)
//   cityName  nombre de la ciudad
//   country   código ISO de país
//   lat, lon  coordenadas
//   tz        offset UTC en horas (sin DST, simplificado)

export const AIRPORTS = [
  // Argentina
  { code: 'AEP', name: 'AEROPARQUE JORGE NEWBERY', city: 'BUE', cityName: 'BUENOS AIRES', country: 'AR', lat: -34.559, lon: -58.415, tz: -3 },
  { code: 'EZE', name: 'MINISTRO PISTARINI EZEIZA', city: 'BUE', cityName: 'BUENOS AIRES', country: 'AR', lat: -34.822, lon: -58.535, tz: -3 },
  { code: 'COR', name: 'INGENIERO TARAVELLA', city: 'COR', cityName: 'CORDOBA', country: 'AR', lat: -31.323, lon: -64.208, tz: -3 },
  { code: 'MDZ', name: 'EL PLUMERILLO', city: 'MDZ', cityName: 'MENDOZA', country: 'AR', lat: -32.831, lon: -68.792, tz: -3 },
  { code: 'ROS', name: 'ISLAS MALVINAS ROSARIO', city: 'ROS', cityName: 'ROSARIO', country: 'AR', lat: -32.903, lon: -60.785, tz: -3 },
  { code: 'BRC', name: 'TENIENTE LUIS CANDELARIA', city: 'BRC', cityName: 'BARILOCHE', country: 'AR', lat: -41.151, lon: -71.157, tz: -3 },
  { code: 'IGR', name: 'CATARATAS DEL IGUAZU', city: 'IGR', cityName: 'IGUAZU', country: 'AR', lat: -25.737, lon: -54.473, tz: -3 },
  { code: 'USH', name: 'MALVINAS ARGENTINAS USHUAIA', city: 'USH', cityName: 'USHUAIA', country: 'AR', lat: -54.843, lon: -68.295, tz: -3 },
  { code: 'SLA', name: 'MARTIN MIGUEL DE GUEMES', city: 'SLA', cityName: 'SALTA', country: 'AR', lat: -24.856, lon: -65.486, tz: -3 },

  // Resto de Sudamérica
  { code: 'SCL', name: 'ARTURO MERINO BENITEZ', city: 'SCL', cityName: 'SANTIAGO', country: 'CL', lat: -33.393, lon: -70.785, tz: -4 },
  { code: 'LIM', name: 'JORGE CHAVEZ', city: 'LIM', cityName: 'LIMA', country: 'PE', lat: -12.021, lon: -77.114, tz: -5 },
  { code: 'GRU', name: 'GUARULHOS', city: 'SAO', cityName: 'SAO PAULO', country: 'BR', lat: -23.435, lon: -46.473, tz: -3 },
  { code: 'GIG', name: 'GALEAO ANTONIO C JOBIM', city: 'RIO', cityName: 'RIO DE JANEIRO', country: 'BR', lat: -22.809, lon: -43.250, tz: -3 },
  { code: 'BOG', name: 'EL DORADO', city: 'BOG', cityName: 'BOGOTA', country: 'CO', lat: 4.701, lon: -74.146, tz: -5 },
  { code: 'PTY', name: 'TOCUMEN', city: 'PTY', cityName: 'PANAMA', country: 'PA', lat: 9.071, lon: -79.384, tz: -5 },
  { code: 'MVD', name: 'CARRASCO', city: 'MVD', cityName: 'MONTEVIDEO', country: 'UY', lat: -34.838, lon: -56.030, tz: -3 },
  { code: 'ASU', name: 'SILVIO PETTIROSSI', city: 'ASU', cityName: 'ASUNCION', country: 'PY', lat: -25.240, lon: -57.519, tz: -4 },

  // Europa
  { code: 'MAD', name: 'ADOLFO SUAREZ BARAJAS', city: 'MAD', cityName: 'MADRID', country: 'ES', lat: 40.472, lon: -3.561, tz: 1 },
  { code: 'BCN', name: 'JOSEP TARRADELLAS EL PRAT', city: 'BCN', cityName: 'BARCELONA', country: 'ES', lat: 41.297, lon: 2.078, tz: 1 },
  { code: 'LHR', name: 'HEATHROW', city: 'LON', cityName: 'LONDRES', country: 'GB', lat: 51.470, lon: -0.454, tz: 0 },
  { code: 'CDG', name: 'CHARLES DE GAULLE', city: 'PAR', cityName: 'PARIS', country: 'FR', lat: 49.010, lon: 2.548, tz: 1 },
  { code: 'FCO', name: 'LEONARDO DA VINCI FIUMICINO', city: 'ROM', cityName: 'ROMA', country: 'IT', lat: 41.800, lon: 12.239, tz: 1 },
  { code: 'LIS', name: 'HUMBERTO DELGADO', city: 'LIS', cityName: 'LISBOA', country: 'PT', lat: 38.774, lon: -9.134, tz: 0 },

  // Norteamérica
  { code: 'MIA', name: 'MIAMI INTERNATIONAL', city: 'MIA', cityName: 'MIAMI', country: 'US', lat: 25.795, lon: -80.287, tz: -5 },
  { code: 'JFK', name: 'JOHN F KENNEDY', city: 'NYC', cityName: 'NUEVA YORK', country: 'US', lat: 40.641, lon: -73.778, tz: -5 },
  { code: 'MEX', name: 'BENITO JUAREZ', city: 'MEX', cityName: 'CIUDAD DE MEXICO', country: 'MX', lat: 19.436, lon: -99.072, tz: -6 },
  { code: 'CUN', name: 'CANCUN INTERNATIONAL', city: 'CUN', cityName: 'CANCUN', country: 'MX', lat: 21.036, lon: -86.877, tz: -5 },
];

// Índice rápido por código de aeropuerto.
const BY_CODE = new Map(AIRPORTS.map((a) => [a.code, a]));

// Mapa ciudad -> aeropuertos que la sirven (códigos metropolitanos).
const CITY_TO_AIRPORTS = new Map();
for (const a of AIRPORTS) {
  if (!CITY_TO_AIRPORTS.has(a.city)) CITY_TO_AIRPORTS.set(a.city, []);
  CITY_TO_AIRPORTS.get(a.city).push(a.code);
}

// Hubs de conexión por región: se usan para armar itinerarios con escala.
export const HUBS = {
  SA: ['GRU', 'LIM', 'SCL', 'BOG', 'PTY'],
  EU: ['MAD', 'LHR', 'CDG', 'FCO'],
  NA: ['MIA', 'JFK', 'MEX'],
};

/** Devuelve el aeropuerto por código, o undefined. */
export function getAirport(code) {
  return BY_CODE.get(code);
}

/** ¿El código corresponde a un aeropuerto conocido? */
export function isAirport(code) {
  return BY_CODE.has(code);
}

/** ¿El código corresponde a una ciudad (metropolitana) conocida? */
export function isCity(code) {
  return CITY_TO_AIRPORTS.has(code);
}

/** Aeropuertos de una ciudad (o el propio si ya es aeropuerto). */
export function airportsOfCity(code) {
  if (CITY_TO_AIRPORTS.has(code)) return CITY_TO_AIRPORTS.get(code).slice();
  if (BY_CODE.has(code)) return [code];
  return [];
}

/** Nombre legible de ciudad para un código de ciudad o aeropuerto. */
export function cityName(code) {
  if (BY_CODE.has(code)) return BY_CODE.get(code).cityName;
  const aps = airportsOfCity(code);
  if (aps.length) return BY_CODE.get(aps[0]).cityName;
  return null;
}

/** Región macro a la que pertenece un país (para elegir hubs y aerolíneas). */
export function regionOf(country) {
  const SA = ['AR', 'CL', 'PE', 'BR', 'CO', 'PA', 'UY', 'PY'];
  const EU = ['ES', 'GB', 'FR', 'IT', 'PT'];
  const NA = ['US', 'MX'];
  if (SA.includes(country)) return 'SA';
  if (EU.includes(country)) return 'EU';
  if (NA.includes(country)) return 'NA';
  return 'OTHER';
}
