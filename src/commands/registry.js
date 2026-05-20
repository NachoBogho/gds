// src/commands/registry.js
// Registro central de comandos. Para agregar un comando nuevo basta con
// importarlo y sumarlo a la lista: el ejecutor lo descubre automáticamente.

import availability from './availability.js';
import sell from './sell.js';
import sellDirect from './sell-direct.js';
import pnrCommands from './pnr.js';
import elementCommands from './elements.js';
import itinerary from './itinerary.js';
import fareCommands from './fares.js';
import timetable from './timetable.js';
import ignore from './ignore.js';
import encodeCommands from './encode.js';
import help from './help.js';

// Aplana comandos individuales y grupos (arrays) en una sola lista.
export const COMMANDS = [
  availability,
  timetable,
  sell,
  sellDirect,
  ...pnrCommands,
  ...elementCommands,
  itinerary,
  ...fareCommands,
  ...encodeCommands,
  ignore,
  help,
];

/** Encuentra el primer comando cuyo match() acepta la entrada normalizada. */
export function findCommand(norm) {
  return COMMANDS.find((c) => c.match(norm)) || null;
}
