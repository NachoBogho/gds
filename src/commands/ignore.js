// src/commands/ignore.js
// Comandos IG / IR: ignoran (descartan) el trabajo en curso sin guardar.
// Equivale a limpiar el área de transacción del GDS.

import { ignoreWork } from '../core/session.js';

export default {
  id: 'IG',
  names: ['IG', 'IR'],
  help: 'IG / IR - Ignorar y descartar el trabajo no guardado del área actual.',

  match(norm) {
    return norm === 'IG' || norm === 'IR';
  },

  parse() {
    return {};
  },

  execute(_parsed, session) {
    ignoreWork(session);
    return {};
  },

  format() {
    return ['IGNORED'];
  },
};
