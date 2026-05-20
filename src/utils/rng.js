// src/utils/rng.js
// Generador de números pseudoaleatorios DETERMINÍSTICO basado en semilla.
// Es la pieza central del motor procedural: la misma semilla produce siempre
// el mismo escenario, lo que hace que las disponibilidades sean estables
// (no cambian al redisplayar) y que los tests sean reproducibles.

/**
 * Hash de string a entero de 32 bits (variante de cyrb53 reducida).
 * Sirve para convertir una clave textual (fecha+ruta) en una semilla numérica.
 * @param {string} str
 * @returns {number} entero sin signo
 */
export function hashString(str) {
  let h1 = 0xdeadbeef ^ 0;
  let h2 = 0x41c6ce57 ^ 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)) >>> 0;
}

/** Generador mulberry32: rápido y de buena distribución para simulación. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Envoltorio orientado a objetos para usar el RNG cómodamente. */
export class Rng {
  constructor(seed) {
    const numeric = typeof seed === 'string' ? hashString(seed) : seed >>> 0;
    this._next = mulberry32(numeric);
  }

  /** float en [0, 1) */
  float() {
    return this._next();
  }

  /** entero en [min, max] inclusive */
  int(min, max) {
    return Math.floor(this.float() * (max - min + 1)) + min;
  }

  /** elige un elemento del array */
  pick(arr) {
    return arr[this.int(0, arr.length - 1)];
  }

  /** true con probabilidad p */
  bool(p = 0.5) {
    return this.float() < p;
  }

  /** Fisher-Yates determinístico (no muta el original) */
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  /** toma n elementos distintos al azar */
  sample(arr, n) {
    return this.shuffle(arr).slice(0, Math.min(n, arr.length));
  }
}
