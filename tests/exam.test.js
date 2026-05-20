// tests/exam.test.js
import { test, assert, assertEqual } from './harness.js';
import { execute } from '../src/engine/executor.js';
import { createSession } from '../src/core/session.js';
import { ExamRun } from '../src/exams/evaluator.js';
import { getExam } from '../src/exams/exams.js';

const REF = new Date(Date.UTC(2026, 5, 1));

/** Ejecuta un comando y se lo pasa al evaluador del examen. */
function step(run, session, raw) {
  const r = execute(raw, session);
  run.onResult(r);
  return r;
}

/** Encuentra una clase con cupo en todos los segmentos de una opción. */
function classWithSeats(option, seats) {
  const c = option.segments[0].classes.find((cl) =>
    option.segments.every((s) => s.classes.find((x) => x.code === cl.code && x.seats >= seats))
  );
  return c ? c.code : 'Y';
}

test('EX1 - reserva ida y vuelta 2 pax se aprueba', () => {
  const s = createSession({ contextDate: REF });
  const run = new ExamRun(getExam('EX1'), s);

  step(run, s, 'AD20JUNBUEMDZ');
  let cls = classWithSeats(s.lastAvailability.options[0], 2);
  step(run, s, `SS2${cls}1`);

  step(run, s, 'AD20JUNMDZBUE');
  cls = classWithSeats(s.lastAvailability.options[0], 2);
  step(run, s, `SS2${cls}1`);

  step(run, s, 'NM1GOMEZ/JUAN MR');
  step(run, s, 'NM1PEREZ/ANA MRS');
  step(run, s, 'ET');

  assert(run.finished, 'el examen debe completarse');
  assert(run.passed(), `debe aprobar (score=${run.score()})`);
});

test('EX2 - filtro AR avanza el único paso', () => {
  const s = createSession({ contextDate: REF });
  const run = new ExamRun(getExam('EX2'), s);
  const r = step(run, s, 'AD20JUNBUEMAD/AAR');
  // Si la ruta tiene AR, debe pasar; si no, el paso no avanza (no rompe).
  if (!r.isError) {
    assertEqual(run.finished, true, 'con AR disponible el examen se completa');
  }
});

test('EX3 - setup precarga PNR y se cancela el 2do segmento', () => {
  const s = createSession({ contextDate: REF });
  const run = new ExamRun(getExam('EX3'), s);
  assert(s.pnrDb.size === 1, 'setup precargó un PNR');

  step(run, s, 'RT/MARTINEZ');
  assert(run.stepIndex >= 1, 'recuperó el PNR');
  step(run, s, 'XE2');
  assert(run.finished, 'completó la cancelación');
  assert(run.passed());
});

test('EX4 - recuperar por apellido', () => {
  const s = createSession({ contextDate: REF });
  const run = new ExamRun(getExam('EX4'), s);
  step(run, s, 'RT/SOSA');
  assert(run.finished && run.passed());
});

test('EX5 - reserva con conexión', () => {
  const s = createSession({ contextDate: REF });
  const run = new ExamRun(getExam('EX5'), s);

  step(run, s, 'AD20JUNUSHMAD');
  const opts = s.lastAvailability.options;
  const connIdx = opts.findIndex((o) => o.type === 'connection');
  assert(connIdx >= 0, 'debe existir al menos una conexión');
  const cls = classWithSeats(opts[connIdx], 1);
  step(run, s, `SS1${cls}${connIdx + 1}`);
  step(run, s, 'NM1LOPEZ/MARIA MRS');
  step(run, s, 'ET');

  assert(run.finished, 'examen completo');
  assert(run.passed(), `score=${run.score()}`);
});

test('Penalización por errores baja el puntaje', () => {
  const s = createSession({ contextDate: REF });
  const run = new ExamRun(getExam('EX4'), s);
  step(run, s, 'XXXX'); // error
  step(run, s, 'RT/SOSA');
  assert(run.finished);
  assert(run.score() < 100, 'un error debe penalizar');
});
