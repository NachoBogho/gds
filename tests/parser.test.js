// tests/parser.test.js
import { test, assert, assertEqual } from './harness.js';
import { execute } from '../src/engine/executor.js';
import { createSession } from '../src/core/session.js';

const REF = new Date(Date.UTC(2026, 5, 1)); // 01JUN2026 como fecha de contexto

function freshSession() {
  return createSession({ contextDate: REF });
}

test('AD concatenado parsea y devuelve disponibilidad', () => {
  const s = freshSession();
  const r = execute('AD20JUNBUEMAD', s);
  assert(!r.isError, 'no debería ser error: ' + r.lines.join(' | '));
  assert(r.lines.length > 1, 'debe mostrar al menos header + 1 opción');
  assert(s.lastAvailability, 'la sesión guarda la última disponibilidad');
});

test('AD con espacios equivale al concatenado', () => {
  const a = execute('AD 20JUN BUE MAD', freshSession());
  const b = execute('AD20JUNBUEMAD', freshSession());
  assertEqual(a.isError, false);
  assertEqual(a.lines.length, b.lines.length, 'mismo número de líneas');
});

test('AN funciona igual que AD', () => {
  const r = execute('AN20JUNBUEMAD', freshSession());
  assert(!r.isError);
});

test('Fecha inválida da INVALID DATE', () => {
  const r = execute('AD31FEBBUEMAD', freshSession());
  assert(r.isError);
  assertEqual(r.errorCode, 'INVALID DATE');
});

test('Ciudad inexistente da INVALID CITY', () => {
  const r = execute('AD20JUNZZZMAD', freshSession());
  assert(r.isError);
  assert(r.errorCode.startsWith('INVALID CITY'));
});

test('Mismo origen y destino da INVALID CITY PAIR', () => {
  const r = execute('AD20JUNMADMAD', freshSession());
  assert(r.isError);
  assertEqual(r.errorCode, 'INVALID CITY PAIR');
});

test('Filtro de aerolínea /AAR sólo muestra AR', () => {
  const s = freshSession();
  const r = execute('AD20JUNBUEMAD/AAR', s);
  if (!r.isError) {
    for (const opt of s.lastAvailability.options) {
      assertEqual(opt.segments[0].airline, 'AR', 'todas las opciones deben ser AR');
    }
  }
});

test('Comando inexistente da INVALID ENTRY', () => {
  const r = execute('ZZZZ', freshSession());
  assert(r.isError);
  assertEqual(r.errorCode, 'INVALID ENTRY');
});

test('SS sin disponibilidad da NO AVAILABILITY DISPLAYED', () => {
  const r = execute('SS1Y1', freshSession());
  assert(r.isError);
  assertEqual(r.errorCode, 'NO AVAILABILITY DISPLAYED');
});

test('HELP lista comandos', () => {
  const r = execute('HELP', freshSession());
  assert(!r.isError);
  assert(r.lines.join('\n').includes('AD'), 'HELP menciona AD');
});

test('DAC BUE decodifica ciudad', () => {
  const r = execute('DAC BUE', freshSession());
  assert(!r.isError);
  assert(r.lines[0].includes('BUENOS AIRES'));
});

test('DNA AR decodifica aerolínea', () => {
  const r = execute('DNA AR', freshSession());
  assert(!r.isError);
  assert(r.lines[0].includes('AEROLINEAS ARGENTINAS'));
});
