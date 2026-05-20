// src/tutorials/tutorials.js
// Contenido del modo tutorial. Cada lección tiene texto explicativo, ejemplos
// y un comando sugerido para practicar en la terminal embebida.

export const TUTORIALS = [
  {
    id: 'T1',
    title: '¿Qué es un GDS?',
    body: [
      'Un GDS (Global Distribution System) es la central de reservas que usan',
      'las agencias de viajes para consultar disponibilidad de vuelos, vender',
      'asientos y administrar reservas (PNR) de múltiples aerolíneas.',
      '',
      'Sistemas reales: Amadeus, Sabre y Galileo. Se operan con comandos cortos',
      'en una terminal de texto. Este simulador reproduce esa experiencia con',
      'fines educativos (datos generados, no comerciales).',
      '',
      'Probá pedir ayuda con el comando HELP para ver todos los comandos.',
    ],
    example: 'HELP',
  },
  {
    id: 'T2',
    title: 'Leer una disponibilidad (AD/AN)',
    body: [
      'El comando AD/AN muestra los vuelos disponibles para una fecha y ruta.',
      'Formato: AD<fecha><origen><destino>   Ej: AD20JUNBUEMAD',
      '',
      'Cada línea numerada es una opción de vuelo. Muestra:',
      '  - Aerolínea + número de vuelo (AR1234)',
      '  - Clases con cupo (Y9 B9 M7 H4 K0)',
      '  - Ruta (AEPMAD), hora de salida y llegada (+1 = llega al día siguiente)',
      '  - Equipo (333 = A330-300)',
      '',
      'Las opciones con una segunda línea indentada y X/HUB son CONEXIONES.',
    ],
    example: 'AD20JUNBUEMAD',
  },
  {
    id: 'T3',
    title: 'Clases tarifarias',
    body: [
      'Las letras son CLASES DE RESERVA. Cada una tiene una tarifa y condiciones.',
      '  - Business: J, C, D',
      '  - Premium: W',
      '  - Economy (de mayor a menor tarifa): Y, B, M, H, K, Q, T',
      '',
      'El número junto a la clase indica asientos disponibles:',
      '  9 = 9 o más lugares     0 = clase cerrada / sin cupo',
      '',
      'Ej: "Y9 B9 M7 H4 K0" -> Y y B abiertas (9+), M con 7, H con 4, K cerrada.',
    ],
    example: 'AD20JUNBUEMDZ',
  },
  {
    id: 'T4',
    title: 'Reservar paso a paso',
    body: [
      'Flujo típico de una reserva:',
      '  1. AD20JUNBUEMDZ      consultar disponibilidad',
      '  2. SS1Y1              vender 1 asiento, clase Y, línea 1',
      '  3. NM1GOMEZ/JUAN MR   agregar el pasajero',
      '  4. ET                 finalizar -> se genera el localizador',
      '',
      'SS<asientos><clase><linea>. Si la opción es una conexión, SS vende ambos',
      'tramos juntos. ET necesita al menos 1 pasajero y 1 segmento.',
    ],
    example: 'AD20JUNBUEMDZ',
  },
  {
    id: 'T5',
    title: 'Recuperar un PNR (RT)',
    body: [
      'Para volver a ver una reserva ya guardada:',
      '  - RT<localizador>   Ej: RTABC123',
      '  - RT/<APELLIDO>     Ej: RT/GOMEZ  (busca por apellido)',
      '  - RT                redisplaya el PNR actual',
      '',
      'Si la búsqueda por apellido encuentra varios, se muestra una lista.',
    ],
    example: 'HE RT',
  },
  {
    id: 'T6',
    title: 'Cancelar segmentos (XE)',
    body: [
      'XE<linea> cancela un segmento del PNR mostrado/en construcción.',
      'Ej: XE2 cancela el segundo segmento del itinerario.',
      '',
      'Recordá: primero recuperá el PNR (RT) para tenerlo en pantalla, luego XE.',
      'Si cancelás sobre un PNR guardado, la base se actualiza automáticamente.',
    ],
    example: 'HE XE',
  },
];

export function getTutorial(id) {
  return TUTORIALS.find((t) => t.id === id) || null;
}
