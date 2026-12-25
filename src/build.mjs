// Construye la guía multipágina (un HTML autocontenido por página) a partir de src/.
// Uso: node src/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

const A = (id, label, play = false) => ({ id, label, play });

/* ------------------------------------------------------------------
   Definición de páginas. Para añadir una página o un juego:
   - crea src/content/<archivo>.html
   - añade una entrada aquí y (si aplica) un grupo en NAV
   - si lleva demos: crea src/demos-<x>.js y añádelo a `js`
   ------------------------------------------------------------------ */
const PAGES = [
  {
    id: 'inicio', file: 'index.html', label: 'Inicio', title: 'Manual de Campo · Guía de Game Dev',
    desc: 'Guía interactiva de game dev: fundamentos de iluminación, física, movimiento, gameplay loops, mecánicas, incrementales, juegos de suerte y riesgo, PICO-8, Godot 4 y zine de MBoffin. Con demos jugables, código y validación contra los manuales.',
    content: 'home', js: [],
    anchors: [A('inicio', 'Portada'), A('como-usar', 'Cómo usar'), A('mapa', 'Mapa de la guía'), A('ruta', 'Ruta de skills')],
  },
  {
    id: 'luz', file: 'luz.html', label: 'Iluminación', title: 'Técnicas de iluminación · Guía de Game Dev',
    desc: 'Modelo de luz 2D, luces radiales, sombras, normal maps, dithering retro, paletas, blend modes, glow y pixel snapping. Demos interactivas y código Godot/PICO-8.',
    content: 'luz', js: ['engine', 'demos-luz'],
    anchors: [
      A('luz', 'El modelo de luz'),
      A('luz-modelo', 'Cómo se ilumina una escena'),
      A('luz-lab', 'Lab 2D + sombras', true),
      A('luz-normal', 'Normal maps', true),
      A('luz-dither', 'Dithering retro', true),
      A('luz-sombras', 'Sombras, glow y blend'),
      A('luz-tecnicas', 'Catálogo de técnicas'),
      A('luz-gotchas', 'Trampas y rendimiento'),
    ],
  },
  {
    id: 'fisica', file: 'fisica.html', label: 'Física', title: 'Técnicas de física · Guía de Game Dev',
    desc: 'Integradores, timestep fijo, rebotes y fricción, Verlet y cuerdas, colisión por ejes, órbitas, raycasts, tunneling y capas. Demos interactivas y GDScript.',
    content: 'fisica', js: ['engine', 'demos-fisica'],
    anchors: [
      A('fisica', 'El modelo físico'),
      A('fisica-modelo', 'Integradores y timestep'),
      A('fisica-rebote', 'Rebotes y fricción', true),
      A('fisica-verlet', 'Cuerda de Verlet', true),
      A('fisica-deslizar', 'Colisión y deslizamiento', true),
      A('fisica-orbita', 'Órbitas y gravedad', true),
      A('fisica-colisiones', 'Colisiones, rayos y capas'),
      A('fisica-gotchas', 'Trampas y rendimiento'),
    ],
  },
  {
    id: 'movimiento', file: 'movimiento.html', label: 'Movimiento', title: 'Técnicas de movimiento · Guía de Game Dev',
    desc: 'Game feel, aceleración, salto variable, coyote time, buffer, dash, doble salto, grid, cámara, pathfinding A* y tuning. Demos jugables y código Godot/PICO-8.',
    content: 'movimiento', js: ['engine', 'demos-mov'],
    anchors: [
      A('movimiento', 'Qué hace buen un control'),
      A('mov-filosofia', 'Control y fórmulas de salto'),
      A('mov-lab', 'Lab de plataformas', true),
      A('mov-grid', 'Grid, directo e inercia', true),
      A('mov-camara', 'Cámara y seguimiento', true),
      A('mov-rutas', 'Rutas con A*', true),
      A('mov-tecnicas', 'Catálogo de técnicas'),
      A('mov-gotchas', 'Trampas y tuning'),
    ],
  },
  {
    id: 'loops', file: 'loops.html', label: 'Gameplay loops', title: 'Gameplay loops · Guía de Game Dev',
    desc: 'Anatomía de un core loop, loops anidados, explorador por géneros, simulador de loop y curvas de pacing. Qué hace que «una vuelta más» funcione.',
    content: 'loops', js: ['engine', 'demos-loops'],
    anchors: [
      A('loops', 'Anatomía de un loop'),
      A('loops-explorer', 'Explorador por género'),
      A('loops-tuner', 'Simulador de loop', true),
      A('loops-pacing', 'Pacing y retención', true),
      A('loops-antipatrones', 'Antipatrones'),
      A('loops-diseno', 'Diseña tu loop'),
    ],
  },
  {
    id: 'mecanicas', file: 'mecanicas.html', label: 'Mecánicas', title: 'Mecánicas · Guía de Game Dev',
    desc: 'MDA, riesgo-recompensa, RNG con pity, combos, economía y catálogo filtrable de mecánicas con demos interactivas y código.',
    content: 'mecanicas', js: ['engine', 'demos-mecanicas'],
    anchors: [
      A('mecanicas', 'Mecánica, dinámica y estética'),
      A('mec-mda', 'Lab MDA'),
      A('mec-push', 'Riesgo-recompensa', true),
      A('mec-prob', 'RNG y pity', true),
      A('mec-combo', 'Combos y feedback', true),
      A('mec-catalogo', 'Catálogo de mecánicas'),
      A('mec-economia', 'Economía y balance'),
      A('mec-gotchas', 'Antipatrones'),
    ],
  },
  {
    id: 'incrementales', file: 'incrementales.html', label: 'Incrementales', title: 'Incrementales: Top 10 de Steam · Guía de Game Dev',
    desc: 'Los 10 juegos incrementales/idle más exitosos de Steam con captura, lenguaje/motor, mecánicas y game loop explicado: Bongo Cat, Cookie Clicker, Clicker Heroes, AdVenture Capitalist, IdleOn, Cell to Singularity, Leaf Blower Revolution, Idle Champions, NGU Idle y Rusty\'s Retirement. Demo jugable incluida.',
    content: 'incrementales', js: ['engine', 'demos-inc'],
    anchors: [
      A('incrementales', 'Qué es un incremental'),
      A('inc-que-son', 'Anatomía del género'),
      A('inc-demo', 'Mini incremental jugable', true),
      A('inc-top10', 'Top 10 y sus loops'),
      A('inc-patrones', 'Patrones comunes'),
      A('inc-diseno', 'Diseñar y tunear uno'),
      A('inc-gotchas', 'Errores y buenas prácticas'),
    ],
  },
  {
    id: 'suerte', file: 'suerte.html', label: 'Suerte y riesgo', title: 'Juegos de suerte y riesgo · Guía de Game Dev',
    desc: 'Cinco juegos de azar y risk-taking de Steam con captura, lenguaje/motor, game loop, mecánicas de probabilidad y valor esperado: Drunken Goddess Reflux, Booster Pack Heroes, Scritchy Scratchy, Bills Must Be Paid y CloverPit.',
    content: 'suerte', js: ['engine', 'demos-mecanicas'],
    anchors: [
      A('suerte', 'Azar y riesgo'),
      A('suerte-lab', 'Lab push-your-luck', true),
      A('suerte-top5', 'Los 5 juegos de Steam'),
      A('suerte-matematica', 'Probabilidad, EV y ruina'),
      A('suerte-diseno', 'Diseñar azar honesto'),
      A('suerte-fuentes', 'Fuentes'),
    ],
  },
  {
    id: 'pico8', file: 'pico8.html', label: 'PICO-8 · Manual oficial', title: 'PICO-8 · Manual oficial · Guía de Game Dev',
    desc: 'Resumen interactivo del manual oficial de PICO-8 v0.2.7: bucle, paleta, input, movimiento, salto, tiles, cámara, animación, disparos, luz con paleta/fillp, audio y gotchas.',
    content: 'pico8', js: ['engine', 'demos-pico'],
    anchors: [
      A('pico8', 'El modelo mental'),
      A('p8-loop', 'Bucle, límites y 30 fps'),
      A('p8-paleta', 'Paleta, PAL y PALT'),
      A('p8-input', 'Entrada: btn / btnp', true),
      A('p8-move', 'Movimiento 8 direcciones', true),
      A('p8-jump', 'Salto: coyote y buffer', true),
      A('p8-tiles', 'Colisión con tiles', true),
      A('p8-camera', 'Cámara y mapa', true),
      A('p8-anim', 'Sprites y animación', true),
      A('p8-shoot', 'Disparos y objetos', true),
      A('p8-pal', 'Luz 1: paleta de pantalla', true),
      A('p8-fillp', 'Luz 2: tramas y dithering', true),
      A('p8-audio', 'Audio, sistema y depuración'),
      A('p8-gotchas', 'Gotchas de PICO-8'),
    ],
  },
  {
    id: 'godot', file: 'godot.html', label: 'Godot 4 · Tutoriales', title: 'Godot 4 · Tutoriales oficiales · Guía de Game Dev',
    desc: 'Recetas GDScript 4 de los tutoriales oficiales: CharacterBody2D top-down y plataformas, InputMap, física, luz 2D, shaders, Tween y buenas prácticas.',
    content: 'godot', js: ['engine', 'demos-godot'],
    anchors: [
      A('godot', 'El modelo mental'),
      A('gd-basics', 'Escena y ciclo de vida'),
      A('gd-topdown', 'Top-down con move_and_slide', true),
      A('gd-platform', 'Plataformas y salto', true),
      A('gd-input', 'Input: acciones, no teclas'),
      A('gd-physics', 'Física y colisiones'),
      A('gd-lighting', 'Luz 2D y sombras', true),
      A('gd-shaders', 'Shaders: flash y contorno', true),
      A('gd-tween', 'Tween, easing y cámara', true),
      A('gd-gotchas', 'Buenas prácticas y gotchas'),
    ],
  },
  {
    id: 'comparativa', file: 'comparativa.html', label: 'Unity vs Godot 4', title: 'Unity vs Godot 4 · Guía de Game Dev',
    desc: 'Comparativa honesta de Unity y Godot 4 por ejes: licencia, lenguaje, 2D, 3D, móvil, consolas, ecosistema, rendimiento y mercado laboral. Incluye selector de proyecto y el caso Road to Vostok, un FPS 3D de un solo desarrollador que pasó de Unity a Godot 4.',
    content: 'comparativa', js: [],
    anchors: [
      A('comparativa', 'Unity vs Godot 4'),
      A('cmp-veredicto', 'Veredicto'),
      A('cmp-tabla', 'Tabla por ejes'),
      A('cmp-selector', 'Selector de proyecto', true),
      A('cmp-vostok', 'Caso Road to Vostok'),
      A('cmp-elegir', 'Guía por proyecto'),
      A('cmp-migrar', 'Cambiar de motor'),
      A('cmp-fuentes', 'Fuentes'),
    ],
  },
  {
    id: 'zine', file: 'zine.html', label: 'Zine MBoffin', title: 'Zine MBoffin · Guía de Game Dev',
    desc: 'Resumen del zine Game Development with PICO-8 — Issue 1 de MBoffin: bucle, Cave Diver, Lunar Lander jugable, tablas, partículas, estados, corrutinas y publicación.',
    content: 'zine', js: ['engine', 'demos-pico'],
    anchors: [
      A('zine', 'El zine en 2 minutos'),
      A('zine-intro', 'Estructura e ideas'),
      A('zine-bucle', 'Bucle limpio y pasos pequeños'),
      A('zine-cave', 'Cave Diver'),
      A('zine-lander', 'Lunar Lander', true),
      A('zine-tables', 'Tablas de tablas y partículas'),
      A('zine-states', 'Estados, corrutinas y publicar'),
    ],
  },
  {
    id: 'juegos', file: 'juegos.html', label: 'Catálogo de juegos', title: 'Catálogo de juegos · Guía de Game Dev',
    desc: 'Base expandible de la guía: cómo se descompone un juego, catálogo de juegos analizados y plantilla para añadir juegos nuevos.',
    content: 'juegos', js: [],
    anchors: [A('juegos', 'Catálogo de juegos'), A('juegos-plantilla', 'Plantilla de análisis'), A('juegos-anadir', 'Añadir un juego nuevo')],
  },
  {
    id: 'chuleta', file: 'chuleta.html', label: 'Chuleta', title: 'Chuleta y fuentes · Guía de Game Dev',
    desc: 'Tabla de equivalencias PICO-8 ↔ Godot, atajos, comandos y fuentes y créditos de la guía.',
    content: 'cheatsheet', js: [],
    anchors: [A('cheatsheet', 'Referencia rápida'), A('cheat-cross', 'PICO-8 ↔ Godot'), A('cheat-commands', 'Atajos y comandos'), A('fuentes', 'Fuentes y créditos')],
  },
  {
    id: 'validacion', file: 'validacion.html', label: 'Validación', title: 'Validación por agente · Guía de Game Dev',
    desc: 'Informe de validación independiente hecha por otro agente: contraste del contenido sobre los manuales contra las fuentes originales (PICO-8 manual, godot-docs, zine MBoffin).',
    content: 'validacion', js: [],
    anchors: [A('validacion', 'Informe de validación'), A('val-metodo', 'Método'), A('val-hallazgos', 'Hallazgos'), A('val-fuentes', 'Fuentes y créditos')],
  },
];

