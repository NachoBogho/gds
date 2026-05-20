// src/modes/stats-view.js
// Vista de Estadísticas: progreso del alumno a partir de los datos guardados.

import { el } from '../ui/dom.js';
import { summarize } from '../storage/stats.js';
import { getExam } from '../exams/exams.js';

function stat(label, value) {
  return el('div', { class: 'stat-card' }, [
    el('div', { class: 'stat-value', text: String(value) }),
    el('div', { class: 'stat-label', text: label }),
  ]);
}

export function renderStats(outlet) {
  const s = summarize();

  outlet.append(
    el('div', { class: 'view-header' }, [
      el('h1', { text: 'Estadísticas' }),
      el('p', { class: 'muted', text: 'Tu progreso y tus errores más frecuentes.' }),
    ])
  );

  outlet.append(
    el('div', { class: 'stat-grid' }, [
      stat('Comandos ejecutados', s.totalCommands),
      stat('Tasa de error', s.errorRate + '%'),
      stat('Ejercicios completados', s.exercisesCompleted),
      stat('Parciales rendidos', s.examsTaken),
      stat('Parciales aprobados', s.examsPassed),
      stat('Tiempo prom. parcial', s.avgExamTimeMs ? Math.round(s.avgExamTimeMs / 1000) + 's' : '-'),
    ])
  );

  const cols = el('div', { class: 'stat-cols' });

  // Comandos más usados
  const topCmd = el('div', { class: 'stat-panel' }, [el('h2', { text: 'Comandos más usados' })]);
  if (s.topCommands.length) {
    topCmd.append(
      el('ul', { class: 'bar-list' }, s.topCommands.map(([id, n]) =>
        el('li', {}, [el('span', { class: 'bar-label', text: id }), el('span', { class: 'bar-val', text: String(n) })])
      ))
    );
  } else topCmd.append(el('p', { class: 'muted', text: 'Sin datos todavía.' }));

  // Errores frecuentes
  const topErr = el('div', { class: 'stat-panel' }, [el('h2', { text: 'Errores frecuentes' })]);
  if (s.topErrors.length) {
    topErr.append(
      el('ul', { class: 'bar-list' }, s.topErrors.map(([code, n]) =>
        el('li', {}, [el('span', { class: 'bar-label', text: code }), el('span', { class: 'bar-val', text: String(n) })])
      ))
    );
  } else topErr.append(el('p', { class: 'muted', text: 'Sin errores registrados. ¡Bien!' }));

  cols.append(topCmd, topErr);
  outlet.append(cols);

  // Detalle por parcial
  const examPanel = el('div', { class: 'stat-panel' }, [el('h2', { text: 'Parciales' })]);
  const ids = Object.keys(s.exams);
  if (ids.length) {
    const ul = el('ul', { class: 'exam-progress' });
    for (const id of ids) {
      const e = s.exams[id];
      const exam = getExam(id);
      ul.append(
        el('li', {}, [
          el('span', { text: exam ? exam.title : id }),
          el('span', {
            class: e.passed ? 'badge badge-ok' : 'badge badge-warn',
            text: `${e.bestScore}% · ${e.attempts} intento(s)`,
          }),
        ])
      );
    }
    examPanel.append(ul);
  } else examPanel.append(el('p', { class: 'muted', text: 'Todavía no rendiste parciales.' }));
  outlet.append(examPanel);
}
