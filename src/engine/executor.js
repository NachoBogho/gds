// src/engine/executor.js
// Orquesta el ciclo de vida de un comando: normaliza la entrada, busca el
// comando, y ejecuta el pipeline parse -> validate -> execute -> format.
// Devuelve siempre un objeto resultado uniforme (nunca lanza hacia afuera),
// para que la UI sólo tenga que imprimir líneas.

import { normalizeEntry } from '../utils/format.js';
import { GdsError, ERR } from './errors.js';
import { COMMANDS, findCommand } from '../commands/registry.js';

/**
 * Ejecuta una entrada de comando contra una sesión.
 * @param {string} raw entrada cruda del usuario
 * @param {object} session estado de la sesión (ver core/session.js)
 * @returns {{raw, norm, id, lines:string[], isError:boolean, errorCode:?string}}
 */
export function execute(raw, session) {
  const norm = normalizeEntry(raw);
  const ctx = { commands: COMMANDS };

  if (norm === '') {
    return { raw, norm, id: null, lines: [], isError: false, errorCode: null };
  }

  const cmd = findCommand(norm);
  if (!cmd) {
    return {
      raw,
      norm,
      id: null,
      lines: [ERR.INVALID_ENTRY],
      isError: true,
      errorCode: ERR.INVALID_ENTRY,
    };
  }

  try {
    const parsed = cmd.parse ? cmd.parse(norm) : {};
    if (cmd.validate) cmd.validate(parsed, session);
    const result = cmd.execute ? cmd.execute(parsed, session, ctx) : {};
    const lines = cmd.format ? cmd.format(result, parsed, session) : [];
    return { raw, norm, id: cmd.id, lines, isError: false, errorCode: null };
  } catch (err) {
    if (err instanceof GdsError) {
      return { raw, norm, id: cmd.id, lines: err.lines(), isError: true, errorCode: err.code };
    }
    // Error inesperado: lo reportamos sin tumbar la terminal.
    return {
      raw,
      norm,
      id: cmd.id,
      lines: ['SYSTEM ERROR', String(err && err.message ? err.message : err)],
      isError: true,
      errorCode: 'SYSTEM ERROR',
    };
  }
}
