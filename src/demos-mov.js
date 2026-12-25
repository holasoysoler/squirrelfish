/* ============================================================
   Demos de movimiento:
   - mov-lab     laboratorio de plataformas (coyote, buffer, salto variable, doble, dash)
   - mov-grid    grid vs directo vs inercia
   - mov-cam     modos de cámara (centro, deadzone, lookahead)
   - mov-rutas   pathfinding A* en rejilla
   ============================================================ */
(() => {
  'use strict';
  const define = window.__gdmDefineDemo;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const MONO = '600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  const SANS = '600 11px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';

  function pill(ctx, text, x, y, align = 'left', fg = '#e9effb', bg = 'rgba(8,12,22,0.74)') {
    ctx.font = MONO; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const w = ctx.measureText(text).width;
    let bx = x;
    if (align === 'center') bx = x - w / 2; else if (align === 'right') bx = x - w;
    ctx.fillStyle = bg;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx - 6, y - 8.5, w + 12, 17, 5); else ctx.rect(bx - 6, y - 8.5, w + 12, 17);
    ctx.fill();
    ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(text, bx, y + 0.5);
  }
  const moveToward = (cur, target, maxDelta) => {
    if (Math.abs(target - cur) <= maxDelta) return target;
    return cur + Math.sign(target - cur) * maxDelta;
  };

  /* ============================================================
     1 · mov-lab
     ============================================================ */
  define('mov-lab', {
    fps: 60, size: [420, 260], pixel: false, keys: true, label: 'Laboratorio de movimiento de plataformas',
    create(env) {
      const W = 420, H2 = 260, PW = 12, PH = 16;
      const SOLIDS = [
        { x: 0, y: 228, w: W, h: 32, floor: true },
        { x: 34, y: 176, w: 92, h: 12 },
        { x: 162, y: 132, w: 82, h: 12 },
        { x: 286, y: 88, w: 104, h: 12 },
        { x: 0, y: 0, w: 8, h: H2 }, { x: W - 8, y: 0, w: 8, h: H2 },
      ];
      const st = {
        x: 40, y: 200, vx: 0, vy: 0, onGround: true, facing: 1,
        coyote: 0, buf: 0, jumpsLeft: 0, cut: false,
        dashTime: 0, dashCd: 0, dashDir: 1,
        trail: [], msg: null, msgTtl: 0, jumps: 0, t: 0,
      };
      function reset() {
        Object.assign(st, {
          x: 40, y: 200, vx: 0, vy: 0, onGround: true, facing: 1,
          coyote: 0, buf: 0, jumpsLeft: 0, cut: false, dashTime: 0, dashCd: 0,
          trail: [], msg: null, msgTtl: 0, jumps: 0, t: 0,
        });
      }
      reset();
      env.onParam('reset', 'click', reset);

      function collideX(nx) {
        let x = nx;
        for (const r of SOLIDS) {
          if (x < r.x + r.w && x + PW > r.x && st.y < r.y + r.h && st.y + PH > r.y) {
            if (st.vx > 0) x = r.x - PW; else if (st.vx < 0) x = r.x + r.w;
            st.vx = 0;
          }
        }
        st.x = x;
      }
      function collideY(ny) {
        let y = ny, grounded = false;
        for (const r of SOLIDS) {
          if (st.x < r.x + r.w && st.x + PW > r.x && y < r.y + r.h && y + PH > r.y) {
            if (st.vy > 0) { y = r.y - PH; grounded = true; }
            else if (st.vy < 0) y = r.y + r.h;
            st.vy = 0;
          }
        }
        st.y = y;
        return grounded;
      }

      return {
        state: st, reset, draw(env2) {
          const ctx = env2.ctx;
          // fondo
          const sky = ctx.createLinearGradient(0, 0, 0, H2);
          sky.addColorStop(0, '#141b30'); sky.addColorStop(1, '#0c1120');
          ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H2);
          // estrellas
          let seed = 99;
          for (let i = 0; i < 36; i++) {
            seed = (seed * 1664525 + 1013904223) >>> 0; const sx = seed % W;
            seed = (seed * 1664525 + 1013904223) >>> 0; const sy = seed % 200;
            ctx.fillStyle = `rgba(200,215,255,${0.12 + (i % 3) * 0.09})`; ctx.fillRect(sx, sy, 1, 1);
          }
          // sólidos
          SOLIDS.forEach((r, i) => {
            if (i === 0) { ctx.fillStyle = '#1c2740'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.fillStyle = '#ff9a62'; ctx.fillRect(r.x, r.y, r.w, 2); }
            else if (r.w > 0 && r.h > 0 && r.x !== 0 && r.x + r.w < W) {
              ctx.fillStyle = '#2a385a'; ctx.fillRect(r.x, r.y, r.w, r.h);
              ctx.fillStyle = '#4a5f8f'; ctx.fillRect(r.x, r.y, r.w, 2);
            }
          });
          // estela de salto
          ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,154,98,0.28)';
          ctx.beginPath();
          st.trail.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x + PW / 2, y + PH / 2); else ctx.lineTo(x + PW / 2, y + PH / 2); });
          ctx.stroke();
          // jugador
          ctx.fillStyle = '#ff9a62'; ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(st.x, st.y, PW, PH, 3); else ctx.rect(st.x, st.y, PW, PH);
          ctx.fill();
          ctx.fillStyle = '#fff'; ctx.fillRect(st.x + (st.facing >= 0 ? 7 : 3), st.y + 4, 2, 3);
          // aura de dash
          if (st.dashTime > 0) {
            ctx.strokeStyle = 'rgba(255,207,92,0.8)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(st.x - st.dashDir * 14, st.y + 8); ctx.lineTo(st.x, st.y + 8); ctx.stroke();
          }
          // mensaje flotante
          if (st.msg && st.msgTtl > 0) {
            ctx.globalAlpha = clamp(st.msgTtl / 0.3, 0, 1);
            ctx.font = '800 13px ui-sans-serif, system-ui, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
            ctx.fillStyle = st.msg === 'DOBLE' ? '#c39bff' : st.msg === 'DASH' ? '#ffcf5c' : st.msg === 'COYOTE' ? '#5fd6c8' : st.msg === 'BUFFER' ? '#9bd86a' : '#ff9a62';
            ctx.fillText(st.msg, st.x + PW / 2, st.y - 8);
            ctx.globalAlpha = 1;
          }
          // HUD
          pill(ctx, '← → mover · Z/Space saltar · X/Shift dash', 14, 16);
          const ready = st.dashCd <= 0 ? 'lista' : `${st.dashCd.toFixed(1)}s`;
          pill(ctx, `${st.onGround ? 'SUELO' : 'AIRE'} · coyote ${Math.max(0, st.coyote).toFixed(2)} · buffer ${Math.max(0, st.buf).toFixed(2)} · dash ${ready}`, 14, H2 - 10);
        },
        update(env2, dt) {
          if (env2.just('KeyR')) reset();
          const G = env2.val('grav', 1400);
          const JUMP = env2.val('jump', 470);
          const SPEED = env2.val('speed', 170);
          const ACCEL = env2.val('accel', 1400);
          const AIR = env2.val('air', 0.7);
          const COY = env2.val('coyote', 100) / 1000;
          const BUF = env2.val('buffer', 100) / 1000;
          const variable = env2.flag('variable', true);
          const double = env2.flag('double', false);
          const dashOn = env2.flag('dash', true);
          const jumpHeld = env2.down('KeyZ') || env2.down('Space') || env2.down('ArrowUp') || env2.down('KeyW');
          const jumpPressed = env2.just('KeyZ') || env2.just('Space') || env2.just('ArrowUp') || env2.just('KeyW');
          const dashPressed = env2.just('KeyX') || env2.just('ShiftLeft');
          const wasGround = st.onGround;

          // temporizadores
          st.dashCd = Math.max(0, st.dashCd - dt);
          if (wasGround) {
            st.coyote = COY; st.jumpsLeft = double ? 1 : 0; st.cut = false;
          } else {
            st.coyote = Math.max(0, st.coyote - dt);
          }
          if (jumpPressed) st.buf = BUF; else st.buf = Math.max(0, st.buf - dt);
          st.msgTtl = Math.max(0, st.msgTtl - dt);

          // input horizontal
          const ix = (env2.down('ArrowRight') || env2.down('KeyD') ? 1 : 0) - (env2.down('ArrowLeft') || env2.down('KeyA') ? 1 : 0);
          if (ix !== 0) st.facing = ix;

          // dash
          if (dashOn && dashPressed && st.dashCd <= 0 && st.dashTime <= 0) {
            st.dashDir = ix !== 0 ? ix : st.facing;
            st.dashTime = 0.13; st.dashCd = 0.8; st.vy = 0;
            st.msg = 'DASH'; st.msgTtl = 0.7;
          }

          if (st.dashTime > 0) {
            st.dashTime -= dt;
            st.vx = st.dashDir * 520;
            st.vy = 0;
          } else {
            const target = ix * SPEED * (st.onGround ? 1 : AIR);
            const acc = ACCEL * (st.onGround ? 1 : AIR) * dt;
            st.vx = moveToward(st.vx, target, acc);
            st.vy = Math.min(st.vy + G * dt, 1000);
            if (variable && !jumpHeld && st.vy < -110 && !st.cut) { st.vy *= 0.5; st.cut = true; }
          }

          // salto (con coyote y buffer)
          if (st.buf > 0 && st.dashTime <= 0) {
            if (st.coyote > 0 || st.onGround) {
              st.vy = -JUMP;
              st.onGround = false; st.coyote = 0; st.buf = 0; st.cut = false;
              st.jumps++;
              st.msg = !wasGround ? 'COYOTE' : (jumpPressed ? 'SALTO' : 'BUFFER');
              st.msgTtl = 0.8;
            } else if (st.jumpsLeft > 0) {
              st.vy = -JUMP * 0.9;
              st.jumpsLeft--; st.buf = 0; st.cut = false; st.jumps++;
              st.msg = 'DOBLE'; st.msgTtl = 0.8;
            }
          }

          // integrar y colisionar (ejes separados)
          collideX(st.x + st.vx * dt);
          st.onGround = false;
          const grounded = collideY(st.y + st.vy * dt);
          if (grounded) st.onGround = true;
          // suelo exacto: si está sobre un sólido con vy=0
          if (!st.onGround && st.vy >= 0) {
            for (const r of SOLIDS) {
              if (st.x < r.x + r.w && st.x + PW > r.x && Math.abs(st.y + PH - r.y) < 0.6) { st.y = r.y - PH; st.onGround = true; st.vy = 0; break; }
            }
          }
          st.trail.push([st.x, st.y]);
          if (st.trail.length > 46) st.trail.shift();
          st.t += dt;
        },
      };
    },
  });

  /* ============================================================
     2 · mov-grid: grid vs directo vs inercia
     ============================================================ */
  define('mov-grid', {
    fps: 60, size: [340, 220], pixel: false, keys: true,
    create(env) {
      const W = 340, H2 = 220, CELL = 20, COLS = 17, ROWS = 11;
      const st = { x: 160, y: 100, vx: 0, vy: 0, mode: 'grid', moving: false, fromX: 0, fromY: 0, toX: 0, toY: 0, t: 0, dur: 0.12, trail: [], lastKey: 'right' };
      const reset = () => {
        Object.assign(st, { x: 160, y: 100, vx: 0, vy: 0, moving: false, trail: [], t: 0 });
      };
      reset();
      env.onParam('reset', 'click', reset);
      const inGrid = (v, max) => Math.floor(v / CELL) * CELL;
      const clampGrid = (x, y) => [clamp(inGrid(x, COLS), 0, W - CELL), clamp(inGrid(y, ROWS), 0, H2 - CELL)];

      return {
        state: st, reset, draw(env2) {
          const ctx = env2.ctx;
          ctx.fillStyle = '#0d1322'; ctx.fillRect(0, 0, W, H2);
          ctx.strokeStyle = 'rgba(120,140,200,0.10)'; ctx.lineWidth = 1;
          for (let x = 0; x <= W; x += CELL) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H2); ctx.stroke(); }
          for (let y = 0; y <= H2; y += CELL) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); }
          // celda de destino en grid
          if (st.mode === 'grid') {
            ctx.fillStyle = 'rgba(255,154,98,0.12)';
            ctx.fillRect(clamp(inGrid(st.x, COLS), 0, W - CELL), clamp(inGrid(st.y, ROWS), 0, H2 - CELL), CELL, CELL);
          }
          // estela
          ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,154,98,0.35)';
          ctx.beginPath();
          st.trail.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x + 7, y + 7); else ctx.lineTo(x + 7, y + 7); });
          ctx.stroke();
          // jugador
          const g = ctx.createRadialGradient(st.x + 4, st.y + 4, 1, st.x + 7, st.y + 7, 9);
          g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#ff9a62'); g.addColorStop(1, '#ff9a62');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(st.x + 7, st.y + 7, 7, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#2a160d'; ctx.lineWidth = 1.5; ctx.stroke();
          // HUD
          const modeTxt = st.mode === 'grid' ? 'GRID (a pasos, encaja en la celda)' : st.mode === 'directo' ? 'DIRECTO (velocidad constante)' : 'INERCIA (acelera y frena)';
          pill(ctx, modeTxt, 14, 16);
          pill(ctx, 'flechas / WASD · R reinicia · compara el deslizamiento', W - 12, H2 - 10, 'right');
        },
        update(env2, dt) {
          const mode = env2.val('mode', 'grid');
          st.mode = mode;
          const speed = env2.val('speed', 160);
          const inertia = env2.val('inertia', 0.2);
          const ix = (env2.down('ArrowRight') || env2.down('KeyD') ? 1 : 0) - (env2.down('ArrowLeft') || env2.down('KeyA') ? 1 : 0);
          const iy = (env2.down('ArrowDown') || env2.down('KeyS') ? 1 : 0) - (env2.down('ArrowUp') || env2.down('KeyW') ? 1 : 0);
          if (env2.just('KeyR')) reset();

          if (mode === 'grid') {
            // elige un eje por pulsación (si mantienes amb os, recuerda el último pulsado)
            if (env2.just('ArrowLeft') || env2.just('KeyA')) st.lastKey = 'left';
            if (env2.just('ArrowRight') || env2.just('KeyD')) st.lastKey = 'right';
            if (env2.just('ArrowUp') || env2.just('KeyW')) st.lastKey = 'up';
            if (env2.just('ArrowDown') || env2.just('KeyS')) st.lastKey = 'down';
            let dir = null;
            const left = env2.down('ArrowLeft') || env2.down('KeyA'), right = env2.down('ArrowRight') || env2.down('KeyD');
            const up = env2.down('ArrowUp') || env2.down('KeyW'), down = env2.down('ArrowDown') || env2.down('KeyS');
            if (left || right || up || down) {
              if (st.lastKey === 'left' && left) dir = [-1, 0];
              else if (st.lastKey === 'right' && right) dir = [1, 0];
              else if (st.lastKey === 'up' && up) dir = [0, -1];
              else if (st.lastKey === 'down' && down) dir = [0, 1];
              else if (left) dir = [-1, 0]; else if (right) dir = [1, 0]; else if (up) dir = [0, -1]; else dir = [0, 1];
            }
            if (st.moving) {
              st.t += dt / st.dur;
              if (st.t >= 1) {
                st.x = st.toX; st.y = st.toY; st.moving = false; st.t = 0;
              } else {
                const k = st.t * st.t * (3 - 2 * st.t);
                st.x = st.fromX + (st.toX - st.fromX) * k;
                st.y = st.fromY + (st.toY - st.fromY) * k;
              }
            }
            if (!st.moving && dir) {
              const [gx, gy] = clampGrid(st.x, st.y);
              const nx = clamp(gx + dir[0] * CELL, 0, W - CELL), ny = clamp(gy + dir[1] * CELL, 0, H2 - CELL);
              if (nx !== gx || ny !== gy) {
                st.fromX = gx; st.fromY = gy; st.toX = nx; st.toY = ny;
                st.moving = true; st.t = 0; st.dur = Math.max(0.05, CELL / speed);
              } else { st.x = gx; st.y = gy; }
            } else if (!st.moving) {
              const [gx, gy] = clampGrid(st.x, st.y);
              if (Math.abs(st.x - gx) < 0.01 && Math.abs(st.y - gy) < 0.01) { st.x = gx; st.y = gy; }
            }
          } else if (mode === 'directo') {
            const len = Math.hypot(ix, iy) || 1;
            st.vx = ix / len * speed * (len > 0 ? 1 : 0);
            st.vy = iy / len * speed * (len > 0 ? 1 : 0);
            st.x = clamp(st.x + st.vx * dt, 0, W - CELL);
            st.y = clamp(st.y + st.vy * dt, 0, H2 - CELL);
          } else {
            const len = Math.hypot(ix, iy);
            const targetX = len > 0 ? ix / len * speed : 0;
            const targetY = len > 0 ? iy / len * speed : 0;
            const k = 1 - Math.exp(-dt / Math.max(0.01, inertia));
            st.vx += (targetX - st.vx) * k;
            st.vy += (targetY - st.vy) * k;
            st.x = clamp(st.x + st.vx * dt, 0, W - CELL);
            st.y = clamp(st.y + st.vy * dt, 0, H2 - CELL);
          }
          st.trail.push([st.x, st.y]);
          if (st.trail.length > 90) st.trail.shift();
        },
      };
    },
  });

  /* ============================================================
     3 · mov-cam: cámara centro / deadzone / lookahead
     ============================================================ */
  define('mov-cam', {
    fps: 60, size: [420, 260], pixel: false, keys: true,
    create(env) {
      const W = 420, H2 = 260, WW = 840, WH = 520;
      const st = { px: 420, py: 260, vx: 0, vy: 0, camX: 420 - W / 2, camY: 260 - H2 / 2, trail: [], t: 0 };
      const reset = () => {
        Object.assign(st, { px: 420, py: 260, vx: 0, vy: 0, camX: 420 - W / 2, camY: 260 - H2 / 2, trail: [], t: 0 });
      };
      reset();
      env.onParam('reset', 'click', reset);
      const LANDMARKS = [
        { x: 120, y: 100, c: '#5fd6c8', n: 'A' }, { x: 700, y: 120, c: '#ffcf5c', n: 'B' },
        { x: 150, y: 430, c: '#ff7d9c', n: 'C' }, { x: 690, y: 420, c: '#c39bff', n: 'D' },
        { x: 420, y: 60, c: '#9bd86a', n: 'E' }, { x: 420, y: 470, c: '#ff9a62', n: 'F' },
      ];

      return {
        state: st, reset, draw(env2) {
          const ctx = env2.ctx;
          ctx.fillStyle = '#070b15'; ctx.fillRect(0, 0, W, H2);
          ctx.save();
          ctx.translate(-st.camX, -st.camY);
          // mundo
          ctx.fillStyle = '#0e1526'; ctx.fillRect(0, 0, WW, WH);
          ctx.strokeStyle = 'rgba(110,140,205,0.10)'; ctx.lineWidth = 1;
          for (let x = 0; x <= WW; x += 40) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, WH); ctx.stroke(); }
          for (let y = 0; y <= WH; y += 40) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(WW, y + 0.5); ctx.stroke(); }
          ctx.strokeStyle = '#2b3a60'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, WW - 6, WH - 6);
          for (const lm of LANDMARKS) {
            const g = ctx.createRadialGradient(lm.x, lm.y, 2, lm.x, lm.y, 26);
            g.addColorStop(0, lm.c); g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lm.x, lm.y, 26, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = lm.c; ctx.beginPath(); ctx.arc(lm.x, lm.y, 7, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0a0e1a'; ctx.font = '700 9px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(lm.n, lm.x, lm.y + 0.5);
          }
          // estela
          ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,154,98,0.35)';
          ctx.beginPath();
          st.trail.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
          ctx.stroke();
          // jugador
          const g = ctx.createRadialGradient(st.px - 3, st.py - 3, 1, st.px, st.py, 14);
          g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#ff9a62'); g.addColorStop(1, '#ff9a62');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(st.px, st.py, 12, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#2a160d'; ctx.lineWidth = 2; ctx.stroke();
          ctx.restore();

          // minimapa
          const mw = 104, mh = 64, mx = W - mw - 12, my = 12;
          ctx.fillStyle = 'rgba(6,10,20,0.82)'; ctx.fillRect(mx, my, mw, mh);
          ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);
          const sx = mw / WW, sy = mh / WH;
          ctx.fillStyle = '#ff9a62'; ctx.beginPath(); ctx.arc(mx + st.px * sx, my + st.py * sy, 2.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#5fd6c8'; ctx.lineWidth = 1.2;
          ctx.strokeRect(mx + st.camX * sx, my + st.camY * sy, W * sx, H2 * sy);
          ctx.fillStyle = 'rgba(233,239,251,0.7)'; ctx.font = '600 8px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.fillText('MAPA', mx + 5, my + 11);

          // HUD
          const mode = env2.val('mode', 'centro');
          pill(ctx, `cámara: ${mode.toUpperCase()} · suavizado ${Number(env2.val('smooth', 6)).toFixed(1)} · clamp ${env2.flag('clamp', true) ? 'ON' : 'OFF'}`, 14, 16);
          pill(ctx, 'flechas / WASD mueven al jugador en un mundo 840×520', 14, H2 - 10);
        },
        update(env2, dt) {
          if (env2.just('KeyR')) reset();
          const speed = 180;
          const ix = (env2.down('ArrowRight') || env2.down('KeyD') ? 1 : 0) - (env2.down('ArrowLeft') || env2.down('KeyA') ? 1 : 0);
          const iy = (env2.down('ArrowDown') || env2.down('KeyS') ? 1 : 0) - (env2.down('ArrowUp') || env2.down('KeyW') ? 1 : 0);
          const len = Math.hypot(ix, iy);
          st.vx = len > 0 ? ix / len * speed : 0;
          st.vy = len > 0 ? iy / len * speed : 0;
          st.px = clamp(st.px + st.vx * dt, 14, WW - 14);
          st.py = clamp(st.py + st.vy * dt, 14, WH - 14);
          st.trail.push([st.px, st.py]);
          if (st.trail.length > 140) st.trail.shift();

          const mode = env2.val('mode', 'centro');
          const smooth = env2.val('smooth', 6);
          const doClamp = env2.flag('clamp', true);
          let tx, ty;
          if (mode === 'deadzone') {
            // caja muerta en pantalla (x: 140..280, y: 90..170)
            let nx = st.camX, ny = st.camY;
            const sx = st.px - st.camX, sy = st.py - st.camY;
            if (sx < 140) nx = st.px - 140; else if (sx > 280) nx = st.px - 280;
            if (sy < 90) ny = st.py - 90; else if (sy > 170) ny = st.py - 170;
            tx = nx; ty = ny;
          } else if (mode === 'lookahead') {
            tx = st.px + st.vx * 0.45 - W / 2;
            ty = st.py + st.vy * 0.25 - H2 / 2;
          } else {
            tx = st.px - W / 2; ty = st.py - H2 / 2;
          }
          if (doClamp) { tx = clamp(tx, 0, WW - W); ty = clamp(ty, 0, WH - H2); }
          if (smooth <= 0.01) { st.camX = tx; st.camY = ty; }
          else {
            const k = 1 - Math.exp(-smooth * dt);
            st.camX += (tx - st.camX) * k;
            st.camY += (ty - st.camY) * k;
          }
          st.t += dt;
        },
      };
    },
  });

  /* ============================================================
     4 · mov-rutas: A* en rejilla
     ============================================================ */
  define('mov-rutas', {
    fps: 60, size: [360, 240], pixel: false, keys: false, label: 'Buscador de rutas A*',
    create(env) {
      const COLS = 18, ROWS = 12, CS = 20, W = COLS * CS, H2 = ROWS * CS;
      const start = { x: 1, y: 1 };
      const st = {
        goal: { x: 16, y: 10 }, walls: new Set(), path: [], visited: [], px: 20 * 1 + 10, py: 20 * 1 + 10,
        pathIdx: 0, travel: 0, walkLen: 0, edit: false, heur: 'manhattan', reached: false,
      };
      const K = (x, y) => x + ',' + y;
      function preset() {
        st.walls = new Set();
        const rows = [
          [4, 1], [4, 2], [4, 3], [4, 4], [4, 5], [4, 6], [4, 7], [4, 8],
          [7, 3], [7, 4], [7, 5], [7, 6], [7, 7], [7, 8], [7, 9], [8, 9], [9, 9], [10, 9], [11, 9],
          [10, 2], [11, 2], [12, 2], [13, 2], [13, 3], [13, 4], [13, 5], [13, 6], [13, 7],
          [1, 6], [2, 6], [3, 6], [14, 10], [15, 10],
        ];
        rows.forEach(([x, y]) => st.walls.add(K(x, y)));
        // asegura inicio y meta libres
        st.walls.delete(K(start.x, start.y)); st.walls.delete(K(st.goal.x, st.goal.y));
      }
      function heuristic(a, b, h) {
        const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
        if (h === 'cero') return 0;
        if (h === 'euclidiana') return Math.hypot(dx, dy);
        return dx + dy;
      }
      function findPath() {
        const hName = env.val('heur', 'manhattan');
        st.heur = hName;
        const open = [{ x: start.x, y: start.y, g: 0, f: heuristic(start, st.goal, hName) }];
        const gScore = new Map([[K(start.x, start.y), 0]]);
        const came = new Map();
        const closed = new Set();
        const visited = [];
        let found = false;
        while (open.length) {
          let bi = 0;
          for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
          const cur = open.splice(bi, 1)[0];
          const ck = K(cur.x, cur.y);
          if (closed.has(ck)) continue;
          closed.add(ck); visited.push([cur.x, cur.y]);
          if (cur.x === st.goal.x && cur.y === st.goal.y) { found = true; break; }
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          for (const [dx, dy] of dirs) {
            const nx = cur.x + dx, ny = cur.y + dy;
            if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
            const nk = K(nx, ny);
            if (st.walls.has(nk) || closed.has(nk)) continue;
            const ng = cur.g + 1;
            if (gScore.has(nk) && gScore.get(nk) <= ng) continue;
            gScore.set(nk, ng); came.set(nk, ck);
            open.push({ x: nx, y: ny, g: ng, f: ng + heuristic({ x: nx, y: ny }, st.goal, hName) });
          }
        }
        const path = [];
        if (found) {
          let k = K(st.goal.x, st.goal.y);
          while (k) { const [x, y] = k.split(',').map(Number); path.unshift([x, y]); k = came.get(k); }
        }
        st.path = path; st.visited = visited;
        st.pathIdx = 0; st.travel = 0; st.reached = false;
        st.px = start.x * CS + CS / 2; st.py = start.y * CS + CS / 2;
      }
      preset(); findPath();
      env.onParam('reset', 'click', () => { preset(); findPath(); });
      env.onParam('limpiar', 'click', () => { st.walls.clear(); findPath(); });
      env.onParam('aleatorio', 'click', () => {
        st.walls.clear();
        let seed = (Math.random() * 100000) | 0;
        const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
          if (rnd() < 0.22) st.walls.add(K(x, y));
        }
        st.walls.delete(K(start.x, start.y)); st.walls.delete(K(st.goal.x, st.goal.y));
        findPath();
      });
      env.onParam('heur', 'change', () => findPath());
      env.onPointerDown((x, y) => {
        const cx = Math.floor(x / CS), cy = Math.floor(y / CS);
        if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return;
        if (cx === start.x && cy === start.y) return;
        const edit = env.flag('editar', false);
        if (edit) {
          const k = K(cx, cy);
          if (st.walls.has(k)) st.walls.delete(k); else st.walls.add(k);
          if (cx === st.goal.x && cy === st.goal.y && st.walls.has(k)) { st.walls.delete(k); }
        } else {
          const k = K(cx, cy);
          if (st.walls.has(k)) return;
          st.goal = { x: cx, y: cy };
        }
        findPath();
      });

      return {
        state: st, findPath, draw(env2) {
          const ctx = env2.ctx;
          ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, W, H2);
          // celdas exploradas
          for (const [x, y] of st.visited) {
            ctx.fillStyle = 'rgba(95,214,200,0.10)'; ctx.fillRect(x * CS + 2, y * CS + 2, CS - 4, CS - 4);
          }
          // ruta
          if (st.path.length) {
            ctx.strokeStyle = 'rgba(255,207,92,0.45)'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
            ctx.beginPath();
            st.path.forEach(([x, y], i) => { const px = x * CS + CS / 2, py = y * CS + CS / 2; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
            ctx.stroke();
          }
          // rejilla
          ctx.strokeStyle = 'rgba(110,140,205,0.07)'; ctx.lineWidth = 1;
          for (let x = 0; x <= W; x += CS) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H2); ctx.stroke(); }
          for (let y = 0; y <= H2; y += CS) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); }
          // muros
          for (const k of st.walls) {
            const [x, y] = k.split(',').map(Number);
            ctx.fillStyle = '#2c3a5c'; ctx.fillRect(x * CS + 1, y * CS + 1, CS - 2, CS - 2);
            ctx.fillStyle = '#475d8f'; ctx.fillRect(x * CS + 1, y * CS + 1, CS - 2, 3);
          }
          // inicio
          ctx.fillStyle = '#5fd6c8'; ctx.beginPath(); ctx.arc(start.x * CS + 10, start.y * CS + 10, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#06151a'; ctx.font = '700 9px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('S', start.x * CS + 10, start.y * CS + 10.5);
          // meta
          const gx = st.goal.x * CS + 10, gy = st.goal.y * CS + 10;
          const g = ctx.createRadialGradient(gx, gy, 1, gx, gy, 11);
          g.addColorStop(0, '#fff2b0'); g.addColorStop(0.4, '#ffcf5c'); g.addColorStop(1, 'rgba(255,207,92,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, 11, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffcf5c'; ctx.beginPath(); ctx.arc(gx, gy, 5, 0, Math.PI * 2); ctx.fill();
          // jugador animado
          const pg = ctx.createRadialGradient(st.px - 2, st.py - 2, 1, st.px, st.py, 8);
          pg.addColorStop(0, '#fff'); pg.addColorStop(0.45, '#ff9a62'); pg.addColorStop(1, '#ff9a62');
          ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(st.px, st.py, 7, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#2a160d'; ctx.lineWidth = 1.5; ctx.stroke();

          // HUD
          const hName = env2.val('heur', 'manhattan');
          const visitedTxt = `visitados ${st.visited.length} · ruta ${Math.max(0, st.path.length - 1)} · h=${hName}`;
          pill(ctx, visitedTxt, 14, 16);
          pill(ctx, st.path.length ? (env2.flag('editar', false) ? 'modo edición: clic = muro' : 'clic = mover meta') : 'sin ruta: edita los muros', W - 12, H2 - 10, 'right', st.path.length ? '#e9effb' : '#ff7d9c');
        },
        update(env2, dt) {
          const k = 190;
          if (st.path.length >= 2) {
            if (st.pathIdx < st.path.length - 1) {
              const [ax, ay] = st.path[st.pathIdx], [bx, by] = st.path[st.pathIdx + 1];
              const tx = bx * CS + CS / 2, ty = by * CS + CS / 2;
              const dx = tx - st.px, dy = ty - st.py, d = Math.hypot(dx, dy);
              const step = k * dt;
              if (d <= step || d < 0.01) {
                st.px = tx; st.py = ty; st.pathIdx++;
                if (st.pathIdx >= st.path.length - 1) st.reached = true;
              } else { st.px += dx / d * step; st.py += dy / d * step; }
            }
          } else if (st.path.length === 1) {
            st.px = st.path[0][0] * CS + CS / 2; st.py = st.path[0][1] * CS + CS / 2;
          }
        },
      };
    },
  });
})();
