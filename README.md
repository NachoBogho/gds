# GDS EDU Trainer · Simulador Aeronáutico estilo Amadeus

Simulador educativo de un sistema **GDS (Global Distribution System)** inspirado
en Amadeus / Sabre / Galileo, pensado para el estudio universitario y la
práctica intensiva de comandos aeronáuticos.

- 100% **del lado cliente** (HTML + CSS + JavaScript vanilla, ES Modules).
- **Sin backend**, sin APIs pagas, sin IA integrada.
- Listo para **GitHub Pages**.
- Núcleo lógico **puro y testeado** (corre en Node sin DOM).

> ⚠️ Proyecto **educativo y original**. No es Amadeus ni reproduce su software;
> imita la *experiencia* (terminal, comandos y flujo) con datos generados.

---

## Tabla de contenidos

1. [Características](#características)
2. [Cómo ejecutar](#cómo-ejecutar)
3. [Comandos soportados](#comandos-soportados)
4. [Arquitectura](#arquitectura)
5. [Estructura de carpetas](#estructura-de-carpetas)
6. [Motor procedural](#motor-procedural)
7. [Modos](#modos)
8. [Testing](#testing)
9. [Deploy en GitHub Pages](#deploy-en-github-pages)
10. [Extender el simulador](#extender-el-simulador)

---

## Características

- **Terminal interactiva** con historial (flechas ↑/↓), scroll automático,
  limpieza (`CLS`) y simulación de tiempo de búsqueda.
- **Parser de comandos escalable**: cada comando implementa
  `parse → validate → execute → format`.
- **Generador procedural determinístico**: vuelos, horarios, conexiones y
  disponibilidad coherentes con distancias y husos horarios reales.
- **Sistema de PNR** con localizador de 6 caracteres, pasajeros y segmentos.
- **5 parciales** con corrección automática paso a paso y puntaje.
- **Tutorial guiado** con terminal embebida.
- **Estadísticas** (comandos usados, errores frecuentes, parciales).
- **Persistencia local** (localStorage) de PNR, historial, config y progreso.
- **3 temas** de terminal (verde fósforo, ámbar, blanco).

---

## Cómo ejecutar

Por usar **ES Modules**, la app debe servirse por **HTTP** (no abras
`index.html` con `file://`, los módulos fallarían por CORS).

```bash
# Opción A: Python (incluido en la mayoría de los sistemas)
python -m http.server 8080

# Opción B: Node (serve)
npx serve -l 8080 .
```

Luego abrí <http://localhost:8080>.

### Tests

```bash
npm test        # equivale a: node tests/run.js
```

No requiere dependencias: el runner es propio y sólo usa Node.

---

## Comandos soportados

| Comando | Descripción | Ejemplo |
| --- | --- | --- |
| `AD` / `AN` | Disponibilidad por fecha y ruta | `AD20JUNBUEMAD` |
| `AD …/AAR` | Disponibilidad filtrada por aerolínea | `AD20JUNBUEMAD/AAR` |
| `TN` | Horarios de la ruta (timetable) | `TN20JUNBUEMAD` |
| `SS` | Vender desde una línea de disponibilidad | `SS2Y1` |
| `SS` (directo) | Venta directa por número de vuelo | `SSAR1234Y20JUNEZEMAD` |
| `NM` | Agregar pasajero | `NM1GOMEZ/JUAN MR` |
| `AP` / `APM` / `APE` | Contacto: teléfono / móvil / email | `APE ALU@MAIL.COM` |
| `TK` | Arreglo de emisión | `TKOK`, `TKTL/25JUN` |
| `SR` | Servicio especial (SSR) | `SRVGML/P1` |
| `RM` | Remark / observación libre | `RM PASAJERO VIP` |
| `RF` | Received from (responsable) | `RFPROFESOR` |
| `FQD` | Display de tarifas por clase | `FQDBUEMAD` |
| `FXP` | Tarifar el PNR (genera TST) | `FXP` |
| `TQT` | Mostrar el TST guardado | `TQT` |
| `ET` / `ER` | Finalizar transacción (guarda el PNR) | `ET` |
| `RT` | Recuperar / redisplayar PNR | `RTABC123`, `RT/GOMEZ`, `RT` |
| `XE` | Cancelar un segmento | `XE2` |
| `XI` | Cancelar el itinerario completo | `XI` |
| `IG` / `IR` | Ignorar (descartar trabajo en curso) | `IG` |
| `DAC` | Decodificar código de ciudad/aeropuerto | `DAC BUE` |
| `DAN` | Codificar nombre de ciudad a código | `DAN MADRID` |
| `DNA` | Decodificar/codificar aerolínea | `DNA AR`, `DNA IBERIA` |
| `HELP` / `HE` | Ayuda (general o por comando) | `HE SS` |
| `CLS` | Limpiar pantalla (local de la terminal) | `CLS` |

**Flujo de reserva típico:**
`AD20JUNBUEMDZ` → `SS1Y1` → `NM1GOMEZ/JUAN MR` → `ET`.

**Errores estilo terminal:** `FORMAT ERROR`, `INVALID ENTRY`, `INVALID DATE`,
`INVALID CITY PAIR`, `NO AVAILABILITY`, etc.

---

## Arquitectura

El proyecto separa estrictamente el **núcleo lógico puro** (sin DOM ni
localStorage, testeable en Node) de la **capa de UI** (navegador):

```
Entrada de usuario
      │
      ▼
┌──────────────┐   normaliza   ┌──────────────┐   match    ┌───────────────┐
│  ui/terminal │ ────────────▶ │ engine/exec  │ ─────────▶ │ commands/*    │
└──────────────┘               └──────────────┘            │ parse/validate│
      ▲                              │                      │ execute/format│
      │ imprime líneas               │ usa                  └───────┬───────┘
      │                              ▼                              │
      │                       ┌──────────────┐   genera     ┌───────▼───────┐
      └─────────────────────  │ core/session │ ◀──────────  │ generator/*   │
                              └──────────────┘              │ + data/*      │
                                                            └───────────────┘
```

- **`core/session`**: estado en memoria del GDS (disponibilidad mostrada, PNR en
  construcción, PNR mostrado, base de PNR). Es el "contexto" del terminal.
- **`commands/*`**: cada comando expone `match/parse/validate/execute/format`.
  Agregar uno nuevo = crear el archivo y sumarlo a `commands/registry.js`.
- **`engine/*`**: ejecutor (pipeline), validadores y errores GDS.
- **`generator/*`** + **`data/*`**: motor procedural y datasets.
- **`storage/*`**: persistencia (localStorage con respaldo en memoria) y stats.
- **`ui/*`** + **`modes/*`**: terminal, sidebar, router y vistas.

---

## Estructura de carpetas

```
.
├── index.html
├── package.json
├── styles/
│   ├── main.css            # layout, temas y componentes
│   └── terminal.css        # estilo de la terminal
├── src/
│   ├── main.js             # bootstrap (sesión, router, ctx)
│   ├── core/
│   │   ├── router.js       # router por hash (#/practica, ...)
│   │   ├── session.js      # estado de la sesión GDS
│   │   └── pnr.js          # modelo y formato de PNR
│   ├── engine/
│   │   ├── executor.js     # pipeline parse→validate→execute→format
│   │   ├── validators.js   # fecha / IATA / clase
│   │   └── errors.js       # GdsError + mensajes
│   ├── commands/
│   │   ├── registry.js     # registro central de comandos
│   │   ├── availability.js # AD / AN
│   │   ├── sell.js         # SS
│   │   ├── pnr.js          # NM / RF / ET / RT / XE
│   │   ├── ignore.js       # IG / IR
│   │   ├── encode.js       # DAC / DAN / DNA
│   │   └── help.js         # HELP / HE
│   ├── generator/
│   │   ├── flights.js      # vuelos directos + conexiones
│   │   ├── availability.js # matriz de clases
│   │   └── pnr-generator.js# localizadores y pasajeros
│   ├── data/
│   │   ├── airports.js     # aeropuertos (IATA, geo, huso)
│   │   ├── airlines.js     # aerolíneas
│   │   ├── aircraft.js     # equipos por radio
│   │   ├── classes.js      # clases de reserva
│   │   └── routes.js       # reglas de aerolíneas/popularidad
│   ├── storage/
│   │   ├── store.js        # localStorage + revivido de fechas
│   │   └── stats.js        # estadísticas del alumno
│   ├── modes/
│   │   ├── practice.js     # /practica
│   │   ├── exam.js         # /modo-examen
│   │   ├── tutorial.js     # /tutorial
│   │   ├── stats-view.js   # /estadisticas
│   │   └── config.js       # /configuracion
│   ├── exams/
│   │   ├── exams.js        # 5 parciales
│   │   └── evaluator.js    # corrección paso a paso
│   ├── tutorials/
│   │   └── tutorials.js    # lecciones guiadas
│   ├── ui/
│   │   ├── terminal.js     # widget de terminal
│   │   ├── sidebar.js      # navegación
│   │   └── dom.js          # helper de elementos
│   └── utils/
│       ├── rng.js          # RNG determinístico (semilla)
│       ├── dates.js        # fechas GDS y horas
│       ├── geo.js          # distancia/duración
│       └── format.js       # padding de columnas
└── tests/
    ├── harness.js          # mini framework
    ├── run.js              # runner
    ├── parser.test.js
    ├── generator.test.js
    ├── pnr.test.js
    ├── cancel.test.js
    └── exam.test.js
```

---

## Motor procedural

- **Determinístico por consulta**: la semilla se deriva de `fecha+origen+destino`,
  por lo que una misma disponibilidad es estable entre redisplays y el `SS`
  referencia líneas consistentes.
- **Coherencia física**: la duración se calcula con distancia *haversine* y una
  velocidad de crucero realista (no hay BUE–COR de 19 horas). Las llegadas
  ajustan el huso horario de cada aeropuerto (`+1` cuando cruza medianoche).
- **Conexiones realistas**: sólo en medio/largo radio, vía hubs coherentes y con
  tiempo mínimo de conexión calculado en UTC; se descartan rodeos absurdos.
- **Disponibilidad por clase**: `Y9 B9 M7 H4 K0` → `9` = 9 o más, `0` = cerrada.

---

## Modos

- **`/practica`** — terminal libre sobre la sesión real (persistente).
- **`/modo-examen`** — 5 parciales evaluados; sesión aislada por examen.
- **`/tutorial`** — 6 lecciones con terminal embebida.
- **`/estadisticas`** — progreso, comandos y errores frecuentes.
- **`/configuracion`** — tema, simulación de carga y borrado de datos.

---

## Testing

`npm test` corre 35+ casos sobre el núcleo puro:

- **parser**: parseo de AD/AN, filtros, errores (`INVALID DATE`, `INVALID CITY PAIR`).
- **generator**: determinismo, coherencia de duración, conexiones válidas.
- **pnr**: flujo completo NM→SS→ET, recuperación por localizador/apellido.
- **cancel**: `XE` sobre PNR en construcción y guardado.
- **exam**: aprobación de los 5 parciales y penalización por errores.

---

## Deploy en GitHub Pages

### Opción 1 — Automática (incluida)

El repo trae `.github/workflows/deploy.yml`: cada push a `main` corre los tests
y publica el sitio. Sólo activá Pages:

1. Subí el repo a GitHub.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Listo: la URL aparece en la pestaña *Actions* / *Deployments*.

### Opción 2 — Manual (rama)

1. **Settings → Pages → Source: Deploy from a branch**.
2. Branch: `main`, carpeta `/ (root)`.
3. Guardá; el sitio queda en `https://<usuario>.github.io/<repo>/`.

> Como todas las rutas son **relativas** y se usa **routing por hash**
> (`#/practica`), funciona en subcarpetas de Pages sin configuración extra.

---

## Extender el simulador

- **Nuevo comando**: creá `src/commands/mi-comando.js` con
  `match/parse/validate/execute/format` y agregalo a `registry.js`.
- **Nuevo aeropuerto/aerolínea**: editá `src/data/airports.js` / `airlines.js`.
- **Nuevo parcial**: agregá una entrada a `src/exams/exams.js` (con `steps`).
- **Nueva lección**: agregá a `src/tutorials/tutorials.js`.

---

## Licencia

MIT. Uso educativo. Las marcas mencionadas pertenecen a sus titulares.
