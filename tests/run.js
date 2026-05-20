// tests/run.js
// Runner de tests para Node:  node tests/run.js
// Importa cada suite (que registra sus tests vía harness) y luego corre todo.

import { runAll } from './harness.js';

import './parser.test.js';
import './generator.test.js';
import './pnr.test.js';
import './cancel.test.js';
import './commands-extra.test.js';
import './exam.test.js'; // se agrega en Fase 5 (evaluador de exámenes)

const { fail } = await runAll();
process.exit(fail > 0 ? 1 : 0);
