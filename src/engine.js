/* ============================================================
   Motor de demos en canvas + utilidades PICO-8 (paleta, fuente
   3x5, sprites, patrones de trama FILLP, cartuchos .p8).
   ============================================================ */
(() => {
  'use strict';

  /* Paleta oficial de PICO-8 (16 colores) */
  const P8 = [
    '#000000', '#1d2b53', '#7e2553', '#008751',
    '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8',
    '#ff004d', '#ffa300', '#ffec27', '#00e436',
    '#29adff', '#83769c', '#ff77a8', '#ffccaa',
  ];
  window.P8 = P8;
  window.P8_CART_GFX = window.P8_CART_GFX || {};

  /* ---------- fuente 3x5 ---------- */
  const FONT = {
    ' ': ['000', '000', '000', '000', '000'],
    'A': ['010', '101', '111', '101', '101'],
    'B': ['110', '101', '110', '101', '110'],
    'C': ['011', '100', '100', '100', '011'],
    'D': ['110', '101', '101', '101', '110'],
    'E': ['111', '100', '110', '100', '111'],
    'F': ['111', '100', '110', '100', '100'],
    'G': ['011', '100', '101', '101', '011'],
    'H': ['101', '101', '111', '101', '101'],
    'I': ['111', '010', '010', '010', '111'],
    'J': ['001', '001', '001', '101', '010'],
    'K': ['101', '101', '110', '101', '101'],
    'L': ['100', '100', '100', '100', '111'],
    'M': ['101', '111', '111', '101', '101'],
    'N': ['110', '101', '101', '101', '101'],
    'O': ['010', '101', '101', '101', '010'],
    'P': ['110', '101', '110', '100', '100'],
    'Q': ['010', '101', '101', '110', '011'],
    'R': ['110', '101', '110', '101', '101'],
    'S': ['011', '100', '010', '001', '110'],
    'T': ['111', '010', '010', '010', '010'],
    'U': ['101', '101', '101', '101', '111'],
    'V': ['101', '101', '101', '101', '010'],
    'W': ['101', '101', '111', '111', '101'],
    'X': ['101', '101', '010', '101', '101'],
    'Y': ['101', '101', '010', '010', '010'],
    'Z': ['111', '001', '010', '100', '111'],
    '0': ['111', '101', '101', '101', '111'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['110', '001', '010', '100', '111'],
    '3': ['110', '001', '010', '001', '110'],
    '4': ['101', '101', '111', '001', '001'],
    '5': ['111', '100', '110', '001', '110'],
    '6': ['011', '100', '111', '101', '111'],
    '7': ['111', '001', '010', '010', '010'],
    '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '110'],
    '.': ['000', '000', '000', '000', '010'],
    ',': ['000', '000', '000', '010', '100'],
    ':': ['000', '010', '000', '010', '000'],
    '!': ['010', '010', '010', '000', '010'],
    '?': ['110', '001', '010', '000', '010'],
    '-': ['000', '000', '111', '000', '000'],
    '+': ['000', '010', '111', '010', '000'],
    '/': ['001', '001', '010', '100', '100'],
    '%': ['101', '001', '010', '100', '101'],
    '=': ['000', '111', '000', '111', '000'],
    '(': ['010', '100', '100', '100', '010'],
    ')': ['010', '001', '001', '001', '010'],
    '[': ['110', '100', '100', '100', '110'],
    ']': ['011', '001', '001', '001', '011'],
    '#': ['101', '111', '101', '111', '101'],
    '_': ['000', '000', '000', '000', '111'],
    "'": ['010', '010', '000', '000', '000'],
    '*': ['000', '101', '010', '101', '000'],
    '>': ['100', '010', '001', '010', '100'],
    '<': ['001', '010', '100', '010', '001'],
  };
  const FONT_MISSING = ['111', '101', '101', '101', '111'];

  function drawText(ctx, str, x, y, color, scale = 1) {
    str = String(str).toUpperCase();
    ctx.fillStyle = typeof color === 'number' ? P8[color] : color;
    let cx = Math.round(x);
    const cy = Math.round(y);
    for (const ch of str) {
      const g = FONT[ch] || FONT_MISSING;
      for (let row = 0; row < 5; row++) {
        const line = g[row];
        for (let col = 0; col < 3; col++) {
          if (line[col] === '1') ctx.fillRect(cx + col * scale, cy + row * scale, scale, scale);
        }
      }
      cx += 4 * scale;
    }
  }
  const textWidth = (str, scale = 1) => String(str).length * 4 * scale - scale;

  /* ---------- sprites ---------- */
  function makeSprite(rows) {
    const h = rows.length, w = rows[0].length;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let i = 0; i < w; i++) {
        const ch = rows[y][i];
        if (ch === '.' || ch === ' ') continue;
        x.fillStyle = P8[parseInt(ch, 16)] || '#f0f';
        x.fillRect(i, y, 1, 1);
      }
    }
    return c;
  }
  function drawSprite(ctx, spr, x, y, flipX = false, flipY = false) {
    const w = spr.width, h = spr.height;
    ctx.save();
    ctx.translate(Math.round(x) + (flipX ? w : 0), Math.round(y) + (flipY ? h : 0));
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    ctx.drawImage(spr, 0, 0);
    ctx.restore();
  }

  /* ---------- tramas 4x4 (FILLP) ---------- */
  function bitsFromInt(n) {
    const bits = [];
    for (let i = 0; i < 16; i++) bits.push(Boolean(n & (1 << (15 - i))));
    return bits;
  }
  function intFromBits(bits) {
    let n = 0;
    for (let i = 0; i < 16; i++) if (bits[i]) n |= (1 << (15 - i));
    return n;
  }
  /* Crea un patrón repetible 4x4 (anclado al origen del canvas). */
  function makePattern(ctx, bits, colorA, colorB, transparentB = false) {
    const tile = document.createElement('canvas');
    tile.width = 4; tile.height = 4;
    const t = tile.getContext('2d');
    for (let i = 0; i < 16; i++) {
      const x = i % 4, y = (i / 4) | 0;
      if (bits[i]) { t.fillStyle = colorA; t.fillRect(x, y, 1, 1); }
      else if (!transparentB && colorB) { t.fillStyle = colorB; t.fillRect(x, y, 1, 1); }
    }
    return ctx.createPattern(tile, 'repeat');
  }

  /* Genera las 8 primeras filas de __gfx__ (4 sprites de 8x8: 0..3). */
  function makeGfx4(frames) {
    const rows = [];
    for (let y = 0; y < 8; y++) {
      let row = '';
      for (let s = 0; s < 4; s++) {
        const line = (frames[s] && frames[s][y] ? frames[s][y] : '........');
        row += line.replace(/\./g, '0').slice(0, 8).padEnd(8, '0');
      }
      rows.push(row.padEnd(128, '0'));
    }
    return rows;
  }
  window.P8H = { drawText, textWidth, makeSprite, drawSprite, makePattern, bitsFromInt, intFromBits, makeGfx4 };

  /* ---------- registro de demos ---------- */
  const defs = {};
  function defineDemo(id, def) { defs[id] = def; }
  window.__gdmDefineDemo = defineDemo;

  const KEY_CODES = new Set([
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter', 'Tab',
    'ShiftLeft', 'ShiftRight',
    'KeyA', 'KeyB', 'KeyC', 'KeyD', 'KeyE', 'KeyF', 'KeyG', 'KeyH', 'KeyI', 'KeyJ', 'KeyK', 'KeyL', 'KeyM',
    'KeyN', 'KeyO', 'KeyP', 'KeyQ', 'KeyR', 'KeyS', 'KeyT', 'KeyU', 'KeyV', 'KeyW', 'KeyX', 'KeyY', 'KeyZ',
    'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5',
  ]);
  const BTN_CODES = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyZ', 'KeyX'];

  function bootDemos() {
    window.__gdmDemos = window.__gdmDemos || {};
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    document.querySelectorAll('[data-demo]').forEach((root) => {
      const id = root.dataset.demo;
      const def = defs[id];
      const canvas = root.querySelector('canvas');
      if (!canvas) return;
      if (!def) { console.warn('[gdm] demo sin definición:', id); return; }

      const ctx = canvas.getContext('2d');
      const [W, H] = def.size || [128, 128];
      canvas.width = W; canvas.height = H;
      canvas.classList.toggle('pixel', def.pixel !== false);
      ctx.imageSmoothingEnabled = def.pixel === false;

      const interactive = !!def.keys;
      if (interactive) {
        canvas.tabIndex = 0;
        canvas.setAttribute('role', 'application');
        canvas.setAttribute('aria-label', def.label || 'Demo interactiva');
      }

      const keys = new Set();
      const vkeys = new Set();
      let prev = new Set();
      const pointer = { x: W / 2, y: H / 2, down: false, inside: false };
      const clickHandlers = [];
      const paramHandlers = [];

      const q = (name) => root.querySelector('[data-param="' + name + '"]');
      const env = {
        root, canvas, ctx, W, H, P8, pointer, q,
        down: (code) => keys.has(code) || vkeys.has(code),
        just: (code) => (keys.has(code) || vkeys.has(code)) && !prev.has(code),
        btn: (i) => keys.has(BTN_CODES[i]) || vkeys.has(BTN_CODES[i]),
        btnp: (i) => (keys.has(BTN_CODES[i]) || vkeys.has(BTN_CODES[i])) && !prev.has(BTN_CODES[i]),
        val: (name, d) => {
          const el = q(name);
          if (!el) return d;
          if (el.type === 'checkbox') return el.checked;
          if (el.type === 'range' || el.type === 'number') return parseFloat(el.value);
          return el.value;
        },
        flag: (name, d = true) => {
          const el = q(name);
          return el ? (el.type === 'checkbox' ? el.checked : true) : d;
        },
        onParam: (name, ev, fn) => {
          const el = q(name);
          if (!el) return;
          el.addEventListener(ev, fn);
          paramHandlers.push([el, ev, fn]);
        },
        onPointerDown: (fn) => clickHandlers.push(fn),
        // helpers de dibujo PICO-8
        text: (s, x, y, c, sc = 1) => drawText(ctx, s, x, y, c, sc),
        sprite: (art, x, y, fx = false, fy = false) => drawSprite(ctx, art, x, y, fx, fy),
        // color con paleta remapeada
        pal: (idx, map) => P8[map ? map[idx] : idx],
      };

      function logical(e) {
        const r = canvas.getBoundingClientRect();
        return {
          x: (e.clientX - r.left) / r.width * W,
          y: (e.clientY - r.top) / r.height * H,
        };
      }

      /* teclado */
      if (interactive) {
        canvas.addEventListener('keydown', (e) => {
          if (!KEY_CODES.has(e.code)) return;
          e.preventDefault();
          keys.add(e.code);
        });
        canvas.addEventListener('keyup', (e) => {
          if (KEY_CODES.has(e.code)) { e.preventDefault(); keys.delete(e.code); }
        });
        canvas.addEventListener('blur', () => keys.clear());
        canvas.addEventListener('focus', () => root.classList.add('focus'));
        canvas.addEventListener('blur', () => root.classList.remove('focus'));
      }

      /* ratón / táctil */
      canvas.addEventListener('pointermove', (e) => {
        const p = logical(e);
        pointer.x = p.x; pointer.y = p.y; pointer.inside = true;
      });
      canvas.addEventListener('pointerleave', () => { pointer.inside = false; });
      canvas.addEventListener('pointerdown', (e) => {
        const p = logical(e);
        pointer.x = p.x; pointer.y = p.y; pointer.down = true; pointer.inside = true;
        if (interactive) canvas.focus({ preventScroll: true });
        clickHandlers.forEach((fn) => fn(p.x, p.y, e));
        if (def.preventDefault !== false) e.preventDefault();
      });
      window.addEventListener('pointerup', () => { pointer.down = false; });
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      /* mando táctil */
      const padBtns = root.querySelectorAll('.pad button[data-key]');
      padBtns.forEach((b) => {
        const code = b.dataset.key;
        const press = (e) => { e.preventDefault(); vkeys.add(code); b.classList.add('down'); if (interactive) canvas.focus({ preventScroll: true }); };
        const release = (e) => { if (e) e.preventDefault(); vkeys.delete(code); b.classList.remove('down'); };
        b.addEventListener('pointerdown', press);
        b.addEventListener('pointerup', release);
        b.addEventListener('pointercancel', release);
        b.addEventListener('pointerleave', release);
      });

      /* ciclo de vida */
      let api;
      try {
        api = def.create(env) || {};
      } catch (err) {
        console.error('[gdm] error creando demo', id, err);
        root.insertAdjacentHTML('beforeend', '<p class="demo-hint" style="color:#ff7b7b">Error al iniciar la demo (ver consola).</p>');
        return;
      }
      if (typeof api.draw !== 'function') api.draw = () => {};

      const fps = def.fps || 30;
      const stepMs = 1000 / fps;
      let running = false, visible = false, raf = 0, last = 0, acc = 0, ticks = 0;
      const record = { root, canvas, env, api, ticks: () => ticks, running: () => running };
      // Gancho de depuración/pruebas: un tick síncrono idéntico al del bucle real.
      record.step = (dt) => {
        api.update(env, typeof dt === 'number' ? dt : stepMs / 1000);
        prev = snapshotKeys();
        ticks++;
        api.draw(env);
      };
      window.__gdmDemos[id] = record;

      function snapshotKeys() {
        const s = new Set(keys);
        vkeys.forEach((k) => s.add(k));
        return s;
      }
      function frame(ts) {
        if (!running) return;
        raf = requestAnimationFrame(frame);
        if (!last) last = ts;
        let dt = ts - last;
        last = ts;
        if (dt > 250) dt = stepMs;
        acc += dt;
        let guard = 0;
        while (acc >= stepMs && guard++ < 4) {
          const t0 = performance.now();
          try { api.update(env, stepMs / 1000); } catch (err) {
            console.error('[gdm] error en update', id, err);
            stop(); return;
          }
          prev = snapshotKeys();
          ticks++;
          acc -= stepMs;
          if (performance.now() - t0 > 60) { acc = 0; break; } // no acumular retraso
        }
        if (acc > stepMs * 4) acc = 0;
        try { api.draw(env); } catch (err) {
          console.error('[gdm] error en draw', id, err);
          stop();
        }
      }
      function start() {
        if (running) return;
        running = true; last = 0; acc = 0;
        raf = requestAnimationFrame(frame);
      }
      function stop() {
        running = false;
        cancelAnimationFrame(raf);
      }

      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          visible = entries[0].isIntersecting;
          if (visible) start(); else stop();
        }, { rootMargin: '140px 0px' });
        io.observe(root);
      } else {
        start();
      }

      // primer dibujo inmediato para que no esté en blanco mientras carga
      try { api.draw(env); } catch (err) { console.error('[gdm] error en draw inicial', id, err); }

      record.restart = () => { acc = 0; last = 0; if (visible) start(); };
      void reduceMotion;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootDemos);
  else bootDemos();
})();
