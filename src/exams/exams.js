// src/exams/exams.js
// Definición de los 5 parciales simulados. Cada examen tiene objetivos y una
// secuencia de pasos; cada paso valida el estado de la sesión tras un comando.
// Algunos exámenes precargan PNRs con setup() para practicar recuperación y
// cancelación.

import { availIs, hasSegment } from './evaluator.js';
import { generateAvailability } from '../generator/flights.js';
import { segmentFromAvailability } from '../core/pnr.js';
import { generateLocator } from '../generator/pnr-generator.js';

const EXAM_DATE = new Date(Date.UTC(2026, 5, 20)); // 20JUN2026

/** Crea un PNR ida y vuelta y lo guarda en la base (para exámenes de gestión). */
function seedRoundTripPnr(session, surname) {
  const out = generateAvailability(EXAM_DATE, 'BUE', 'MDZ').options[0];
  const ret = generateAvailability(EXAM_DATE, 'MDZ', 'BUE').options[0];
  const segs = [
    ...out.segments.map((s) => segmentFromAvailability(s, 'Y', 1, 'HK')),
    ...ret.segments.map((s) => segmentFromAvailability(s, 'Y', 1, 'HK')),
  ];
  const locator = generateLocator('seed-' + surname);
  const pnr = {
    locator,
    passengers: [{ surname, firstName: 'CARLOS', title: 'MR' }],
    segments: segs,
    receivedFrom: 'EXAM',
    createdAt: Date.now(),
  };
  session.pnrDb.set(locator, pnr);
  return { locator, surname };
}

