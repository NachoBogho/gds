// src/engine/errors.js
// Errores estilo terminal GDS. Cada error lleva un código corto (lo que
// muestra la pantalla) y, opcionalmente, una línea de detalle.

export class GdsError extends Error {
  constructor(code, detail) {
    super(detail ? `${code} - ${detail}` : code);
    this.name = 'GdsError';
    this.code = code;
    this.detail = detail || null;
    this.isGds = true;
  }

  /** Líneas a imprimir en la terminal. */
  lines() {
    return this.detail ? [this.code, this.detail] : [this.code];
  }
}

// Mensajes canónicos (se mantienen en inglés como en los GDS reales).
export const ERR = {
  FORMAT: 'FORMAT ERROR',
  INVALID_ENTRY: 'INVALID ENTRY',
  INVALID_DATE: 'INVALID DATE',
  INVALID_CITY_PAIR: 'INVALID CITY PAIR',
  INVALID_CITY: 'INVALID CITY AIRPORT CODE',
  INVALID_CLASS: 'INVALID CLASS',
  NO_AVAILABILITY: 'NO AVAILABILITY',
  NO_DISPLAY: 'NO AVAILABILITY DISPLAYED',
  NO_PNR: 'NO PNR IN AREA',
  PNR_NOT_FOUND: 'NO MATCH FOR RECORD LOCATOR',
  NEED_NAME: 'NEED NAME IN PNR TO COMPLETE TRANSACTION',
  NEED_SEGMENT: 'NEED ITINERARY TO COMPLETE TRANSACTION',
  INVALID_LINE: 'INVALID LINE NUMBER',
  CHECK_SEATS: 'NUMBER OF SEATS NOT AVAILABLE',
};

/** Lanza un GdsError. Atajo expresivo. */
export function fail(code, detail) {
  throw new GdsError(code, detail);
}
