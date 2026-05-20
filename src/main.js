// src/main.js
// Punto de entrada de la aplicación. Crea la sesión persistente, arma el
// contexto compartido (ctx) y monta el router + sidebar con las 5 vistas.

import { createSession } from './core/session.js';
import { Router } from './core/router.js';
import { renderSidebar, setActiveLink } from './ui/sidebar.js';
import { renderPractice } from './modes/practice.js';
import { renderExam } from './modes/exam.js';
import { renderTutorial } from './modes/tutorial.js';
import { renderStats } from './modes/stats-view.js';
import { renderConfig } from './modes/config.js';
import {
  loadConfig,
  loadPnrDb,
  savePnrDb,
  loadHistory,
  saveHistory,
} from './storage/store.js';
import { recordCommand } from './storage/stats.js';

// --- Estado persistente -------------------------------------------------------
const config = loadConfig();
document.body.dataset.theme = config.theme || 'green';

const session = createSession({ config, pnrDb: loadPnrDb() });
const history = loadHistory();

function banner() {
  return [
    '╔══════════════════════════════════════════════╗',
    '║   GDS EDU TRAINER  ·  SIMULADOR AERONÁUTICO   ║',
    '╚══════════════════════════════════════════════╝',
    'Sistema de entrenamiento estilo Amadeus (educativo).',
    'Escribí HELP para ver los comandos. CLS limpia la pantalla.',
    '',
    'Ejemplo rápido:  AD20JUNBUEMAD   →   SS1Y1   →   NM1GOMEZ/JUAN MR   →   ET',
    '',
  ];
}

// Contexto compartido por las vistas.
const ctx = {
  session,
  history,
  banner,
  onResult(result) {
    recordCommand(result);
    savePnrDb(session.pnrDb);
    saveHistory(history); // el historial de navegación lo mantiene la terminal
  },
};

// --- Montaje de UI ------------------------------------------------------------
const sidebar = document.getElementById('sidebar');
const outlet = document.getElementById('view');
renderSidebar(sidebar);

const routes = {
  '/practica': (o) => renderPractice(o, ctx),
  '/modo-examen': (o) => renderExam(o, ctx),
  '/tutorial': (o) => renderTutorial(o, ctx),
  '/estadisticas': (o) => renderStats(o, ctx),
  '/configuracion': (o) => renderConfig(o, ctx),
};

const router = new Router(routes, outlet, {
  onChange: (path) => setActiveLink(sidebar, path),
  fallback: '/practica',
});
router.start();
