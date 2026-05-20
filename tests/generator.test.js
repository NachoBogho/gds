// tests/generator.test.js
import { test, assert, assertEqual } from './harness.js';
import { generateAvailability } from '../src/generator/flights.js';
import { generateClassAvailability, hasSeats } from '../src/generator/availability.js';
import { Rng } from '../src/utils/rng.js';
import { flightDurationMin, haversineKm } from '../src/utils/geo.js';
import { getAirport } from '../src/data/airports.js';

const DATE = new Date(Date.UTC(2026, 5, 20));

test('Generación es determinística para misma consulta', () => {
  const a = generateAvailability(DATE, 'BUE', 'MAD');
  const b = generateAvailability(DATE, 'BUE', 'MAD');
  assertEqual(a.options.length, b.options.length);
  assertEqual(
    a.options[0].segments[0].flightNumber,
    b.options[0].segments[0].flightNumber,
    'mismo vuelo en la primera opción'
  );
});

test('Siempre hay al menos una opción', () => {
  const pairs = [['BUE', 'MAD'], ['BUE', 'COR'], ['BUE', 'MDZ'], ['SCL', 'MIA'], ['LIM', 'JFK']];
  for (const [o, d] of pairs) {
    const r = generateAvailability(DATE, o, d);
    assert(r.options.length >= 1, `${o}-${d} debe tener opciones`);
  }
});

test('Duración coherente con la distancia (BUE-COR es corto, no 19h)', () => {
  const r = generateAvailability(DATE, 'BUE', 'COR');
  for (const opt of r.options) {
    for (const seg of opt.segments) {
      assert(seg.durationMin > 0, 'duración positiva');
      assert(seg.durationMin < 240, `tramo corto debería durar < 4h, fue ${seg.durationMin}`);
    }
  }
});

test('Duración de largo radio es razonable (BUE-MAD entre 10h y 16h)', () => {
  const km = haversineKm(getAirport('EZE'), getAirport('MAD'));
  const dur = flightDurationMin(km);
  assert(dur > 600 && dur < 960, `BUE-MAD debería ser 10-16h, fue ${dur} min`);
});

test('Offset de día de llegada está acotado (0..2)', () => {
  const r = generateAvailability(DATE, 'BUE', 'MAD');
  for (const opt of r.options) {
    for (const seg of opt.segments) {
      assert(seg.arrDayOffset >= 0 && seg.arrDayOffset <= 2, `offset inválido: ${seg.arrDayOffset}`);
    }
  }
});

test('Conexiones tienen 2 segmentos y el 2º sale después de llegar el 1º', () => {
  const r = generateAvailability(DATE, 'USH', 'MAD'); // ruta que fuerza conexión
  const conns = r.options.filter((o) => o.type === 'connection');
  assert(conns.length > 0, 'USH-MAD debe ofrecer conexiones');
  const dayDiff = (a, b) => Math.round((a.getTime() - b.getTime()) / 86400000);
  for (const c of conns) {
    assertEqual(c.segments.length, 2);
    const seg1 = c.segments[0];
    const seg2 = c.segments[1];
    assert(seg1.to === c.hub && seg2.from === c.hub, 'ambos tramos pasan por el hub');
    // Comparación correcta en UTC usando el huso de cada aeropuerto.
    const arrUtc1 = seg1.depTimeMin - getAirport(seg1.from).tz * 60 + seg1.durationMin;
    const depUtc2 =
      seg2.depTimeMin - getAirport(seg2.from).tz * 60 + dayDiff(seg2.date, seg1.date) * 1440;
    assert(depUtc2 >= arrUtc1, 'la conexión debe salir luego de la llegada del primer tramo');
  }
});

test('Matriz de clases: formato y cupos', () => {
  const rng = new Rng('test-classes');
  const classes = generateClassAvailability(rng, { longHaul: true });
  assert(classes.length > 0);
  for (const c of classes) {
    assert(c.seats >= 0 && c.seats <= 9, 'cupo entre 0 y 9');
  }
  // hasSeats coherente
  const withSeats = classes.find((c) => c.seats >= 1);
  if (withSeats) assert(hasSeats(classes, withSeats.code, 1));
});
