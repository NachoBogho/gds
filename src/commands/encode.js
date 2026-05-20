// src/commands/encode.js
// Comandos de codificación/decodificación:
//   DAC <codigo>   decodifica código de ciudad/aeropuerto -> nombre
//   DAN <nombre>   codifica nombre de ciudad -> código
//   DNA <cod|nombre>  aerolínea (en ambos sentidos)

import { GdsError, ERR } from '../engine/errors.js';
import { AIRPORTS, getAirport, isCity, airportsOfCity, cityName } from '../data/airports.js';
import { getAirline, findAirlinesByName, isAirline } from '../data/airlines.js';

// DAC - decodificar código
export const dacCmd = {
  id: 'DAC',
  names: ['DAC'],
  help: 'DAC <codigo> - Decodificar código de ciudad/aeropuerto. Ej: DAC BUE',

  match(norm) {
    return /^DAC\s*[A-Z]{3}$/.test(norm);
  },

  parse(norm) {
    return { code: norm.slice(3).trim() };
  },

  execute(parsed) {
    const code = parsed.code;
    const ap = getAirport(code);
    if (ap) {
      return { lines: [`${code} - APT ${ap.name} / ${ap.cityName} / ${ap.country}`] };
    }
    if (isCity(code)) {
      const aps = airportsOfCity(code).join(' ');
      return { lines: [`${code} - CITY ${cityName(code)} - APTS: ${aps}`] };
    }
    throw new GdsError(ERR.INVALID_CITY, code);
  },

  format(result) {
    return result.lines;
  },
};

// DAN - codificar nombre de ciudad
export const danCmd = {
  id: 'DAN',
  names: ['DAN'],
  help: 'DAN <nombre> - Codificar nombre de ciudad a código. Ej: DAN MADRID',

  match(norm) {
    return /^DAN\s+\S/.test(norm);
  },

  parse(norm) {
    return { query: norm.slice(3).trim() };
  },

  execute(parsed) {
    const q = parsed.query;
    const matches = AIRPORTS.filter(
      (a) => a.cityName.includes(q) || a.name.includes(q)
    );
    if (!matches.length) throw new GdsError(ERR.INVALID_ENTRY, `NO MATCH FOR ${q}`);
    const lines = matches.map((a) => `${a.code} ${a.cityName} (${a.city}) - ${a.name} / ${a.country}`);
    return { lines };
  },

  format(result) {
    return result.lines;
  },
};

// DNA - aerolínea en ambos sentidos
export const dnaCmd = {
  id: 'DNA',
  names: ['DNA'],
  help: 'DNA <codigo|nombre> - Decodificar/codificar aerolínea. Ej: DNA AR, DNA IBERIA',

  match(norm) {
    return /^DNA\s+\S/.test(norm);
  },

  parse(norm) {
    return { query: norm.slice(3).trim() };
  },

  execute(parsed) {
    const q = parsed.query;
    if (q.length === 2 && isAirline(q)) {
      const a = getAirline(q);
      return { lines: [`${a.code} - ${a.name} / ${a.country}`] };
    }
    const matches = findAirlinesByName(q);
    if (!matches.length) throw new GdsError(ERR.INVALID_ENTRY, `NO MATCH FOR ${q}`);
    return { lines: matches.map((a) => `${a.code} - ${a.name} / ${a.country}`) };
  },

  format(result) {
    return result.lines;
  },
};

export default [dacCmd, danCmd, dnaCmd];
