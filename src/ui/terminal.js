// src/ui/terminal.js
// Widget de terminal interactiva. Renderiza un área de salida con scroll y una
// línea de entrada con prompt. Gestiona historial (flechas), limpieza de
// pantalla, autoscroll y una breve "simulación de carga" para disponibilidades.
//
// No conoce la lógica de comandos: delega en el ejecutor y notifica cada
// resultado vía onResult, de modo que distintos modos (práctica, examen,
// tutorial) reutilicen el mismo componente.

import { execute } from '../engine/executor.js';

export class Terminal {
  /**
   * @param {HTMLElement} container
   * @param {object} opts
   * @param {object} opts.session sesión GDS
   * @param {(result, session)=>void} [opts.onResult] callback tras cada comando
   * @param {string} [opts.prompt]
   */
  constructor(container, opts = {}) {
    this.container = container;
    this.session = opts.session;
    this.onResult = opts.onResult || (() => {});
    this.prompt = opts.prompt || '>';
    this.history = [];
    this.historyIdx = -1;
    this._build();
  }

  _build() {
    this.container.classList.add('terminal');
    this.output = document.createElement('div');
    this.output.className = 'terminal-output';
    this.output.setAttribute('role', 'log');
    this.output.setAttribute('aria-live', 'polite');

    const inputRow = document.createElement('div');
    inputRow.className = 'terminal-input-row';

    this.promptEl = document.createElement('span');
    this.promptEl.className = 'terminal-prompt';
    this.promptEl.textContent = this.prompt;

    this.input = document.createElement('input');
    this.input.className = 'terminal-input';
    this.input.type = 'text';
    this.input.autocomplete = 'off';
    this.input.autocapitalize = 'characters';
    this.input.spellcheck = false;
    this.input.setAttribute('aria-label', 'Entrada de comando GDS');

    inputRow.append(this.promptEl, this.input);
    this.container.append(this.output, inputRow);

    this.input.addEventListener('keydown', (e) => this._onKey(e));
    this.container.addEventListener('click', () => this.focus());
  }

  focus() {
    this.input.focus();
  }

  _onKey(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      const raw = this.input.value;
      this.input.value = '';
      this.run(raw);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this._historyNav(-1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      this._historyNav(1);
    }
  }

  _historyNav(dir) {
    if (!this.history.length) return;
    if (this.historyIdx === -1) this.historyIdx = this.history.length;
    this.historyIdx = Math.max(0, Math.min(this.history.length, this.historyIdx + dir));
    this.input.value = this.history[this.historyIdx] || '';
    // Cursor al final
    requestAnimationFrame(() => {
      const v = this.input.value;
      this.input.setSelectionRange(v.length, v.length);
    });
  }

  /** Imprime líneas con una clase de estilo (output|error|echo|system). */
  print(lines, kind = 'output') {
    const arr = Array.isArray(lines) ? lines : [lines];
    const block = document.createElement('div');
    block.className = `term-block term-${kind}`;
    for (const line of arr) {
      const div = document.createElement('div');
      div.className = 'term-line';
      div.textContent = line === '' ? ' ' : line; // textContent evita XSS
      block.appendChild(div);
    }
    this.output.appendChild(block);
    this._scroll();
  }

  _scroll() {
    this.output.scrollTop = this.output.scrollHeight;
  }

  clear() {
    this.output.innerHTML = '';
  }

  /** Ejecuta una entrada del usuario (async por la simulación de carga). */
  async run(raw) {
    const trimmed = String(raw).trim();
    if (trimmed === '') return;

    this.print(`${this.prompt} ${trimmed}`, 'echo');
    this.history.push(trimmed);
    this.historyIdx = -1;

    // Comando local de UI: limpiar pantalla.
    if (/^(CLS|CLEAR)$/i.test(trimmed)) {
      this.clear();
      return;
    }

    // Simulación de carga sólo para consultas de disponibilidad.
    const isAvail = /^(AD|AN)/i.test(trimmed);
    if (isAvail && this.session.config && this.session.config.delay) {
      await this._loading();
    }

    const result = execute(trimmed, this.session);
    this.print(result.lines.length ? result.lines : ['OK'], result.isError ? 'error' : 'output');
    try {
      this.onResult(result, this.session);
    } catch (e) {
      console.error('onResult error', e);
    }
  }

  _loading() {
    return new Promise((resolve) => {
      const block = document.createElement('div');
      block.className = 'term-block term-system';
      const line = document.createElement('div');
      line.className = 'term-line term-loading';
      line.textContent = 'BUSCANDO DISPONIBILIDAD';
      block.appendChild(line);
      this.output.appendChild(block);
      this._scroll();
      let dots = 0;
      const iv = setInterval(() => {
        dots = (dots + 1) % 4;
        line.textContent = 'BUSCANDO DISPONIBILIDAD' + '.'.repeat(dots);
      }, 90);
      setTimeout(() => {
        clearInterval(iv);
        block.remove();
        resolve();
      }, 420);
    });
  }
}