const NAV = [
  {
    label: 'Empieza aquí', dot: 'home', items: [
      { label: 'Portada', href: 'index.html', page: 'inicio' },
      { label: 'Mapa de la guía', href: 'index.html#mapa' },
      { label: 'Ruta de skills', href: 'index.html#ruta' },
      { label: 'Catálogo de juegos', href: 'juegos.html', page: 'juegos' },
    ],
  },
  {
    label: 'Fundamentos · técnicas', dot: 'fnd', items: [
      { label: 'Iluminación', href: 'luz.html', page: 'luz', play: true },
      { label: 'Física', href: 'fisica.html', page: 'fisica', play: true },
      { label: 'Movimiento', href: 'movimiento.html', page: 'movimiento', play: true },
      { label: 'Gameplay loops', href: 'loops.html', page: 'loops', play: true },
      { label: 'Mecánicas', href: 'mecanicas.html', page: 'mecanicas', play: true },
      { label: 'Incrementales · Top 10', href: 'incrementales.html', page: 'incrementales', play: true },
      { label: 'Suerte y riesgo · 5 juegos', href: 'suerte.html', page: 'suerte', play: true },
    ],
  },
  {
    label: 'Manuales y zine', dot: 'pico', items: [
      { label: 'PICO-8 · manual', href: 'pico8.html', page: 'pico8', play: true },
      { label: 'Godot 4 · tutoriales', href: 'godot.html', page: 'godot', play: true },
      { label: 'Unity vs Godot 4', href: 'comparativa.html', page: 'comparativa' },
      { label: 'Zine · MBoffin', href: 'zine.html', page: 'zine', play: true },
    ],
  },
  {
    label: 'Referencia', dot: 'ref', items: [
      { label: 'Chuleta PICO-8 ↔ Godot', href: 'chuleta.html', page: 'chuleta' },
      { label: 'Fuentes y créditos', href: 'chuleta.html#fuentes' },
      { label: 'Validación por agente', href: 'validacion.html', page: 'validacion' },
    ],
  },
];

