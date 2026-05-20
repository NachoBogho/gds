// src/storage/stats.js
// Estadísticas del alumno: comandos usados, errores frecuentes, exámenes
// rendidos/aprobados y tiempos. Se persiste vía store.

import { getJSON, setJSON } from './store.js';

function emptyStats() {
  return {
    commandsUsed: {}, // id -> count
    errors: {}, // errorCode -> count
    totalCommands: 0,
    totalErrors: 0,
    exercisesCompleted: 0, // pasos de examen completados
    exams: {}, // examId -> { attempts, passed, bestScore, lastScore }
    examTimes: [], // ms por examen finalizado (para promedio)
  };
}

export function getStats() {
  return getJSON('stats', emptyStats());
}

export function saveStats(stats) {
  setJSON('stats', stats);
}

/** Registra un comando ejecutado (y su error, si lo hubo). */
export function recordCommand(result) {
  const s = getStats();
  s.totalCommands += 1;
  const id = result.id || 'UNKNOWN';
  s.commandsUsed[id] = (s.commandsUsed[id] || 0) + 1;
  if (result.isError) {
    s.totalErrors += 1;
    const code = result.errorCode || 'ERROR';
    s.errors[code] = (s.errors[code] || 0) + 1;
  }
  saveStats(s);
}

/** Registra el resultado de un examen finalizado. */
export function recordExam(examId, { passed, score, elapsedMs, stepsCompleted }) {
  const s = getStats();
  const prev = s.exams[examId] || { attempts: 0, passed: false, bestScore: 0, lastScore: 0 };
  prev.attempts += 1;
  prev.passed = prev.passed || passed;
  prev.bestScore = Math.max(prev.bestScore, score);
  prev.lastScore = score;
  s.exams[examId] = prev;
  s.exercisesCompleted += stepsCompleted || 0;
  s.examTimes.push(elapsedMs);
  saveStats(s);
}

/** Métricas derivadas para la vista de estadísticas. */
export function summarize() {
  const s = getStats();
  const topCommands = Object.entries(s.commandsUsed)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const topErrors = Object.entries(s.errors)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const examIds = Object.keys(s.exams);
  const passedCount = examIds.filter((id) => s.exams[id].passed).length;
  const avgTime = s.examTimes.length
    ? Math.round(s.examTimes.reduce((a, b) => a + b, 0) / s.examTimes.length)
    : 0;
  const errorRate = s.totalCommands ? Math.round((s.totalErrors / s.totalCommands) * 100) : 0;
  return {
    totalCommands: s.totalCommands,
    totalErrors: s.totalErrors,
    errorRate,
    exercisesCompleted: s.exercisesCompleted,
    topCommands,
    topErrors,
    examsTaken: examIds.length,
    examsPassed: passedCount,
    passRate: examIds.length ? Math.round((passedCount / examIds.length) * 100) : 0,
    avgExamTimeMs: avgTime,
    exams: s.exams,
  };
}
