// src/modes/tutorial.js
// Modo Tutorial: lecciones guiadas con explicación, ejemplos y una terminal
// embebida para practicar el comando sugerido de cada lección.

import { el, clear } from '../ui/dom.js';
import { Terminal } from '../ui/terminal.js';
import { TUTORIALS } from '../tutorials/tutorials.js';

export function renderTutorial(outlet, ctx) {
  let activeId = TUTORIALS[0].id;

  const layout = el('div', { class: 'tutorial-layout' });
  const nav = el('aside', { class: 'tutorial-nav' });
  const content = el('div', { class: 'tutorial-content' });
  layout.append(nav, content);

  outlet.append(
    el('div', { class: 'view-header' }, [
      el('h1', { text: 'Tutorial guiado' }),
      el('p', { class: 'muted', text: 'Aprendé el GDS paso a paso y practicá cada concepto en el momento.' }),
    ]),
    layout
  );

  renderNav();
  renderLesson();

  function renderNav() {
    clear(nav);
    for (const t of TUTORIALS) {
      nav.append(
        el(
          'button',
          {
            class: 'tutorial-link' + (t.id === activeId ? ' active' : ''),
            onClick: () => {
              activeId = t.id;
              renderNav();
              renderLesson();
            },
          },
          t.title
        )
      );
    }
  }

  function renderLesson() {
    clear(content);
    const lesson = TUTORIALS.find((t) => t.id === activeId);
    content.append(el('h2', { text: lesson.title }));

    const pre = el('pre', { class: 'lesson-body' });
    pre.textContent = lesson.body.join('\n');
    content.append(pre);

    const termWrap = el('div', { class: 'terminal-wrap terminal-sm' });
    const term = new Terminal(termWrap, { session: ctx.session, onResult: ctx.onResult });

    content.append(
      el('div', { class: 'lesson-example' }, [
        el('span', { class: 'muted', text: 'Probalo: ' }),
        el('code', { text: lesson.example }),
        el('button', { class: 'btn btn-sm', onClick: () => term.run(lesson.example) }, 'Ejecutar ejemplo'),
      ])
    );

    content.append(termWrap);
    term.print(['Terminal de práctica del tutorial. Escribí el ejemplo o el tuyo.'], 'system');
  }
}
