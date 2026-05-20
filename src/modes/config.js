// src/modes/config.js
// Vista de Configuración: tema visual, simulación de carga y borrado de datos.

import { el } from '../ui/dom.js';
import { saveConfig, clearAll } from '../storage/store.js';

export function renderConfig(outlet, ctx) {
  const cfg = ctx.session.config;

  outlet.append(
    el('div', { class: 'view-header' }, [
      el('h1', { text: 'Configuración' }),
      el('p', { class: 'muted', text: 'Preferencias del simulador. Se guardan en este navegador.' }),
    ])
  );

  // Tema
  const themeSelect = el('select', { class: 'input' });
  for (const [val, label] of [['green', 'Verde fósforo'], ['amber', 'Ámbar'], ['white', 'Blanco']]) {
    const opt = el('option', { value: val, text: label });
    if (cfg.theme === val) opt.selected = true;
    themeSelect.append(opt);
  }
  themeSelect.addEventListener('change', () => {
    cfg.theme = themeSelect.value;
    document.body.dataset.theme = cfg.theme;
    saveConfig(cfg);
  });

  // Simulación de carga
  const delayChk = el('input', { type: 'checkbox' });
  delayChk.checked = !!cfg.delay;
  delayChk.addEventListener('change', () => {
    cfg.delay = delayChk.checked;
    saveConfig(cfg);
  });

  const form = el('div', { class: 'config-form' }, [
    el('label', { class: 'config-row' }, [el('span', { text: 'Tema de terminal' }), themeSelect]),
    el('label', { class: 'config-row' }, [
      el('span', { text: 'Simular tiempo de búsqueda en disponibilidad' }),
      delayChk,
    ]),
  ]);
  outlet.append(form);

  // Zona peligrosa
  const status = el('span', { class: 'muted' });
  const wipeBtn = el(
    'button',
    {
      class: 'btn btn-danger',
      onClick: () => {
        clearAll();
        ctx.session.pnrDb.clear();
        ctx.session.workPnr = null;
        ctx.session.displayedPnr = null;
        ctx.session.lastAvailability = null;
        status.textContent = 'Datos borrados. Recargá la página para reiniciar por completo.';
      },
    },
    'Borrar todos los datos (PNR, estadísticas, historial)'
  );
  outlet.append(el('div', { class: 'config-danger' }, [el('h2', { text: 'Zona de reinicio' }), wipeBtn, status]));
}