function buildNav(current) {
  return `<nav class="nav" aria-label="Secciones de la guía">\n` + NAV.map((group) => {
    let out = `  <div class="nav-group">\n    <div class="nav-label"><span class="dot ${group.dot || ''}"></span>${group.label}</div>\n`;
    for (const item of group.items) {
      const active = item.page && item.page === current.id;
      out += `    <a href="${item.href}"${active ? ' class="active" aria-current="page"' : ''}${item.play && !active ? ' data-has-demo="1"' : ''}>${item.play && active ? '' : ''}${item.label}${item.play ? ' <span class="play">▶</span>' : ''}</a>\n`;
      if (active && current.anchors && current.anchors.length) {
        for (const a of current.anchors) {
          out += `    <a class="sub" href="#${a.id}">${a.play ? '<span class="play">▶</span>' : ''}${a.label}</a>\n`;
        }
      }
    }
    out += `  </div>\n`;
    return out;
  }).join('') + `</nav>`;
}

function buildPager(current) {
  const i = PAGES.findIndex((p) => p.id === current.id);
  const prev = i > 0 ? PAGES[i - 1] : null;
  const next = i >= 0 && i < PAGES.length - 1 ? PAGES[i + 1] : null;
  return (prev ? `<a class="pager-prev" href="${prev.file}"><span>← Anterior</span>${prev.label}</a>` : '<span></span>') +
    (next ? `<a class="pager-next" href="${next.file}"><span>Siguiente →</span>${next.label}</a>` : '<span></span>');
}

