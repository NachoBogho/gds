// src/modes/practice.js
// Modo Práctica libre: terminal GDS sin restricciones sobre la sesión real.

import { Terminal } from '../ui/terminal.js';
import { el } from '../ui/dom.js';

export function renderPractice(outlet, ctx) {
  outlet.append(
    el('div', { class: 'view-header' }, [
      el('h1', { text: 'Práctica libre' }),
      el('p', {
        class: 'muted',
        text: 'Terminal GDS real. Reservá, cancelá, recuperá PNR y probá filtros sin límites. Escribí HELP para ver los comandos.',
      }),
    ])
  );

  const termWrap = el('div', { class: 'terminal-wrap' });
  outlet.append(termWrap);

  const term = new Terminal(termWrap, {
    session: ctx.session,
    history: ctx.history,
    onResult: ctx.onResult,
  });
  term.print(ctx.banner(), 'system');
  term.focus();
}
