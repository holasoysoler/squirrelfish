/* ============================================================
   Demos PICO-8: movimiento, salto, tiles, cámara, animación,
   disparos, paleta/luz y dithering. Todos a 128x128 y 30 fps.
   ============================================================ */
(() => {
  'use strict';
  const P8 = window.P8;
  const H = window.P8H;
  const define = window.__gdmDefineDemo;
  const { drawText, textWidth, makeSprite, drawSprite, makePattern, bitsFromInt, intFromBits } = H;

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const circ = (ctx, x, y, r, col) => {
    ctx.fillStyle = typeof col === 'number' ? P8[col] : col;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  };
  const pad2 = (n) => (n < 10 ? '0' + n : '' + n);

  /* ============================================================
     1 · Movimiento en 8 direcciones (aceleración / fricción)
     ============================================================ */
  define('p8-move', {
    fps: 30, size: [128, 128], keys: true,
    create(env) {
      const st = { x: 64, y: 64, vx: 0, vy: 0, face: 1, trail: [] };
      const reset = () => { st.x = 64; st.y = 64; st.vx = 0; st.vy = 0; st.trail.length = 0; };
      env.onParam('reset', 'click', reset);
      return {
        state: st,
        update() {
          const accel = env.flag('accel', true) ? 0.25 : 1;
          let dx = (env.btn(1) ? 1 : 0) - (env.btn(0) ? 1 : 0);
          let dy = (env.btn(3) ? 1 : 0) - (env.btn(2) ? 1 : 0);
          if (dx !== 0) st.face = dx < 0 ? -1 : 1;
          // normalizar la diagonal: (1,1) no puede ser 1.41 veces más rápido
          if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }
          const SPD = 2.0;
          // la velocidad persigue a la deseada: 0.25 = inercia, 1 = directo
          st.vx += (dx * SPD - st.vx) * accel;
          st.vy += (dy * SPD - st.vy) * accel;
          if (Math.abs(st.vx) < 0.01) st.vx = 0;
          if (Math.abs(st.vy) < 0.01) st.vy = 0;
          // recortar a los límites de pantalla (si topa, mata esa velocidad)
          const nx = clamp(st.x + st.vx, 6, 121);
          const ny = clamp(st.y + st.vy, 20, 121);
          if (nx !== st.x + st.vx) st.vx = 0;
          if (ny !== st.y + st.vy) st.vy = 0;
          st.x = nx; st.y = ny;
          st.trail.unshift({ x: st.x, y: st.y });
          if (st.trail.length > 7) st.trail.pop();
        },
        draw() {
          const ctx = env.ctx;
          ctx.fillStyle = P8[1]; ctx.fillRect(0, 0, 128, 128);
          ctx.fillStyle = P8[2];
          for (let gy = 20; gy < 128; gy += 16) for (let gx = 4; gx < 128; gx += 16) ctx.fillRect(gx, gy, 1, 1);
          // estela
          for (let i = st.trail.length - 1; i >= 1; i--) {
            const t = st.trail[i];
            circ(ctx, t.x, t.y, Math.max(0.5, 4 - i * 0.55), i % 2 ? 2 : 13);
          }
          // vector velocidad
          ctx.strokeStyle = P8[11]; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(st.x, st.y); ctx.lineTo(st.x + st.vx * 7, st.y + st.vy * 7); ctx.stroke();
          // jugador
          circ(ctx, st.x, st.y, 6, 14);
          circ(ctx, st.x, st.y, 5, 7);
          ctx.fillStyle = P8[8];
          ctx.fillRect(Math.round(st.x) + st.face * 2 - 1, Math.round(st.y) - 2, 2, 2);
          // HUD
          drawText(ctx, '8 DIRECCIONES', 4, 3, 6);
          drawText(ctx, 'VEL ' + Math.hypot(st.vx, st.vy).toFixed(2), 4, 112, 10);
          drawText(ctx, env.flag('accel', true) ? 'ACEL+FRIC' : 'DIRECTO', 66, 112, 11);
          drawText(ctx, 'X' + Math.round(st.x) + ' Y' + Math.round(st.y), 4, 120, 6);
        },
      };
    },
  });

  /* ============================================================
     2 · Entrada: btn() vs btnp() (mando virtual + auto-repetición)
     ============================================================ */
  define('p8-input', {
    fps: 30, size: [128, 128], keys: true,
    create(env) {
      const st = { held: new Array(6).fill(false), just: new Array(6).fill(false), counter: new Array(6).fill(0), pulses: 0, flash: 0 };
      const rects = [
        [8, 54, 20, 20, 'IZQ'],   // 0
        [48, 54, 20, 20, 'DER'],  // 1
        [28, 34, 20, 20, 'ARR'],  // 2
        [28, 74, 20, 20, 'ABA'],  // 3
      ];
      const circles = [
        [96, 48, 13, 'O'],        // 4
        [96, 82, 13, 'X'],        // 5
      ];
      function hit(x, y) {
        for (const [bx, by, bw, bh, , i] of rects.map((r, i) => [...r, i])) {
          if (x >= bx && x <= bx + bw && y >= by && y <= by + bh) return i;
        }
        for (let i = 0; i < circles.length; i++) {
          const [cx, cy, r] = circles[i];
          if (Math.hypot(x - cx, y - cy) <= r) return 4 + i;
        }
        return -1;
      }
      return {
        state: st,
        update() {
          const pointerBtn = env.pointer.down ? hit(env.pointer.x, env.pointer.y) : -1;
          const prevHeld = st.held.slice();
          for (let i = 0; i < 6; i++) {
            const held = env.btn(i) || pointerBtn === i;
            st.held[i] = held;
            st.just[i] = false;
            if (held && !prevHeld[i]) {
              // pulsación inicial: btnp() devuelve true este frame
              st.just[i] = true;
              st.counter[i] = 15; // 15 frames antes de la primera repetición
              st.pulses++;
            } else if (held && prevHeld[i]) {
              // mantenido: btnp() repite a los 15 frames y luego cada 4
              st.counter[i]--;
              if (st.counter[i] <= 0) { st.just[i] = true; st.counter[i] = 4; st.pulses++; }
            } else {
              st.counter[i] = 0;
            }
          }
          if (st.just.some(Boolean)) st.flash = 3;
          if (st.flash > 0) st.flash--;
        },
        draw() {
          const ctx = env.ctx;
          ctx.fillStyle = P8[1]; ctx.fillRect(0, 0, 128, 128);
          // bitfield: bit i = botón i
          let bits = 0;
          for (let i = 0; i < 6; i++) if (st.held[i]) bits |= (1 << i);
          drawText(ctx, 'BTN() 0B' + bits.toString(2).padStart(6, '0'), 4, 4, 10);
          drawText(ctx, 'BTNP() PULSOS ' + pad2(st.pulses), 4, 12, st.flash > 0 ? 11 : 6);
          // D-pad
          for (const [bx, by, bw, bh, label] of rects) {
            const i = rects.findIndex((r) => r[0] === bx && r[1] === by);
            ctx.fillStyle = st.held[i] ? P8[14] : P8[2];
            ctx.fillRect(bx, by, bw, bh);
            ctx.strokeStyle = st.just[i] ? P8[7] : P8[13]; ctx.lineWidth = 1;
            ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
            drawText(ctx, label, bx + 5, by + 8, st.held[i] ? 0 : 6);
          }
          // botones redondos
          for (let i = 0; i < circles.length; i++) {
            const [cx, cy, r, label] = circles[i];
            const on = st.held[4 + i];
            circ(ctx, cx, cy, r, on ? P8[14] : P8[2]);
            ctx.strokeStyle = st.just[4 + i] ? P8[7] : P8[13];
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(cx, cy, r - 0.5, 0, Math.PI * 2); ctx.stroke();
            drawText(ctx, label, cx - 1, cy - 2, on ? 0 : 6, 1);
          }
          drawText(ctx, 'FLECHAS + Z/X', 4, 105, 6);
          drawText(ctx, 'MANTEN = BTN', 4, 113, 13);
          drawText(ctx, 'TOCA = BTNP', 76, 113, 13);
        },
      };
    },
  });

  /* ============================================================
     3 · Salto, gravedad, coyote time y buffer de salto
     ============================================================ */
  define('p8-jump', {
    fps: 30, size: [128, 128], keys: true,
    create(env) {
      const plats = [
        { x: 0, y: 112, w: 128 },
        { x: 20, y: 88, w: 34 },
        { x: 74, y: 72, w: 30 },
        { x: 106, y: 92, w: 22 },
      ];
      const st = { x: 8, y: 104, vx: 0, vy: 0, ground: true, coyote: 0, buf: 0, cut: false, landFlash: 0, jumpMsg: null, jumps: 0, lastType: '' };
      const reset = () => Object.assign(st, { x: 8, y: 104, vx: 0, vy: 0, ground: true, coyote: 0, buf: 0, cut: false, landFlash: 0, jumpMsg: null, jumps: 0, lastType: '' });
      env.onParam('reset', 'click', reset);
      return {
        state: st,
        update() {
          const G = 0.32, JUMP = -4.6, MAXFALL = 6, MOVE = 1.6;
          const COYOTE = env.val('coyote', 6);
          const BUFFER = env.val('buffer', 6);
          const jumpDown = env.down('KeyZ');
          const jumpPressed = env.just('KeyZ');

          // — horizontal: directo y con límites
          st.vx = ((env.btn(1) ? 1 : 0) - (env.btn(0) ? 1 : 0)) * MOVE;
          st.x = clamp(st.x + st.vx, 0, 120);

          // — buffer: recuerda la pulsación unos frames
          if (jumpPressed) st.buf = BUFFER;

          // — ¿saltar? suelo/coyote + pulsación/buffer
          const canJump = (st.ground && jumpPressed) || (st.coyote > 0 && st.buf > 0);
          if (canJump) {
            let tipo = 'SALTO';
            if (!st.ground) tipo = jumpPressed ? 'COYOTE' : 'BUFFER';
            st.lastType = tipo;
            st.jumpMsg = { text: tipo, ttl: 20 };
            st.vy = JUMP; st.ground = false; st.cut = false;
            st.coyote = 0; st.buf = 0; st.jumps++;
          }
          if (st.buf > 0) st.buf--;

          // — salto variable: soltar antes corta el impulso
          if (!jumpDown && st.vy < -1.6 && !st.cut) { st.vy = -1.6; st.cut = true; }

          // — gravedad e integración
          st.vy = Math.min(st.vy + G, MAXFALL);
          const prevFeet = st.y + 8;
          st.y += st.vy;

          // — aterrizar: solo la cara de arriba de cada plataforma
          let landed = false;
          if (st.vy >= 0) {
            for (const pl of plats) {
              if (st.x + 8 > pl.x && st.x < pl.x + pl.w) {
                const feet = st.y + 8;
                if (prevFeet <= pl.y + 0.001 && feet >= pl.y) {
                  st.y = pl.y - 8; st.vy = 0; landed = true; break;
                }
              }
            }
          }
          const wasGround = st.ground;
          st.ground = landed;
          if (landed) {
            if (!wasGround) st.landFlash = 4;
            st.coyote = COYOTE;
          } else if (st.coyote > 0) {
            st.coyote--;
          }
          if (st.landFlash > 0) st.landFlash--;
          if (st.jumpMsg && --st.jumpMsg.ttl <= 0) st.jumpMsg = null;
        },
        draw() {
          const ctx = env.ctx;
          ctx.fillStyle = P8[1]; ctx.fillRect(0, 0, 128, 128);
          // estrellas fijas
          ctx.fillStyle = P8[13];
          [[10, 10], [40, 18], [68, 6], [98, 22], [118, 10], [26, 34], [86, 38], [56, 26], [14, 46], [112, 42]].forEach(([x, y]) => ctx.fillRect(x, y, 1, 1));
          // luna
          circ(ctx, 108, 22, 7, 10);
          circ(ctx, 104, 19, 6, 1);
          // plataformas
          for (const pl of plats) {
            ctx.fillStyle = P8[5]; ctx.fillRect(pl.x, pl.y, pl.w, 128 - pl.y);
            ctx.fillStyle = P8[6]; ctx.fillRect(pl.x, pl.y, pl.w, 1);
            ctx.fillStyle = P8[13];
            for (let d = pl.x + 3; d < pl.x + pl.w - 1; d += 7) ctx.fillRect(d, pl.y + 5, 2, 1);
            ctx.fillStyle = P8[3];
            for (let d = pl.x + 6; d < pl.x + pl.w - 2; d += 9) ctx.fillRect(d, pl.y + 11, 1, 1);
          }
          // jugador (aplastado un poco al aterrizar)
          const squash = st.landFlash > 0 ? 1 : 0;
          const px = Math.round(st.x), py = Math.round(st.y);
          ctx.fillStyle = P8[0]; ctx.fillRect(px - 1 + squash, py + 7, 10 - squash * 2, 1);
          ctx.fillStyle = P8[14]; ctx.fillRect(px, py + squash, 8, 8 - squash);
          ctx.fillStyle = P8[15]; ctx.fillRect(px + 1, py + squash, 6, 1);
          ctx.fillStyle = P8[0];
          ctx.fillRect(px + (st.vx < 0 ? 1 : 4), py + 2 + squash, 2, 2);
          ctx.fillRect(px + (st.vx < 0 ? 4 : 1), py + 2 + squash, 1, 2);
          ctx.fillStyle = P8[8];
          ctx.fillRect(px, py + 7, 3, 1); ctx.fillRect(px + 5, py + 7, 3, 1);
          // indicadores
          const coyOn = !st.ground && st.coyote > 0;
          drawText(ctx, 'COYOTE ' + Math.max(0, st.coyote), 4, 4, coyOn ? 11 : 6);
          drawText(ctx, 'BUFFER ' + Math.max(0, st.buf), 4, 12, st.buf > 0 ? 10 : 6);
          if (st.jumpMsg) {
            const w = textWidth(st.jumpMsg.text);
            const mx = clamp(px + 4 - w / 2, 2, 126 - w);
            drawText(ctx, st.jumpMsg.text, mx, Math.max(24, py - 10), st.jumpMsg.text === 'SALTO' ? 7 : 11);
          }
          drawText(ctx, 'Z SALTAR', 88, 120, 13);
        },
      };
    },
  });

  /* ============================================================
     4 · Colisión con mapa de tiles (resolución por eje)
     ============================================================ */
  const TILEMAP = [
    '################',
    '#..............#',
    '#..###..###....#',
    '#....#....#....#',
    '#....#....#....#',
    '#.####....####.#',
    '#..............#',
    '#..####..####..#',
    '#..#........#..#',
    '#..#..####..#..#',
    '#.....#..#.....#',
    '#######..#######',
    '#..............#',
    '#..###..###....#',
    '#..............#',
    '################',
  ];
  const GOAL_TX = 14, GOAL_TY = 14;

  define('p8-tiles', {
    fps: 30, size: [128, 128], keys: true,
    create(env) {
      const hit = (x, y) => {
        const pts = [[x, y], [x + 5, y], [x, y + 5], [x + 5, y + 5]];
        for (const [px, py] of pts) {
          const tx = Math.floor(px / 8), ty = Math.floor(py / 8);
          if (tx < 0 || ty < 0 || tx >= 16 || ty >= 16) return true;
          if (TILEMAP[ty][tx] === '#') return true;
        }
        return false;
      };
      const st = { x: 12, y: 12, vx: 0, vy: 0, win: false, bump: 0, t: 0, hits: 0 };
      const reset = () => Object.assign(st, { x: 12, y: 12, vx: 0, vy: 0, win: false, bump: 0, hits: 0 });
      env.onParam('reset', 'click', reset);
      return {
        state: st,
        update() {
          st.t++;
          if (env.just('KeyZ')) reset();
          if (st.bump > 0) st.bump--;
          let dx = (env.btn(1) ? 1 : 0) - (env.btn(0) ? 1 : 0);
          let dy = (env.btn(3) ? 1 : 0) - (env.btn(2) ? 1 : 0);
          if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }
          const SPD = 1.7, ACC = 0.35;
          st.vx += (dx * SPD - st.vx) * ACC;
          st.vy += (dy * SPD - st.vy) * ACC;
          if (Math.abs(st.vx) < 0.02) st.vx = 0;
          if (Math.abs(st.vy) < 0.02) st.vy = 0;

          // eje X
          st.x += st.vx;
          if (hit(st.x, st.y)) {
            let guard = 0;
            while (hit(st.x, st.y) && guard++ < 20) st.x -= Math.sign(st.vx) * 0.5;
            if (Math.abs(st.vx) > 0.4) { st.bump = 4; st.hits++; }
            st.vx = 0;
          }
          // eje Y (separado: así se desliza a lo largo de las paredes)
          st.y += st.vy;
          if (hit(st.x, st.y)) {
            let guard = 0;
            while (hit(st.x, st.y) && guard++ < 20) st.y -= Math.sign(st.vy) * 0.5;
            if (Math.abs(st.vy) > 0.4) { st.bump = 4; st.hits++; }
            st.vy = 0;
          }
          // meta: tile (14,14)
          const ctx0 = Math.floor((st.x + 3) / 8), cty = Math.floor((st.y + 3) / 8);
          if (ctx0 === GOAL_TX && cty === GOAL_TY) st.win = true;
        },
        draw() {
          const ctx = env.ctx;
          ctx.fillStyle = P8[0]; ctx.fillRect(0, 0, 128, 128);
          for (let ty = 0; ty < 16; ty++) {
            for (let tx = 0; tx < 16; tx++) {
              const ch = TILEMAP[ty][tx];
              const x = tx * 8, y = ty * 8;
              if (ch === '#') {
                ctx.fillStyle = P8[5]; ctx.fillRect(x, y, 8, 8);
                ctx.fillStyle = P8[6]; ctx.fillRect(x, y, 8, 1);
                ctx.fillStyle = P8[13];
                ctx.fillRect(x, y + 7, 8, 1);
                ctx.fillRect(x + 3, y + 3, 2, 1);
              } else {
                ctx.fillStyle = ((tx + ty) & 1) ? P8[1] : P8[0];
                ctx.fillRect(x, y, 8, 8);
                if ((tx + ty) & 1) ctx.fillStyle = P8[2];
                if ((tx + ty) & 1) ctx.fillRect(x + 3, y + 3, 1, 1);
              }
            }
          }
          // meta
          const gx = GOAL_TX * 8 + 4, gy = GOAL_TY * 8 + 4;
          const pulse = Math.floor(st.t / 8) % 2;
          ctx.fillStyle = P8[pulse ? 10 : 11];
          ctx.fillRect(gx - 1, gy - 4, 2, 8); ctx.fillRect(gx - 4, gy - 1, 8, 2);
          ctx.fillStyle = P8[7]; ctx.fillRect(gx - 1, gy - 1, 2, 2);
          // jugador
          const px = Math.round(st.x), py = Math.round(st.y);
          if (st.bump > 0) {
            ctx.strokeStyle = P8[8]; ctx.lineWidth = 1;
            ctx.strokeRect(px - 1.5, py - 1.5, 9, 9);
          }
          ctx.fillStyle = P8[14]; ctx.fillRect(px, py, 6, 6);
          ctx.fillStyle = P8[7]; ctx.fillRect(px + 1, py + 1, 4, 2);
          ctx.fillStyle = P8[0]; ctx.fillRect(px + 1, py + 3, 1, 1); ctx.fillRect(px + 4, py + 3, 1, 1);
          // caja de colisión (opcional)
          if (env.flag('hitbox', false)) {
            ctx.strokeStyle = P8[12]; ctx.lineWidth = 1;
            ctx.strokeRect(px + 0.5, py + 0.5, 5, 5);
            ctx.fillStyle = P8[11];
            [[px, py], [px + 5, py], [px, py + 5], [px + 5, py + 5]].forEach(([hx, hy]) => ctx.fillRect(hx, hy, 1, 1));
          }
          // HUD
          drawText(ctx, 'TILES', 4, 3, 6);
          drawText(ctx, 'Z REINICIAR', 68, 120, 13);
          if (st.win) {
            ctx.fillStyle = P8[1]; ctx.fillRect(18, 50, 92, 28);
            ctx.strokeStyle = P8[11]; ctx.lineWidth = 1; ctx.strokeRect(18.5, 50.5, 91, 27);
            drawText(ctx, 'LLEGASTE!', 38, 56, 11, 2);
            drawText(ctx, 'Z: OTRA VEZ', 46, 69, 6);
          }
        },
      };
    },
  });

  /* ============================================================
     5 · Cámara que sigue al jugador y se recorta al mapa
     ============================================================ */
  define('p8-camera', {
    fps: 30, size: [128, 128], keys: true,
    create(env) {
      const MW = 40, MH = 24; // 320 x 192 px
      const tileAt = (tx, ty) => {
        if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return 1;
        if (tx === 0 || ty === 0 || tx === MW - 1 || ty === MH - 1) return 1;
        return 0;
      };
      const st = { x: 150, y: 96, camX: 0, camY: 0, t: 0 };
      const reset = () => { st.x = 150; st.y = 96; };
      env.onParam('reset', 'click', reset);
      return {
        state: st,
        update() {
          st.t++;
          let dx = (env.btn(1) ? 1 : 0) - (env.btn(0) ? 1 : 0);
          let dy = (env.btn(3) ? 1 : 0) - (env.btn(2) ? 1 : 0);
          if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }
          st.x = clamp(st.x + dx * 1.9, 8, MW * 8 - 16);
          st.y = clamp(st.y + dy * 1.9, 8, MH * 8 - 16);
          // cámara centrada en el jugador, sin salirse del mapa
          st.camX = clamp(st.x + 4 - 64, 0, MW * 8 - 128);
          st.camY = clamp(st.y + 4 - 64, 0, MH * 8 - 128);
        },
        draw() {
          const ctx = env.ctx;
          ctx.fillStyle = P8[0]; ctx.fillRect(0, 0, 128, 128);
          const cx = Math.floor(st.camX), cy = Math.floor(st.camY);
          const x0 = Math.floor(cx / 8), x1 = Math.floor((cx + 127) / 8);
          const y0 = Math.floor(cy / 8), y1 = Math.floor((cy + 127) / 8);
          for (let ty = y0; ty <= y1; ty++) {
            for (let tx = x0; tx <= x1; tx++) {
              const sx = tx * 8 - cx, sy = ty * 8 - cy;
              if (tileAt(tx, ty) === 1) {
                ctx.fillStyle = P8[5]; ctx.fillRect(sx, sy, 8, 8);
                ctx.fillStyle = P8[6]; ctx.fillRect(sx, sy, 8, 1);
                ctx.fillStyle = P8[13]; ctx.fillRect(sx, sy + 7, 8, 1);
              } else {
                ctx.fillStyle = ((tx + ty) & 1) ? P8[1] : P8[0];
                ctx.fillRect(sx, sy, 8, 8);
                ctx.fillStyle = ((tx + ty) & 1) ? P8[2] : P8[1];
                ctx.fillRect(sx + 3, sy + 3, 1, 1);
              }
            }
          }
          // balizas en coordenadas de mundo (para notar el desplazamiento)
          [[56, 44, 10], [236, 56, 11], [182, 152, 9], [286, 128, 14]].forEach(([wx, wy, c], k) => {
            const sx = wx - cx, sy = wy - cy;
            if (sx < -12 || sx > 140 || sy < -12 || sy > 140) return;
            const r = 5 + Math.round(Math.sin(st.t * 0.12 + k) * 1);
            circ(ctx, sx, sy, r + 2, 0);
            circ(ctx, sx, sy, r, P8[c]);
            ctx.fillStyle = P8[0]; ctx.fillRect(sx - 1, sy - r, 2, r * 2 + 1); ctx.fillRect(sx - r, sy - 1, r * 2 + 1, 2);
          });
          // jugador
          const px = Math.round(st.x - cx), py = Math.round(st.y - cy);
          ctx.fillStyle = P8[0]; ctx.fillRect(px, py + 8, 8, 1);
          ctx.fillStyle = P8[14]; ctx.fillRect(px, py, 8, 8);
          ctx.fillStyle = P8[7]; ctx.fillRect(px + 1, py + 1, 6, 2);
          ctx.fillStyle = P8[0]; ctx.fillRect(px + 1, py + 3, 1, 2); ctx.fillRect(px + 6, py + 3, 1, 2);
          // HUD
          drawText(ctx, 'CAM ' + Math.round(st.camX) + ' ' + Math.round(st.camY), 4, 4, 6);
          // minimapa (espacio de pantalla, sin cámara)
          const mx = 99, my = 4, mw = 25, mh = 15;
          ctx.fillStyle = P8[0]; ctx.fillRect(mx, my, mw, mh);
          ctx.strokeStyle = P8[6]; ctx.lineWidth = 1; ctx.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);
          ctx.strokeStyle = P8[7];
          ctx.strokeRect(mx + st.camX / 320 * mw, my + st.camY / 192 * mh, 128 / 320 * mw, 128 / 192 * mh);
          ctx.fillStyle = P8[14];
          ctx.fillRect(mx + st.x / 320 * mw - 1, my + st.y / 192 * mh - 1, 2, 2);
          drawText(ctx, 'MAPA 40X24', 4, 116, 13);
        },
      };
    },
  });

  /* ============================================================
     6 · Sprite y animación por frames + flip_x
     ============================================================ */
  const ANIM_FRAMES = [
    [
      '..eeee..',
      '.e7777e.',
      '.e7007e.',
      '.e7777e.',
      '..eeee..',
      '..e..e..',
      '..e..e..',
      '..0..0..',
    ],
    [
      '........',
      '..eeee..',
      '.e7777e.',
      '.e7007e.',
      '.e7777e.',
      '..eeee..',
      '.e....e.',
      '.0....0.',
    ],
    [
      '..eeee..',
      '.e7777e.',
      '.e7007e.',
      '.e7777e.',
      '..eeee..',
      '..e..e..',
      '..e..e..',
      '..0..0..',
    ],
    [
      '........',
      '..eeee..',
      '.e7777e.',
      '.e7007e.',
      '.e7777e.',
      '..eeee..',
      '..e..e..',
      '.0....0.',
    ],
  ];
  window.P8_CART_GFX['p8-anim'] = H.makeGfx4(ANIM_FRAMES);

  define('p8-anim', {
    fps: 30, size: [128, 128], keys: true,
    create(env) {
      const sprites = ANIM_FRAMES.map((rows) => makeSprite(rows));
      const st = { x: 56, y: 48, faceLeft: false, frame: 0, timer: 0, moving: false };
      return {
        state: st,
        update() {
          const fps = env.val('fps', 8);
          let dx = (env.btn(1) ? 1 : 0) - (env.btn(0) ? 1 : 0);
          let dy = (env.btn(3) ? 1 : 0) - (env.btn(2) ? 1 : 0);
          if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }
          st.moving = dx !== 0 || dy !== 0;
          if (dx !== 0) st.faceLeft = dx < 0;
          st.x = clamp(st.x + dx * 1.3, 2, 118);
          st.y = clamp(st.y + dy * 1.3, 26, 92);
          if (st.moving) {
            st.timer += fps / 30; // fps fotogramas por segundo a 30 fps
            if (st.timer >= 1) { st.timer -= 1; st.frame = (st.frame + 1) % 4; }
          } else {
            st.timer = 0; st.frame = 0;
          }
        },
        draw() {
          const ctx = env.ctx;
          ctx.fillStyle = P8[1]; ctx.fillRect(0, 0, 128, 128);
          // suelo de tablero
          for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 8) {
            ctx.fillStyle = ((x + y) / 8) & 1 ? P8[1] : P8[2];
            ctx.fillRect(x, y, 8, 8);
          }
          // flores decorativas
          ctx.fillStyle = P8[3];
          [[12, 28], [104, 40], [30, 70], [112, 84]].forEach(([x, y]) => { ctx.fillRect(x, y, 1, 1); ctx.fillRect(x - 1, y + 1, 3, 1); ctx.fillRect(x, y + 2, 1, 1); });
          // sombra
          ctx.fillStyle = P8[0]; ctx.beginPath(); ctx.ellipse(Math.round(st.x) + 4, Math.round(st.y) + 8, 4, 1.5, 0, 0, Math.PI * 2); ctx.fill();
          // sprite
          drawSprite(ctx, sprites[st.frame], Math.round(st.x), Math.round(st.y), st.faceLeft);
          // HUD
          drawText(ctx, 'FRAME ' + st.frame, 4, 4, 10);
          drawText(ctx, st.faceLeft ? 'FLIP_X SI' : 'FLIP_X NO', 4, 12, 6);
          // tira de fotogramas
          drawText(ctx, 'SPRITES 0..3', 60, 96, 13);
          for (let s = 0; s < 4; s++) {
            const sx = 24 + s * 20;
            ctx.fillStyle = P8[0]; ctx.fillRect(sx - 2, 104, 12, 12);
            drawSprite(ctx, sprites[s], sx, 106, st.faceLeft);
            if (s === st.frame) {
              ctx.strokeStyle = P8[10]; ctx.lineWidth = 1;
              ctx.strokeRect(sx - 2.5, 103.5, 13, 13);
            }
          }
        },
      };
    },
  });

  /* ============================================================
     7 · Disparos con btnp, tablas y partículas
     ============================================================ */
  define('p8-shoot', {
    fps: 30, size: [128, 128], keys: true,
    create(env) {
      const st = { x: 64, y: 64, dx: 1, dy: 0, bullets: [], targets: [], parts: [], score: 0, cooldown: 0, flash: 0, t: 0 };
      function spawn() {
        // aparece lejos del jugador
        let x, y, tries = 0;
        do {
          x = 16 + Math.random() * 96; y = 16 + Math.random() * 96; tries++;
        } while (Math.hypot(x - st.x, y - st.y) < 36 && tries < 20);
        st.targets.push({ x, y, vx: (Math.random() * 2 - 1) * 0.7, vy: (Math.random() * 2 - 1) * 0.7 });
      }
      const reset = () => {
        Object.assign(st, { x: 64, y: 64, dx: 1, dy: 0, score: 0, cooldown: 0, flash: 0 });
        st.bullets.length = 0; st.targets.length = 0; st.parts.length = 0;
        for (let i = 0; i < 3; i++) spawn();
      };
      reset();
      env.onParam('reset', 'click', reset);
      return {
        state: st,
        update() {
          st.t++;
          // mover
          let dx = (env.btn(1) ? 1 : 0) - (env.btn(0) ? 1 : 0);
          let dy = (env.btn(3) ? 1 : 0) - (env.btn(2) ? 1 : 0);
          if (dx !== 0 || dy !== 0) {
            const len = Math.hypot(dx, dy);
            st.dx = dx / len; st.dy = dy / len;
            st.x = clamp(st.x + st.dx * 1.7, 5, 123);
            st.y = clamp(st.y + st.dy * 1.7, 5, 123);
          }
          // disparar: btnp = una vez por pulsación
          if (st.cooldown > 0) st.cooldown--;
          if (env.btnp(4) && st.cooldown === 0) {
            st.bullets.push({ x: st.x + st.dx * 5, y: st.y + st.dy * 5, vx: st.dx * 4.2, vy: st.dy * 4.2, life: 40 });
            st.cooldown = 7;
            st.flash = 3;
          }
          if (st.flash > 0) st.flash--;
          // balas (recorrer al revés para borrar sin romper el índice)
          for (let i = st.bullets.length - 1; i >= 0; i--) {
            const b = st.bullets[i];
            b.x += b.vx; b.y += b.vy; b.life--;
            let hit = false;
            for (let j = st.targets.length - 1; j >= 0; j--) {
              const t = st.targets[j];
              if (Math.abs(b.x - t.x) < 6 && Math.abs(b.y - t.y) < 6) {
                st.targets.splice(j, 1);
                st.score++;
                hit = true;
                for (let k = 0; k < 9; k++) {
                  const a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 1.6;
                  st.parts.push({ x: t.x, y: t.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 10 + Math.floor(Math.random() * 10), c: [8, 9, 10][k % 3] });
                }
                spawn();
                break;
              }
            }
            if (hit || b.life <= 0 || b.x < 0 || b.x > 127 || b.y < 0 || b.y > 127) st.bullets.splice(i, 1);
          }
          // blancos: rebotan en el borde
          for (const t of st.targets) {
            t.x += t.vx; t.y += t.vy;
            if (t.x < 8 || t.x > 120) { t.vx *= -1; t.x = clamp(t.x, 8, 120); }
            if (t.y < 8 || t.y > 120) { t.vy *= -1; t.y = clamp(t.y, 8, 120); }
          }
          // partículas
          for (let i = st.parts.length - 1; i >= 0; i--) {
            const p = st.parts[i];
            p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.life--;
            if (p.life <= 0) st.parts.splice(i, 1);
          }
        },
        draw() {
          const ctx = env.ctx;
          ctx.fillStyle = P8[0]; ctx.fillRect(0, 0, 128, 128);
          ctx.fillStyle = P8[1];
          for (let g = 0; g < 128; g += 16) { ctx.fillRect(g, 0, 1, 128); ctx.fillRect(0, g, 128, 1); }
          // blancos
          for (const t of st.targets) {
            const x = Math.round(t.x), y = Math.round(t.y);
            ctx.fillStyle = P8[8]; ctx.fillRect(x - 4, y - 4, 8, 8);
            ctx.fillStyle = P8[14]; ctx.fillRect(x - 4, y - 4, 8, 2);
            ctx.fillStyle = P8[7]; ctx.fillRect(x - 2, y - 1, 1, 2); ctx.fillRect(x + 1, y - 1, 1, 2);
            ctx.fillStyle = P8[0]; ctx.fillRect(x - 1, y + 2, 2, 1);
          }
          // partículas
          for (const p of st.parts) { ctx.fillStyle = P8[p.c]; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
          // balas
          for (const b of st.bullets) {
            ctx.fillStyle = P8[9]; ctx.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, 4, 4);
            ctx.fillStyle = P8[10]; ctx.fillRect(Math.round(b.x), Math.round(b.y), 2, 2);
          }
          // jugador
          const x = Math.round(st.x), y = Math.round(st.y);
          ctx.strokeStyle = P8[14]; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x + st.dx * 5, y + st.dy * 5); ctx.lineTo(x + st.dx * 10, y + st.dy * 10); ctx.stroke();
          circ(ctx, x, y, 4.5, 12);
          circ(ctx, x, y, 3.4, 7);
          ctx.fillStyle = P8[0]; ctx.fillRect(x + Math.round(st.dx * 1.5), y + Math.round(st.dy * 1.5) - 1, 2, 2);
          if (st.flash > 0) { circ(ctx, x + st.dx * 6, y + st.dy * 6, 2.5, 10); }
          // HUD
          drawText(ctx, 'PUNTOS ' + pad2(st.score), 4, 4, 10);
          drawText(ctx, 'Z DISPARA', 84, 120, 13);
          drawText(ctx, 'TABLAS + BTNP', 4, 120, 13);
        },
      };
    },
  });

  /* ============================================================
     8 · Luz por paleta: remapeo de pantalla (PAL tbl, 1)
     ============================================================ */
  const PAL_DAY = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
  const PAL_DUSK = [0, 1, 2, 2, 4, 5, 6, 15, 8, 10, 9, 3, 13, 2, 8, 14];
  const PAL_NIGHT = [0, 1, 2, 1, 4, 5, 5, 6, 2, 10, 7, 3, 1, 2, 8, 13];

  const hex2rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  function mixPal(a, b, t) {
    const out = [];
    for (let i = 0; i < 16; i++) {
      const ca = hex2rgb(P8[a[i]]), cb = hex2rgb(P8[b[i]]);
      out.push(rgb2hex(ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t));
    }
    return out;
  }
  function paletteFor(t) {
    if (t <= 0.5) return mixPal(PAL_DAY, PAL_DUSK, t * 2);
    return mixPal(PAL_DUSK, PAL_NIGHT, (t - 0.5) * 2);
  }
  function paintScene(ctx, c, night) {
    // cielo
    ctx.fillStyle = c[12]; ctx.fillRect(0, 0, 128, 128);
    // estrellas (solo cuando anochece)
    if (night > 0.55) {
      ctx.fillStyle = c[6];
      [[10, 12], [28, 6], [48, 16], [66, 8], [84, 14], [112, 8], [120, 24], [36, 26], [74, 28], [18, 32]].forEach(([x, y], i) => {
        if (i % 3 !== 0 || night > 0.8) ctx.fillRect(x, y, 1, 1);
      });
    }
    // sol / luna
    circ(ctx, 100, 26, 9, c[10]);
    // nubes
    ctx.fillStyle = c[7];
    ctx.fillRect(12, 20, 20, 4); ctx.fillRect(16, 17, 12, 4);
    ctx.fillRect(56, 12, 16, 3); ctx.fillRect(60, 10, 8, 3);
    // colinas
    circ(ctx, 16, 104, 26, c[13]);
    circ(ctx, 66, 108, 32, c[13]);
    circ(ctx, 118, 104, 30, c[13]);
    // suelo
    ctx.fillStyle = c[11]; ctx.fillRect(0, 100, 128, 28);
    ctx.fillStyle = c[3]; ctx.fillRect(0, 100, 128, 1); ctx.fillRect(0, 120, 128, 8);
    ctx.fillStyle = c[3];
    [[8, 108], [64, 114], [112, 106], [38, 118], [88, 124]].forEach(([x, y]) => ctx.fillRect(x, y, 5, 1));
    // árbol
    ctx.fillStyle = c[4]; ctx.fillRect(14, 86, 3, 16);
    circ(ctx, 15, 82, 10, c[11]);
    circ(ctx, 11, 78, 6, c[3]);
    // casa
    ctx.fillStyle = c[15]; ctx.fillRect(40, 72, 22, 30);
    ctx.fillStyle = c[8];
    ctx.beginPath(); ctx.moveTo(36, 73); ctx.lineTo(51, 58); ctx.lineTo(66, 73); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c[4]; ctx.fillRect(46, 88, 6, 14);
    ctx.fillStyle = c[9]; ctx.fillRect(56, 78, 5, 6);
    ctx.fillStyle = c[15]; ctx.fillRect(58, 78, 1, 6);
    // jugador
    ctx.fillStyle = c[4]; ctx.fillRect(84, 108, 2, 6); ctx.fillRect(90, 108, 2, 6);
    ctx.fillStyle = c[14]; ctx.fillRect(83, 96, 10, 10);
    ctx.fillStyle = c[7]; circ(ctx, 88, 90, 5, c[7]);
    ctx.fillStyle = c[0]; ctx.fillRect(87, 89, 1, 1); ctx.fillRect(91, 89, 1, 1);
  }

  define('p8-pal', {
    fps: 30, size: [128, 128],
    create(env) {
      const st = { time: 0, flash: 0 };
      env.onParam('flash', 'click', () => { st.flash = 6; });
      return {
        state: st,
        update() {
          st.time = env.val('time', 0) / 100;
          if (st.flash > 0) st.flash--;
        },
        draw() {
          const ctx = env.ctx;
          let pal;
          const night = clamp((st.time - 0.5) * 2, 0, 1);
          if (st.flash > 0) pal = new Array(16).fill(P8[8]);
          else pal = paletteFor(st.time);
          paintScene(ctx, pal, night);
          // etiqueta de fase (usando la propia paleta remapeada)
          let label = 'DIA';
          if (st.time > 0.66) label = 'NOCHE';
          else if (st.time > 0.33) label = 'ATARDECER';
          if (st.flash > 0) label = 'GOLPE';
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(2, 2, textWidth(label) + 6, 10);
          drawText(ctx, label, 5, 4, pal[7]);
        },
      };
    },
  });

  /* ============================================================
     9 · FILLP: laboratorio de tramas 4x4 y dithering
     ============================================================ */
  const PRESETS = {
    p25: 0x8421, // 4/16 en diagonal
    p50: 0x33cc, // damero
    lines: 0xaaaa, // rayas verticales
    p75: 0x7bde, // 12/16
    solid: 0xffff,
  };
  define('p8-fillp', {
    fps: 30, size: [128, 128],
    create(env) {
      const st = { bits: bitsFromInt(0x33cc), painted: null, t: 0 };
      const OXC = 4, OYC = 16, CELL = 14;
      const cellAt = (x, y) => {
        const cx = Math.floor((x - OXC) / CELL), cy = Math.floor((y - OYC) / CELL);
        if (cx < 0 || cy < 0 || cx > 3 || cy > 3) return -1;
        return cy * 4 + cx;
      };
      const toggle = (i) => { st.bits[i] = !st.bits[i]; };
      env.onPointerDown((x, y) => {
        const i = cellAt(x, y);
        if (i >= 0) { toggle(i); st.painted = i; }
      });
      Object.entries(PRESETS).forEach(([name, value]) => {
        env.onParam(name, 'click', () => { st.bits = bitsFromInt(value); });
      });
      return {
        state: st,
        update() {
          st.t++;
          if (env.pointer.down) {
            const i = cellAt(env.pointer.x, env.pointer.y);
            if (i >= 0 && i !== st.painted) { toggle(i); st.painted = i; }
          } else {
            st.painted = null;
          }
        },
        draw() {
          const ctx = env.ctx;
          ctx.fillStyle = P8[1]; ctx.fillRect(0, 0, 128, 128);
          const colA = P8[parseInt(env.val('colA', 7), 10) || 0];
          const colB = P8[parseInt(env.val('colB', 8), 10) || 0];
          const transp = env.flag('transp', false);
          const value = intFromBits(st.bits);
          const hex = value.toString(16).toUpperCase().padStart(4, '0');
          drawText(ctx, 'FILLP 0X' + hex, 4, 4, 10);
          drawText(ctx, st.bits.filter(Boolean).length + '/16', 100, 4, 6);

          // ---- editor 4x4 ----
          for (let i = 0; i < 16; i++) {
            const cx = i % 4, cy = (i / 4) | 0;
            const x = OXC + cx * CELL, y = OYC + cy * CELL;
            ctx.fillStyle = st.bits[i] ? colA : (transp ? P8[2] : colB);
            ctx.fillRect(x, y, CELL - 1, CELL - 1);
            if (transp && !st.bits[i]) {
              ctx.fillStyle = P8[1]; ctx.fillRect(x + 4, y + 4, 5, 5);
            }
            ctx.strokeStyle = P8[13]; ctx.lineWidth = 1; ctx.strokeRect(x - 0.5, y - 0.5, CELL, CELL);
          }
          // celda bajo el puntero
          const hov = env.pointer.inside && !env.pointer.down ? cellAt(env.pointer.x, env.pointer.y) : -1;
          if (hov >= 0) {
            const hx = OXC + (hov % 4) * CELL, hy = OYC + ((hov / 4) | 0) * CELL;
            ctx.strokeStyle = P8[7]; ctx.lineWidth = 1; ctx.strokeRect(hx + 0.5, hy + 0.5, CELL - 3, CELL - 3);
          }
          drawText(ctx, 'PINTA', 4, 78, 6);

          // ---- muestras con la trama editada ----
          const pat = makePattern(ctx, st.bits, colA, colB, transp);
          ctx.fillStyle = pat;
          ctx.beginPath(); ctx.arc(95, 32, 16, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(73, 54, 42, 22);
          ctx.fillRect(73, 88, 42, 6);
          ctx.strokeStyle = P8[13]; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(95, 32, 16.5, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeRect(72.5, 53.5, 43, 23);
          ctx.strokeRect(72.5, 87.5, 43, 7);

          // rejilla de 4 px para ver el anclaje de la trama a pantalla
          if (env.flag('grid', false)) {
            ctx.strokeStyle = 'rgba(200,210,255,0.22)'; ctx.lineWidth = 1;
            ctx.beginPath();
            for (let gx = 64; gx <= 126; gx += 4) { ctx.moveTo(gx + 0.5, 10); ctx.lineTo(gx + 0.5, 98); }
            for (let gy = 12; gy <= 98; gy += 4) { ctx.moveTo(64, gy + 0.5); ctx.lineTo(127, gy + 0.5); }
            ctx.stroke();
          }

          // ---- banda de sombreado ordenado (tramas fijas) ----
          drawText(ctx, 'SOMBRA', 4, 90, 6);
          const bands = [0x8421, 0x33cc, 0x7bde, 0xffff];
          for (let k = 0; k < 4; k++) {
            const p = makePattern(ctx, bitsFromInt(bands[k]), P8[0], P8[1], false);
            ctx.fillStyle = P8[1]; ctx.fillRect(4 + k * 31, 102, 28, 20);
            ctx.fillStyle = p; ctx.fillRect(4 + k * 31, 102, 28, 20);
            ctx.strokeStyle = P8[13]; ctx.strokeRect(4.5 + k * 31, 102.5, 27, 19);
          }
        },
      };
    },
  });

  /* ============================================================
     10 · Lunar Lander (zine MBoffin, p. 34-46)
     ============================================================ */
  define('p8-lander', {
    fps: 30, size: [128, 128], keys: true,
    create(env) {
      // estrellas fijas: se generan una vez con semilla fija (como srand(1))
      const stars = [];
      {
        let s = 1234567;
        const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
        for (let i = 0; i < 55; i++) stars.push([Math.floor(rnd() * 128), Math.floor(rnd() * 100), 5 + Math.floor(rnd() * 3)]);
      }
      const rndb = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
      const st = { p: null, gnd: [], pad: { x: 0, y: 0, width: 15 }, g: 0.025, over: false, win: false, t: 0 };

      function makeGround() {
        const top = 96, btm = 120;
        st.pad.width = 15;
        st.pad.x = rndb(0, 126 - st.pad.width);
        st.pad.y = rndb(top, btm);
        st.gnd = new Array(128).fill(btm);
        for (let i = st.pad.x; i <= st.pad.x + st.pad.width; i++) st.gnd[i] = st.pad.y;
        for (let i = st.pad.x + st.pad.width + 1; i <= 127; i++) {
          st.gnd[i] = Math.min(btm, Math.max(top, st.gnd[i - 1] + rndb(-3, 3)));
        }
        for (let i = st.pad.x - 1; i >= 0; i--) {
          st.gnd[i] = Math.min(btm, Math.max(top, st.gnd[i + 1] + rndb(-3, 3)));
        }
      }
      function reset() {
        st.p = { x: 60, y: 8, dx: 0, dy: 0, thrust: 0.075 };
        makeGround();
        st.over = false; st.win = false;
      }
      reset();
      env.onParam('reset', 'click', reset);
      const endGame = (won) => { st.over = true; st.win = won; };
      return {
        state: st,
        update() {
          st.t++;
          if (st.over) {
            if (env.btnp(5) || env.just('KeyZ')) reset();
            return;
          }
          const p = st.p;
          p.dy += st.g;                       // gravedad acumulativa (30 fps)
          const left = env.btn(0), right = env.btn(1), up = env.btn(2);
          // el empuje suma VELOCIDAD, no posición: la nave "resbala"
          if (left) p.dx -= p.thrust;
          if (right) p.dx += p.thrust;
          if (up) p.dy -= p.thrust;
          p.x += p.dx; p.y += p.dy;
          // límites: el sprite mide 8 px → 127 - 8 = 119
          if (p.x < 0) { p.x = 0; p.dx = 0; }
          if (p.x > 119) { p.x = 119; p.dx = 0; }
          if (p.y < 0) { p.y = 0; p.dy = 0; }
          if (p.y > 127) { p.y = 127; p.dy = 0; }
          // aterrizaje (zine p. 42-43)
          const l_x = Math.floor(p.x), r_x = Math.floor(p.x + 7), b_y = Math.floor(p.y + 7);
          const over_pad = l_x >= st.pad.x && r_x <= st.pad.x + st.pad.width;
          const on_pad = b_y >= st.pad.y - 1;
          const slow = p.dy < 1;
          if (over_pad && on_pad && slow) endGame(true);
          else if (over_pad && on_pad) endGame(false);
          else {
            for (let i = l_x; i <= r_x; i++) {
              if (st.gnd[i] <= b_y) { endGame(false); break; }
            }
          }
        },
        draw() {
          const ctx = env.ctx;
          ctx.fillStyle = P8[0]; ctx.fillRect(0, 0, 128, 128);
          for (const [x, y, c] of stars) { ctx.fillStyle = P8[c]; ctx.fillRect(x, y, 1, 1); }
          // terreno: una columna por píxel (como gnd[i] del zine)
          ctx.fillStyle = P8[5];
          for (let i = 0; i < 128; i++) ctx.fillRect(i, st.gnd[i], 1, 128 - st.gnd[i]);
          ctx.fillStyle = P8[3];
          for (let i = 0; i < 128; i += 3) ctx.fillRect(i, st.gnd[i], 1, 1);
          // plataforma
          ctx.fillStyle = P8[11]; ctx.fillRect(st.pad.x, st.pad.y - 1, st.pad.width + 1, 2);
          ctx.fillStyle = P8[7]; ctx.fillRect(st.pad.x + 1, st.pad.y - 1, 1, 2); ctx.fillRect(st.pad.x + st.pad.width - 1, st.pad.y - 1, 1, 2);
          const p = st.p;
          const x = Math.round(p.x), y = Math.round(p.y);
          if (!st.over) {
            if (env.btn(2)) {
              ctx.fillStyle = P8[9]; ctx.fillRect(x + 3, y + 8, 2, 3 + (st.t % 2));
              ctx.fillStyle = P8[10]; ctx.fillRect(x + 3, y + 8, 2, 1);
            }
            // nave 8x8: triángulo + base + ventana
            ctx.fillStyle = P8[7];
            ctx.beginPath(); ctx.moveTo(x + 4, y); ctx.lineTo(x + 7.5, y + 6); ctx.lineTo(x + 0.5, y + 6); ctx.closePath(); ctx.fill();
            ctx.fillStyle = P8[6]; ctx.fillRect(x + 1, y + 6, 6, 2);
            ctx.fillStyle = P8[8]; ctx.fillRect(x + 3, y + 2, 2, 2);
            ctx.fillStyle = P8[7]; ctx.fillRect(x, y + 6, 1, 2); ctx.fillRect(x + 7, y + 6, 1, 2);
          } else if (!st.win) {
            ctx.fillStyle = P8[8]; ctx.fillRect(x, y + 1, 8, 6);
            ctx.fillStyle = P8[9]; ctx.fillRect(x + 2, y, 4, 8);
            ctx.fillStyle = P8[10]; ctx.fillRect(x + 3, y + 3, 2, 2);
          } else {
            ctx.fillStyle = P8[7]; ctx.fillRect(x + 3, y - 5, 1, 5);
            ctx.fillStyle = P8[11]; ctx.fillRect(x + 4, y - 5, 5, 3);
          }
          if (st.over) {
            ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(14, 46, 100, 36);
            ctx.strokeStyle = P8[st.win ? 11 : 8]; ctx.lineWidth = 1; ctx.strokeRect(14.5, 46.5, 99, 35);
            const title = st.win ? 'YOU WIN!' : 'TOO BAD!';
            drawText(ctx, title, 64 - Math.floor(textWidth(title, 2) / 2), 52, st.win ? 11 : 8, 2);
            const sub = 'Z / X: PLAY AGAIN';
            drawText(ctx, sub, 64 - Math.floor(textWidth(sub) / 2), 69, 6);
          } else {
            drawText(ctx, 'G ' + st.g.toFixed(3), 4, 4, 6);
            drawText(ctx, 'DY ' + p.dy.toFixed(2), 4, 12, p.dy < 1 ? 11 : 9);
            drawText(ctx, 'THRUST 0.075', 52, 120, 13);
          }
        },
      };
    },
  });
})();
