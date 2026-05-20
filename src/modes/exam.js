// src/modes/exam.js
// Modo Examen: lista de parciales y, al elegir uno, una terminal evaluada con
// panel de objetivos/pasos, puntaje en vivo y feedback al finalizar.
// Usa una sesión AISLADA (en memoria) para no contaminar los PNR de práctica.

import { el, clear } from '../ui/dom.js';
import { Terminal } from '../ui/terminal.js';
import { EXAMS } from '../exams/exams.js';
import { ExamRun } from '../exams/evaluator.js';
import { createSession } from '../core/session.js';
import { recordExam, getStats } from '../storage/stats.js';

const EXAM_CONTEXT_DATE = new Date(Date.UTC(2026, 5, 20));

export function renderExam(outlet, ctx) {
  showList();

  function showList() {
    clear(outlet);
    const stats = getStats();
    outlet.append(
      el('div', { class: 'view-header' }, [
        el('h1', { text: 'Modo examen' }),
        el('p', { class: 'muted', text: 'Parciales evaluados con corrección automática paso a paso.' }),
      ])
    );

    const grid = el('div', { class: 'exam-grid' });
    for (const exam of EXAMS) {
      const st = stats.exams[exam.id];
      const badge = st && st.passed
        ? el('span', { class: 'badge badge-ok', text: `APROBADO ${st.bestScore}%` })
        : st
          ? el('span', { class: 'badge badge-warn', text: `MEJOR ${st.bestScore}%` })
          : el('span', { class: 'badge', text: 'PENDIENTE' });

      const card = el('div', { class: 'exam-card' }, [
        el('div', { class: 'exam-card-top' }, [
          el('span', { class: 'exam-level', text: exam.level }),
          badge,
        ]),
        el('h3', { text: exam.title }),
        el('p', { class: 'muted', text: exam.description }),
        el('button', { class: 'btn', onClick: () => startExam(exam) }, 'Iniciar parcial'),
      ]);
      grid.append(card);
    }
    outlet.append(grid);
  }

  function startExam(exam) {
    clear(outlet);
    const session = createSession({ contextDate: EXAM_CONTEXT_DATE });
    const run = new ExamRun(exam, session);

    const layout = el('div', { class: 'exam-layout' });
    const panel = el('aside', { class: 'exam-panel' });
    const termCol = el('div', { class: 'exam-term-col' });
    const termWrap = el('div', { class: 'terminal-wrap' });
    termCol.append(termWrap);
    layout.append(panel, termCol);

    outlet.append(
      el('div', { class: 'view-header' }, [
        el('button', { class: 'btn btn-ghost', onClick: showList }, '← Volver a parciales'),
        el('h1', { text: exam.title }),
      ]),
      layout
    );

    const term = new Terminal(termWrap, {
      session,
      onResult: (result) => {
        const before = run.stepIndex;
        run.onResult(result);
        if (run.stepIndex !== before) renderPanel();
        if (run.finished) finish();
      },
    });
    term.print(
      ['** PARCIAL EN CURSO **', exam.description, '', 'Seguí los pasos del panel. Escribí HELP si necesitás ayuda.'],
      'system'
    );
    term.focus();

    let finished = false;
    renderPanel();

    function renderPanel() {
      clear(panel);
      panel.append(
        el('h2', { text: 'Objetivos' }),
        el('ul', { class: 'objectives' }, exam.objectives.map((o) => el('li', { text: o })))
      );
      panel.append(el('h2', { text: 'Pasos' }));
      const ol = el('ol', { class: 'steps' });
      exam.steps.forEach((step, i) => {
        let cls = 'step';
        if (i < run.stepIndex) cls += ' step-done';
        else if (i === run.stepIndex) cls += ' step-current';
        const li = el('li', { class: cls }, [
          el('div', { class: 'step-instr', text: step.instruction }),
          i === run.stepIndex ? el('div', { class: 'step-hint', text: 'Pista: ' + step.hint }) : null,
        ]);
        ol.append(li);
      });
      panel.append(ol);
      panel.append(
        el('div', { class: 'exam-score' }, [
          el('span', { text: `Puntaje: ${run.score()}%` }),
          el('span', { text: `Errores: ${run.errors}` }),
        ])
      );
    }

    function finish() {
      if (finished) return;
      finished = true;
      const passed = run.passed();
      const score = run.score();
      recordExam(exam.id, {
        passed,
        score,
        elapsedMs: run.elapsedMs(),
        stepsCompleted: run.completedSteps.length,
      });
      term.print(
        [
          '',
          '====================================',
          passed ? '  PARCIAL APROBADO' : '  PARCIAL NO APROBADO',
          `  Puntaje: ${score}%   Errores: ${run.errors}   Tiempo: ${Math.round(run.elapsedMs() / 1000)}s`,
          '====================================',
        ],
        passed ? 'output' : 'error'
      );
      renderPanel();
      panel.append(
        el('button', { class: 'btn', onClick: showList }, 'Elegir otro parcial'),
        el('button', { class: 'btn btn-ghost', onClick: () => startExam(exam) }, 'Reintentar')
      );
    }
  }
}