export const EXAMS = [
  // -------------------------------------------------------------------------
  {
    id: 'EX1',
    title: 'Reserva ida y vuelta para 2 pasajeros',
    level: 'Básico',
    description: 'Reservá un vuelo ida y vuelta BUE-MDZ para 2 pasajeros y finalizá la transacción.',
    objectives: [
      'Consultar disponibilidad de ida y de vuelta',
      'Vender 2 asientos en cada tramo',
      'Cargar 2 pasajeros y finalizar (ET)',
    ],
    steps: [
      {
        id: 's1',
        instruction: 'Mostrá disponibilidad de IDA: BUE → MDZ para el 20JUN.',
        hint: 'AD20JUNBUEMDZ',
        check: (s, r) => r.id === 'AD' && availIs(s, ['BUE'], ['MDZ']),
      },
      {
        id: 's2',
        instruction: 'Vendé 2 asientos en una clase disponible de la ida.',
        hint: 'SS2Y1  (asientos + clase + línea)',
        check: (s) => hasSegment(s, ['BUE'], ['MDZ'], 2),
      },
      {
        id: 's3',
        instruction: 'Mostrá disponibilidad de VUELTA: MDZ → BUE.',
        hint: 'AD20JUNMDZBUE',
        check: (s, r) => r.id === 'AD' && availIs(s, ['MDZ'], ['BUE']),
      },
      {
        id: 's4',
        instruction: 'Vendé 2 asientos en la vuelta.',
        hint: 'SS2Y1',
        check: (s) => hasSegment(s, ['MDZ'], ['BUE'], 2),
      },
      {
        id: 's5',
        instruction: 'Cargá los 2 pasajeros.',
        hint: 'NM1GOMEZ/JUAN MR  y  NM1PEREZ/ANA MRS',
        check: (s) => !!s.workPnr && s.workPnr.passengers.length >= 2,
      },
      {
        id: 's6',
        instruction: 'Finalizá la transacción para generar el localizador.',
        hint: 'ET',
        check: (s, r) => r.id === 'ET' && !r.isError && !!s.displayedPnr && !!s.displayedPnr.locator,
      },
    ],
  },

  // -------------------------------------------------------------------------
  {
    id: 'EX2',
    title: 'Disponibilidad filtrada por aerolínea',
    level: 'Básico',
    description: 'Mostrá la disponibilidad BUE-MAD operada solamente por Aerolíneas Argentinas.',
    objectives: ['Aplicar un filtro de aerolínea en la disponibilidad'],
    steps: [
      {
        id: 's1',
        instruction: 'Mostrá disponibilidad BUE → MAD del 20JUN sólo con Aerolíneas Argentinas (AR).',
        hint: 'AD20JUNBUEMAD/AAR',
        check: (s, r) =>
          r.id === 'AD' &&
          !r.isError &&
          !!s.lastAvailability &&
          s.lastAvailability.options.length > 0 &&
          s.lastAvailability.options.every((o) => o.segments[0].airline === 'AR'),
      },
    ],
  },

  // -------------------------------------------------------------------------
  {
    id: 'EX3',
    title: 'Cancelar un segmento específico',
    level: 'Intermedio',
    description: 'Recuperá un PNR existente por apellido y cancelá su segundo segmento.',
    objectives: ['Recuperar PNR por apellido (RT/)', 'Cancelar un segmento puntual (XE)'],
    setup: (session) => seedRoundTripPnr(session, 'MARTINEZ'),
    steps: [
      {
        id: 's1',
        instruction: 'Recuperá el PNR del pasajero MARTINEZ.',
        hint: 'RT/MARTINEZ',
        check: (s) => !!s.displayedPnr && s.displayedPnr.passengers.some((p) => p.surname === 'MARTINEZ'),
      },
      {
        id: 's2',
        instruction: 'Cancelá el SEGUNDO segmento del itinerario.',
        hint: 'XE2',
        check: (s, r) => r.id === 'XE' && !r.isError && !!s.displayedPnr && s.displayedPnr.segments.length === 1,
      },
    ],
  },

  // -------------------------------------------------------------------------
  {
    id: 'EX4',
    title: 'Recuperar PNR por apellido',
    level: 'Básico',
    description: 'Localizá un PNR existente buscando por el apellido del pasajero.',
    objectives: ['Buscar un PNR con RT/APELLIDO'],
    setup: (session) => seedRoundTripPnr(session, 'SOSA'),
    steps: [
      {
        id: 's1',
        instruction: 'Recuperá el PNR del pasajero SOSA.',
        hint: 'RT/SOSA',
        check: (s) => !!s.displayedPnr && s.displayedPnr.passengers.some((p) => p.surname === 'SOSA'),
      },
    ],
  },

  // -------------------------------------------------------------------------
  {
    id: 'EX5',
    title: 'Reserva con conexión',
    level: 'Avanzado',
    description: 'Armá una reserva con conexión (1 escala) y finalizá la transacción.',
    objectives: ['Identificar una opción con escala', 'Venderla y crear el PNR'],
    steps: [
      {
        id: 's1',
        instruction: 'Mostrá disponibilidad USH → MAD del 20JUN (ruta con escala).',
        hint: 'AD20JUNUSHMAD',
        check: (s, r) =>
          r.id === 'AD' && !!s.lastAvailability && s.lastAvailability.options.some((o) => o.type === 'connection'),
      },
      {
        id: 's2',
        instruction: 'Vendé una opción con conexión (se cargarán 2 segmentos).',
        hint: 'SS1Y<linea de una conexión>',
        check: (s) => {
          const w = s.workPnr;
          if (!w || w.segments.length < 2) return false;
          // Dos segmentos que conectan por un hub común.
          return w.segments.some((a, i) => w.segments[i + 1] && a.to === w.segments[i + 1].from);
        },
      },
      {
        id: 's3',
        instruction: 'Cargá un pasajero.',
        hint: 'NM1LOPEZ/MARIA MRS',
        check: (s) => !!s.workPnr && s.workPnr.passengers.length >= 1,
      },
      {
        id: 's4',
        instruction: 'Finalizá la transacción.',
        hint: 'ET',
        check: (s, r) => r.id === 'ET' && !r.isError && !!s.displayedPnr && !!s.displayedPnr.locator,
      },
    ],
  },
];

export function getExam(id) {
  return EXAMS.find((e) => e.id === id) || null;
}