// Los bloques <pre><code> se tratan como texto plano: se normalizan todas las
// entidades para que cualquier <, > o & del código quede bien escapado.
function normalizePreBlocks(html) {
  return html.replace(/<pre>([\s\S]*?)<\/pre>/g, (_, inner) => {
    let s = inner;
    if (s.startsWith('<code>') && s.endsWith('</code>')) s = s.slice(6, -7);
    const decoded = s
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&');
    const safe = decoded
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return '<pre><code>' + safe + '</code></pre>';
  });
}

const style = read('./style.css') + '\n' + read('./extra.css');
const template = read('./template.html');
const runtime = read('./runtime.js');
const interactions = read('./interactions.js');

const rawContents = {};
for (const p of PAGES) rawContents[p.id] = normalizePreBlocks(read(`./content/${p.content}.html`));

// Totales globales para la portada (evita contarlos solo en una página).
const allContent = Object.values(rawContents).join('\n');
const totals = {
  TOTAL_RECIPES: (allContent.match(/<article class="recipe\b/g) || []).length,
  TOTAL_DEMOS: (allContent.match(/data-demo="/g) || []).length,
  TOTAL_CARTS: (allContent.match(/data-cart="/g) || []).length,
  TOTAL_CODE: (allContent.match(/class="code-panel"/g) || []).length,
  TOTAL_PAGES: PAGES.length,
};
const countDemos = Object.fromEntries(PAGES.map((p) => [p.id, (rawContents[p.id].match(/data-demo="/g) || []).length]));
void countDemos;

let built = 0;
for (const page of PAGES) {
  const js = [runtime, interactions]
    .concat(page.js.map((m) => read(`./${m}.js`)))
    .join('\n');
  let content = rawContents[page.id];
  for (const [k, v] of Object.entries(totals)) content = content.split(`{{${k}}}`).join(String(v));
  let html = template
    .replace('{{TITLE}}', () => page.title)
    .replace('{{DESC}}', () => page.desc)
    .replace('{{PAGE_ID}}', () => page.id)
    .replace('{{PAGE_LABEL}}', () => page.label)
    .replace('{{TOTAL_PAGES}}', () => String(totals.TOTAL_PAGES))
    .replace('<!--__NAV__-->', () => buildNav(page))
    .replace('<!--__CONTENT__-->', () => content)
    .replace('<!--__PAGER__-->', () => buildPager(page));
  // Los tokens de CSS/JS se sustituyen al final y con función para no interpretar $& del código.
  html = html
    .replace('/*__STYLE__*/', () => style)
    .replace('/*__APP__*/', () => js);
  const out = new URL(`../${page.file}`, import.meta.url);
  writeFileSync(out, html);
  built++;
  console.log(`${page.file.padEnd(22)} ${(html.length / 1024).toFixed(1).padStart(7)} kB`);
}
console.log(`\n${built} páginas · ${totals.TOTAL_RECIPES} recetas · ${totals.TOTAL_DEMOS} demos · ${totals.TOTAL_CARTS} carts · ${totals.TOTAL_CODE} paneles de código`);
