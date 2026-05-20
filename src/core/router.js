// src/core/router.js
// Router minimalista basado en el hash de la URL (#/practica, #/modo-examen...).
// Compatible con GitHub Pages (no requiere configuración de servidor).

export class Router {
  /**
   * @param {Object<string,(outlet:HTMLElement)=>void>} routes
   * @param {HTMLElement} outlet contenedor donde se renderiza la vista
   * @param {{onChange?:(path:string)=>void, fallback?:string}} [opts]
   */
  constructor(routes, outlet, opts = {}) {
    this.routes = routes;
    this.outlet = outlet;
    this.onChange = opts.onChange || (() => {});
    this.fallback = opts.fallback || '/practica';
    window.addEventListener('hashchange', () => this._render());
  }

  start() {
    if (!location.hash) {
      location.hash = '#' + this.fallback;
    } else {
      this._render();
    }
  }

  navigate(path) {
    location.hash = '#' + path;
  }

  currentPath() {
    return location.hash.replace(/^#/, '') || this.fallback;
  }

  _render() {
    const path = this.currentPath();
    const route = this.routes[path] || this.routes[this.fallback];
    this.outlet.innerHTML = '';
    route(this.outlet);
    this.onChange(path);
  }
}
