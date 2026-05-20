// src/commands/help.js
// Comando HELP / HE: lista los comandos disponibles y su sintaxis.
// Recibe la lista de comandos desde el contexto del ejecutor (ctx.commands)
// para evitar dependencias circulares con el registry.

export default {
  id: 'HELP',
  names: ['HELP', 'HE'],
  help: 'HELP / HE [comando] - Mostrar ayuda de comandos. Ej: HE AD',

  match(norm) {
    return norm === 'HELP' || norm === 'HE' || /^(HELP|HE)\s+\S/.test(norm);
  },

  parse(norm) {
    const m = /^(?:HELP|HE)\s+(\S+)$/.exec(norm);
    return { topic: m ? m[1] : null };
  },

  execute(parsed, _session, ctx) {
    const commands = (ctx && ctx.commands) || [];
    if (parsed.topic) {
      const cmd = commands.find((c) => c.names.includes(parsed.topic));
      if (cmd) return { lines: [cmd.help] };
      return { lines: [`NO HELP FOR ${parsed.topic}`] };
    }
    const lines = ['** GDS EDU - COMANDOS DISPONIBLES **', ''];
    for (const c of commands) lines.push('  ' + c.help);
    lines.push('', 'Tip: HE <comando> para ayuda puntual. Ej: HE SS');
    return { lines };
  },

  format(result) {
    return result.lines;
  },
};
