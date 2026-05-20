// tests/pnr.test.js
import { test, assert, assertEqual } from './harness.js';
import { execute } from '../src/engine/executor.js';
import { createSession } from '../src/core/session.js';

const REF = new Date(Date.UTC(2026, 5, 1));

/** Vende la primera opción disponible de una ruta y devuelve la clase usada. */
function sellFirst(session, route) {
  execute(`AD20JUN${route}`, session);
  const opt = session.lastAvailability.options[0];
  // Elige una clase con cupo en todos los segmentos.
  const common = opt.segments[0].classes
    .filter((c) => opt.segments.every((s) => s.classes.find((x) => x.code === c.code && x.seats >= 2)))
    .map((c) => c.code);
  const cls = common[0] || 'Y';
  return execute(`SS2${cls}1`, session);
}

test('Flujo completo crea PNR con localizador de 6 caracteres', () => {
  const s = createSession({ contextDate: REF });
  sellFirst(s, 'BUEMDZ');
  execute('NM1GOMEZ/JUAN MR', s);
  execute('NM1PEREZ/ANA MRS', s);
  const et = execute('ET', s);
  assert(!et.isError, 'ET no debe fallar: ' + et.lines.join(' | '));
  const loc = et.lines[0].split('-').pop().trim();
  assertEqual(loc.length, 6, 'localizador de 6 chars');
  assertEqual(s.pnrDb.size, 1, 'PNR guardado en la base');
  assert(s.workPnr === null, 'el área de trabajo se limpia tras ET');
});

test('ET sin nombre da NEED NAME', () => {
  const s = createSession({ contextDate: REF });
  sellFirst(s, 'BUEMDZ');
  const r = execute('ET', s);
  assert(r.isError);
  assert(r.errorCode.includes('NEED NAME'));
});

test('ET sin segmento da NEED ITINERARY', () => {
  const s = createSession({ contextDate: REF });
  execute('NM1GOMEZ/JUAN MR', s);
  const r = execute('ET', s);
  assert(r.isError);
  assert(r.errorCode.includes('NEED ITINERARY'));
});

test('RT por localizador recupera el PNR', () => {
  const s = createSession({ contextDate: REF });
  sellFirst(s, 'BUEMDZ');
  execute('NM1GOMEZ/JUAN MR', s);
  const et = execute('ET', s);
  const loc = et.lines[0].split('-').pop().trim();
  const rt = execute('RT' + loc, s);
  assert(!rt.isError, rt.lines.join(' | '));
  assert(rt.lines.join('\n').includes('GOMEZ'), 'muestra al pasajero');
});

test('RT/APELLIDO busca por apellido', () => {
  const s = createSession({ contextDate: REF });
  sellFirst(s, 'BUEMDZ');
  execute('NM1FERNANDEZ/LUIS MR', s);
  execute('ET', s);
  const rt = execute('RT/FERNANDEZ', s);
  assert(!rt.isError, rt.lines.join(' | '));
  assert(rt.lines.join('\n').includes('FERNANDEZ'));
});

test('IG descarta el trabajo en curso', () => {
  const s = createSession({ contextDate: REF });
  sellFirst(s, 'BUEMDZ');
  execute('NM1GOMEZ/JUAN MR', s);
  execute('IG', s);
  assert(s.workPnr === null, 'workPnr limpio tras IG');
  assert(s.lastAvailability === null, 'disponibilidad limpia tras IG');
});
