// src/ui/sidebar.js
// Barra lateral de navegación. Renderiza los enlaces de las rutas y resalta
// la activa según el hash actual.

const LINKS = [
  { path: '/practica', label: 'Práctica libre', icon: '▶' },
  { path: '/modo-examen', label: 'Modo examen', icon: '✚' },
  { path: '/tutorial', label: 'Tutorial', icon: '?' },
  { path: '/estadisticas', label: 'Estadísticas', icon: '∎' },
  { path: '/configuracion', label: 'Configuración', icon: '⚙' },
];

export function renderSidebar(container) {
  container.innerHTML = '';
  const brand = document.createElement('div');
  brand.className = 'sidebar-brand';
  brand.innerHTML = '<span class="brand-mark">GDS</span><span class="brand-sub">EDU TRAINER</span>';
  container.appendChild(brand);

  const nav = document.createElement('nav');
  nav.className = 'sidebar-nav';
  for (const link of LINKS) {
    const a = document.createElement('a');
    a.href = '#' + link.path;
    a.className = 'nav-link';
    a.dataset.path = link.path;
    a.innerHTML = `<span class="nav-icon">${link.icon}</span><span>${link.label}</span>`;
    nav.appendChild(a);
  }
  container.appendChild(nav);

  const footer = document.createElement('div');
  footer.className = 'sidebar-footer';
  footer.textContent = 'Simulador educativo · no comercial';
  container.appendChild(footer);
}

export function setActiveLink(container, path) {
  container.querySelectorAll('.nav-link').forEach((a) => {
    a.classList.toggle('active', a.dataset.path === path);
  });
}
