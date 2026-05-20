// tests/commands-extra.test.js
// Cobertura de los comandos agregados: contactos, ticketing, remarks, SSR,
// venta directa, cancelación de itinerario y tarifas.
import { test, assert, assertEqual } from './harness.js';
import { execute } from '../src/engine/executor.js';
import { createSession } from '../src/core/session.js';

const REF = new Date(Date.UTC(2026, 5, 1));
const s = () => createSession({ contextDate: REF });

test('AP / APM / APE cargan contactos con su tipo', () => {
  const session = s();
  execute('AP 011-4555-1234', session);
  execute('APM 11-5555-0000', session);
  execute('APE ALUMNO@MAIL.COM', session);
  const c = session.workPnr.contacts;
  assertEqual(c.length, 3);
  assertEqual(c[0].type, 'P');
  assertEqual(c[1].type, 'M');
  assertEqual(c[2].type, 'E');
});

test('APE inválido (sin @) da FORMAT ERROR', () => {
  const r = execute('APE noesunmail', s());
  assert(r.isError);
  assertEqual(r.errorCode, 'FORMAT ERROR');
});

test('TKOK y TKTL/fecha configuran ticketing', () => {
  const a = s();
  execute('TKOK', a);
  assertEqual(a.workPnr.ticketing.type, 'OK');

  const b = s();
  execute('TKTL/25JUN', b);
  assertEqual(b.workPnr.ticketing.type, 'TL');
  assert(b.workPnr.ticketing.limit instanceof Date);
});

test('RM agrega un remark', () => {
  const session = s();
  execute('RM PASAJERO FRECUENTE', session);
  assertEqual(session.workPnr.remarks[0], 'PASAJERO FRECUENTE');
});

test('SR agrega SSR; /P sin pasajero falla', () => {
  const session = s();
  execute('SRVGML', session);
  assertEqual(session.workPnr.ssrs[0].code, 'VGML');
  const r = execute('SRWCHR/P3', session);
  assert(r.isError, 'no hay pasajero P3');
});

test('Venta directa SS por vuelo agrega segmento', () => {
  const session = s();
  const r = execute('SSAR1234Y20JUNEZEMAD', session);
  assert(!r.isError, r.lines.join(' | '));
  assertEqual(session.workPnr.segments.length, 1);
  const seg = session.workPnr.segments[0];
  assertEqual(seg.airline, 'AR');
  assertEqual(seg.flightNumber, 1234);
  assertEqual(seg.class, 'Y');
  assertEqual(seg.from, 'EZE');
  assertEqual(seg.to, 'MAD');
});

test('Venta directa con aerolínea desconocida falla', () => {
  const r = execute('SSZZ1234Y20JUNEZEMAD', s());
  assert(r.isError);
});

test('XI cancela todo el itinerario', () => {
  const session = s();
  execute('SSAR1234Y20JUNEZEMAD', session);
  execute('SSIB6841Y27JUNMADEZE', session);
  assertEqual(session.workPnr.segments.length, 2);
  const r = execute('XI', session);
  assert(!r.isError, r.lines.join(' | '));
  assertEqual(session.workPnr.segments.length, 0);
});

test('FQD muestra tarifas por clase', () => {
  const r = execute('FQDBUEMAD', s());
  assert(!r.isError, r.lines.join(' | '));
  const txt = r.lines.join('\n');
  assert(/\bY\b/.test(txt) && /\bJ\b/.test(txt), 'incluye clases');
  // Business (J) debe costar más que económica baja (T)
  const fareOf = (cls) => {
    const line = r.lines.find((l) => l.trim().startsWith(cls + ' '));
    return parseInt(line.trim().split(/\s+/)[1], 10);
  };
  assert(fareOf('J') > fareOf('T'), 'J > T');
});

test('FXP tarifa el PNR y TQT lo muestra', () => {
  const session = s();
  execute('SSAR1234Y20JUNEZEMAD', session);
  execute('NM1GOMEZ/JUAN MR', session);
  const fxp = execute('FXP', session);
  assert(!fxp.isError, fxp.lines.join(' | '));
  assert(session.workPnr.tst && session.workPnr.tst.total > 0, 'TST creado');
  const tqt = execute('TQT', session);
  assert(!tqt.isError);
  assert(tqt.lines.join('\n').includes('TOTAL'));
});

test('FXP sin segmentos da error', () => {
  const r = execute('FXP', s());
  assert(r.isError);
});

test('TN devuelve horarios', () => {
  const r = execute('TN20JUNBUEMAD', s());
  assert(!r.isError, r.lines.join(' | '));
  assert(r.lines[0].includes('HORARIOS'));
  assert(r.lines.length > 1);
});

test('PNR completo con elementos sobrevive a ET y RT', () => {
  const session = s();
  execute('SSAR1234Y20JUNEZEMAD', session);
  execute('NM1GOMEZ/JUAN MR', session);
  execute('APE ALU@MAIL.COM', session);
  execute('TKOK', session);
  execute('RM VIP', session);
  const et = execute('ET', session);
  const loc = et.lines[0].split('-').pop().trim();
  const rt = execute('RT' + loc, session);
  const txt = rt.lines.join('\n');
  assert(txt.includes('APE ALU@MAIL.COM'), 'conserva contacto');
  assert(txt.includes('TK OK'), 'conserva ticketing');
  assert(txt.includes('RM VIP'), 'conserva remark');
});

test('HELP incluye los comandos nuevos', () => {
  const txt = execute('HELP', s()).lines.join('\n');
  for (const cmd of ['AP', 'TK', 'RM', 'SR', 'XI', 'FQD', 'FXP', 'TN']) {
    assert(txt.includes(cmd), `HELP debe mencionar ${cmd}`);
  }
});
