// tests/cancel.test.js
import { test, assert, assertEqual } from './harness.js';
import { execute } from '../src/engine/executor.js';
import { createSession } from '../src/core/session.js';

const REF = new Date(Date.UTC(2026, 5, 1));

function sell(session, route, seats = 1) {
  execute(`AD20JUN${route}`, session);
  const opt = session.lastAvailability.options[0];
  const cls = opt.segments[0].classes.find((c) =>
    opt.segments.every((s) => s.classes.find((x) => x.code === c.code && x.seats >= seats))
  );
  execute(`SS${seats}${(cls && cls.code) || 'Y'}1`, session);
}

test('XE cancela un segmento del PNR en construcción', () => {
  const s = createSession({ contextDate: REF });
  sell(s, 'BUEMDZ');
  sell(s, 'MDZBUE');
  const before = s.workPnr.segments.length;
  assert(before >= 2, 'debe haber al menos 2 segmentos');
  const r = execute('XE1', s);
  assert(!r.isError, r.lines.join(' | '));
  assertEqual(s.workPnr.segments.length, before - 1, 'se eliminó un segmento');
});

test('XE con línea inexistente da INVALID LINE NUMBER', () => {
  const s = createSession({ contextDate: REF });
  sell(s, 'BUEMDZ');
  const r = execute('XE99', s);
  assert(r.isError);
  assertEqual(r.errorCode, 'INVALID LINE NUMBER');
});

test('XE sin PNR da NO PNR IN AREA', () => {
  const s = createSession({ contextDate: REF });
  const r = execute('XE1', s);
  assert(r.isError);
  assertEqual(r.errorCode, 'NO PNR IN AREA');
});

test('XE sobre PNR guardado actualiza la base', () => {
  const s = createSession({ contextDate: REF });
  sell(s, 'BUEMDZ');
  sell(s, 'MDZBUE');
  execute('NM1GOMEZ/JUAN MR', s);
  const et = execute('ET', s);
  const loc = et.lines[0].split('-').pop().trim();
  execute('RT' + loc, s);
  const before = s.pnrDb.get(loc).segments.length;
  execute('XE1', s);
  assertEqual(s.pnrDb.get(loc).segments.length, before - 1, 'la base refleja la cancelación');
});
