// src/exams/evaluator.js
// Evaluador de exámenes. Mantiene el progreso de un parcial: paso actual,
// pasos completados, errores y tiempo. Tras cada comando ejecutado, comprueba
// si el paso vigente quedó satisfecho y avanza. Detecta errores sintácticos
// (result.isError), comandos faltantes (el paso no avanza) y secuencia
// incorrecta (un paso sólo pasa cuando se cumple su condición).

export class ExamRun {
  constructor(exam, session) {
    this.exam = exam;
    this.session = session;
    this.stepIndex = 0;
    this.errors = 0;
    this.commandCount = 0;
    this.completedSteps = [];
    this.finished = false;
    this.startedAt = Date.now();
    this.finishedAt = null;
    if (exam.setup) this.context = exam.setup(session) || {};
    else this.context = {};
  }

  currentStep() {
    return this.exam.steps[this.stepIndex] || null;
  }

  /** Procesa el resultado de un comando. Devuelve {advanced, finished}. */
  onResult(result) {
    if (this.finished) return { advanced: false, finished: true };
    this.commandCount++;
    if (result.isError) this.errors++;

    const step = this.currentStep();
    if (step && step.check(this.session, result, this)) {
      this.completedSteps.push(step.id);
      this.stepIndex++;
      if (this.stepIndex >= this.exam.steps.length) {
        this.finished = true;
        this.finishedAt = Date.now();
      }
      return { advanced: true, finished: this.finished };
    }
    return { advanced: false, finished: false };
  }

  /** Puntaje 0..100: porcentaje de pasos menos penalización por errores. */
  score() {
    const total = this.exam.steps.length;
    const base = (this.completedSteps.length / total) * 100;
    const penalty = Math.min(30, this.errors * 5);
    return Math.max(0, Math.round(base - penalty));
  }

  passed() {
    return this.finished && this.score() >= 60;
  }

  elapsedMs() {
    return (this.finishedAt || Date.now()) - this.startedAt;
  }
}

// ---- Helpers de comprobación reutilizables por las definiciones de examen ---

const BUE_SET = new Set(['BUE', 'AEP', 'EZE']);

/** ¿La última disponibilidad coincide con la ruta esperada? */
export function availIs(session, origins, dests) {
  const av = session.lastAvailability;
  if (!av) return false;
  const oset = new Set(origins.flatMap((o) => (o === 'BUE' ? [...BUE_SET] : [o])));
  return oset.has(av.originCity) && dests.includes(av.destCity);
}

/** ¿El PNR en construcción tiene un segmento de origen->destino con N asientos? */
export function hasSegment(session, origins, dests, seats = 1) {
  const w = session.workPnr;
  if (!w) return false;
  const oset = new Set(origins.flatMap((o) => (o === 'BUE' ? [...BUE_SET] : [o])));
  const dset = new Set(dests.flatMap((d) => (d === 'BUE' ? [...BUE_SET] : [d])));
  return w.segments.some((s) => oset.has(s.from) && dset.has(s.to) && s.seats >= seats);
}
