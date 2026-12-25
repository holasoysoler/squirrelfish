/* ============================================================
   Demos de física:
   - fis-rebote    rebotes, gravedad, restitución, drag e integradores
   - fis-verlet    cuerda de Verlet con restricciones de distancia
   - fis-deslizar  resolución de colisiones eje a eje vs juntas
   - fis-orbita    gravedad no constante (órbitas / slingshot)
   ============================================================ */
(() => {
  'use strict';
  const define = window.__gdmDefineDemo;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const MONO = '600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  const SANS = '600 11px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';

  function pill(ctx, text, x, y, align = 'left', fg = '#e9effb', bg = 'rgba(8,12,22,0.72)') {
    ctx.font = MONO; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const w = ctx.measureText(text).width;
    let bx = x;
    if (align === 'center') bx = x - w / 2; else if (align === 'right') bx = x - w;
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx - 6, y - 8.5, w + 12, 17, 5) : ctx.rect(bx - 6, y - 8.5, w + 12, 17);
    ctx.fill();
    ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(text, bx, y + 0.5);
  }

  /* ============================================================
     1 · fis-rebote
     ============================================================ */
  define('fis-rebote', {
    fps: 60, size: [360, 240], pixel: false, keys: false,
    create(env) {
      const W = 360, H2 = 240;
      const FLOOR = 220, LEFT = 10, RIGHT = 350, TOP = 8;
      const COLORS = ['#ffcf5c', '#5fd6c8', '#ff7d9c', '#9bd86a', '#c39bff', '#ff9a62'];
      const st = { balls: [], colorIdx: 0, energy: 0, t: 0 };

      const initial = [
        { x: 70, y: 70, vx: 120, vy: 0, r: 14 },
        { x: 180, y: 90, vx: -80, vy: -40, r: 11 },
        { x: 285, y: 60, vx: -140, vy: 30, r: 17 },
        { x: 230, y: 40, vx: 60, vy: 80, r: 9 },
      ];
      function addBall(b) {
        const r = b.r || (9 + Math.random() * 8);
        st.balls.push({
          x: b.x, y: b.y, vx: b.vx, vy: b.vy, r,
          m: r * r, color: COLORS[st.colorIdx++ % COLORS.length],
        });
        if (st.balls.length > 12) st.balls.shift();
      }
      function reset() {
        st.balls.length = 0; st.colorIdx = 0; st.t = 0;
        initial.forEach((b) => addBall({ ...b }));
      }
      reset();
      env.onParam('reset', 'click', reset);
      env.onParam('add', 'click', () => {
        if (st.balls.length >= 12) st.balls.shift();
        addBall({
          x: 30 + Math.random() * (W - 60), y: 24 + Math.random() * 30,
          vx: (Math.random() - 0.5) * 260, vy: Math.random() * 80,
          r: 9 + Math.random() * 8,
        });
      });
      env.onPointerDown((x, y) => {
        if (st.balls.length >= 12) st.balls.shift();
        addBall({ x: clamp(x, 20, W - 20), y: clamp(y, 20, FLOOR - 20), vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 80, r: 9 + Math.random() * 8 });
      });

      function stepPhysics(dt) {
        const G = env.val('grav', 900);
        const rest = env.val('rest', 0.86);
        const drag = env.val('drag', 0.02);
        const mode = env.val('integrator', 'semi');
        const damp = Math.exp(-drag * dt);
        const sub = mode === 'substeps' ? 4 : 1;
        const h = dt / sub;
        for (let s = 0; s < sub; s++) {
          for (const b of st.balls) {
            if (mode === 'explicit') {
              b.x += b.vx * h; b.y += b.vy * h;
              b.vy += G * h; b.vx *= damp; b.vy *= damp;
            } else {
              b.vy += G * h;
              b.vx *= damp; b.vy *= damp;
              b.x += b.vx * h; b.y += b.vy * h;
            }
            // paredes
            if (b.x - b.r < LEFT) { b.x = LEFT + b.r; if (b.vx < 0) b.vx = -b.vx * rest; }
            if (b.x + b.r > RIGHT) { b.x = RIGHT - b.r; if (b.vx > 0) b.vx = -b.vx * rest; }
            if (b.y - b.r < TOP) { b.y = TOP + b.r; if (b.vy < 0) b.vy = -b.vy * rest; }
            if (b.y + b.r > FLOOR) {
              b.y = FLOOR - b.r;
              if (b.vy > 0) b.vy = Math.abs(b.vy) > 26 ? -b.vy * rest : 0;
              b.vx *= Math.exp(-1.4 * h); // fricción con el suelo
            }
          }
          // colisiones bola-bola
          for (let i = 0; i < st.balls.length; i++) {
            for (let j = i + 1; j < st.balls.length; j++) {
              const a = st.balls[i], b = st.balls[j];
              let dx = b.x - a.x, dy = b.y - a.y;
              let d = Math.hypot(dx, dy);
              const minD = a.r + b.r;
              if (d === 0) { dx = 0.01; d = 0.01; }
              if (d >= minD) continue;
              const nx = dx / d, ny = dy / d;
              const overlap = minD - d;
              const invA = 1 / a.m, invB = 1 / b.m, invSum = invA + invB;
              a.x -= nx * overlap * (invA / invSum); a.y -= ny * overlap * (invA / invSum);
              b.x += nx * overlap * (invB / invSum); b.y += ny * overlap * (invB / invSum);
              const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
              const vn = rvx * nx + rvy * ny;
              if (vn > 0) continue;
              const jimp = -(1 + rest) * vn / invSum;
              a.vx -= jimp * nx * invA; a.vy -= jimp * ny * invA;
              b.vx += jimp * nx * invB; b.vy += jimp * ny * invB;
            }
          }
        }
        // energía mecánica relativa (para el medidor)
        let E = 0;
        for (const b of st.balls) {
          E += 0.5 * b.m * (b.vx * b.vx + b.vy * b.vy) + b.m * G * (FLOOR - b.y);
        }
        st.energy = E;
        st.t += dt;
      }

      function draw(env2) {
        const ctx = env2.ctx;
        const G = env2.val('grav', 900);
        const mode = env2.val('integrator', 'semi');
        const ctxbg = ctx.createLinearGradient(0, 0, 0, H2);
        ctxbg.addColorStop(0, '#0d1220'); ctxbg.addColorStop(1, '#121a2e');
        ctx.fillStyle = ctxbg; ctx.fillRect(0, 0, W, H2);
        // rejilla
        ctx.strokeStyle = 'rgba(120,140,200,0.08)'; ctx.lineWidth = 1;
        for (let x = 0; x <= W; x += 30) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, FLOOR); ctx.stroke(); }
        for (let y = 0; y <= FLOOR; y += 30) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); }
        // suelo
        ctx.fillStyle = '#1b2740'; ctx.fillRect(0, FLOOR, W, H2 - FLOOR);
        ctx.fillStyle = 'rgba(95,214,200,0.55)'; ctx.fillRect(0, FLOOR, W, 2);
        // bolas
        for (const b of st.balls) {
          const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.1, b.x, b.y, b.r);
          g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, b.color); g.addColorStop(1, b.color);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
        }
        // medidor de energía relativo
        const eMax = 60000 * G / 900 + 1;
        const frac = clamp(st.energy / eMax, 0, 1);
        ctx.fillStyle = 'rgba(8,12,22,0.7)'; ctx.fillRect(14, 14, 122, 10);
        ctx.fillStyle = '#5fd6c8'; ctx.fillRect(15, 15, 120 * frac, 8);
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.strokeRect(14.5, 14.5, 121, 9);
        ctx.font = MONO; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#9aa5c6';
        ctx.fillText('ENERGÍA', 142, 23);
        pill(ctx, `integrador: ${mode} · bolas: ${st.balls.length} · clic para lanzar una`, W - 12, H2 - 10, 'right');
        ctx.font = MONO; ctx.textAlign = 'left'; ctx.fillStyle = '#6c7699';
        ctx.fillText(`g=${G}`, 16, H2 - 8);
      }

      return {
        state: st, draw, reset,
        update(env2, dt) { stepPhysics(dt); },
      };
    },
  });

  /* ============================================================
     2 · fis-verlet: cuerda con restricciones de distancia
     ============================================================ */
  define('fis-verlet', {
    fps: 60, size: [360, 240], pixel: false, keys: false,
    create(env) {
      const W = 360, H2 = 240, SEG_LEN = 8;
      const st = { pts: [], segs: 22, drag: -1, t: 0 };
      const anchor = { x: 180, y: 24 };

      function reset(n) {
        n = n || 22;
        st.segs = n;
        st.pts = [];
        const len = SEG_LEN;
        for (let i = 0; i <= n; i++) {
          // cuelga recta: los segmentos miden exactamente SEG_LEN (sin tensión inicial)
          st.pts.push({ x: anchor.x, y: anchor.y + i * len, ox: 0, oy: 0, pinned: i === 0 });
        }
        st.pts.forEach((p) => { p.ox = p.x; p.oy = p.y; });
        st.drag = -1;
      }
      reset(22);
      env.onParam('reset', 'click', () => reset(parseInt(env.val('seg', 22), 10)));
      env.onPointerDown((x, y) => {
        let best = -1, bd = 22 * 22;
        st.pts.forEach((p, i) => {
          if (p.pinned) return;
          const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
          if (d < bd) { bd = d; best = i; }
        });
        if (best >= 0) st.drag = best;
      });

      function simulate(dt) {
        const segParam = parseInt(env.val('seg', 22), 10);
        if (segParam !== st.segs) reset(segParam);
        if (!env.pointer.down) st.drag = -1;
        const iters = parseInt(env.val('iters', 5), 10);
        const G = env.val('grav', 900);
        const WIND = env.val('wind', 0);
        // integración de Verlet (posición anterior implícita)
        for (const p of st.pts) {
          if (p.pinned) { p.x = anchor.x; p.y = anchor.y; continue; }
          if (st.drag >= 0 && p === st.pts[st.drag]) {
            p.x = clamp(env.pointer.x, 0, W); p.y = clamp(env.pointer.y, 0, H2);
            p.ox = p.x; p.oy = p.y;
            continue;
          }
          const vx = (p.x - p.ox) * 0.992;
          const vy = (p.y - p.oy) * 0.992;
          p.ox = p.x; p.oy = p.y;
          p.x += vx + WIND * 260 * dt * dt;
          p.y += vy + G * dt * dt;
        }
        // restricciones de distancia (iteradas). El nudo arrastrado actúa como anclaje
        // para que siga exactamente al puntero mientras el resto de la cuerda se adapta.
        for (let it = 0; it < iters; it++) {
          for (let i = 0; i < st.pts.length - 1; i++) {
            const a = st.pts[i], b = st.pts[i + 1];
            const dx = b.x - a.x, dy = b.y - a.y;
            const d = Math.hypot(dx, dy) || 0.0001;
            const diff = (d - SEG_LEN) / d;
            if (a.pinned && b.pinned) continue;
            const aFixed = a.pinned || i === st.drag;
            const bFixed = b.pinned || i + 1 === st.drag;
            if (aFixed && bFixed) continue;
            if (aFixed) {
              b.x -= dx * diff; b.y -= dy * diff;
            } else if (bFixed) {
              a.x += dx * diff; a.y += dy * diff;
            } else {
              const ox = dx * diff * 0.5, oy = dy * diff * 0.5;
              a.x += ox; a.y += oy; b.x -= ox; b.y -= oy;
            }
          }
          // límites de pantalla
          for (const p of st.pts) {
            if (p.pinned || p === st.pts[st.drag]) continue;
            p.x = clamp(p.x, 4, W - 4); p.y = clamp(p.y, 4, H2 - 4);
          }
        }
        st.t += dt;
      }

      function draw(env2) {
        const ctx = env2.ctx;
        const bg = ctx.createLinearGradient(0, 0, 0, H2);
        bg.addColorStop(0, '#101a2c'); bg.addColorStop(1, '#0b1220');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H2);
        // rejilla tenue
        ctx.strokeStyle = 'rgba(120,150,210,0.06)';
        for (let x = 0; x <= W; x += 30) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H2); ctx.stroke(); }
        ctx.font = SANS; ctx.fillStyle = '#9aa5c6'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillText('Verlet', 14, 22);
        ctx.font = MONO; ctx.fillStyle = '#6c7699';
        ctx.fillText(`segmentos ${st.segs} · restricciones 8px`, 14, 38);

        // cuerda
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let i = 0; i < st.pts.length - 1; i++) {
          const a = st.pts[i], b = st.pts[i + 1];
          const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
          grad.addColorStop(0, '#ffcf5c'); grad.addColorStop(1, '#ff7d9c');
          ctx.strokeStyle = grad; ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        st.pts.forEach((p, i) => {
          ctx.fillStyle = i === 0 ? '#e9effb' : i === st.pts.length - 1 ? '#ff7d9c' : '#ffcf5c';
          ctx.beginPath(); ctx.arc(p.x, p.y, i === 0 ? 4.5 : i === st.drag ? 5.5 : 2.6, 0, Math.PI * 2); ctx.fill();
        });
        // anilla
        ctx.strokeStyle = '#e9effb'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(anchor.x, anchor.y, 7, 0, Math.PI * 2); ctx.stroke();
        pill(ctx, 'arrastra un nudo · viento, gravedad y rigidez en los deslizadores', W - 12, H2 - 10, 'right');
      }

      return {
        state: st, draw, reset,
        update(env2, dt) { simulate(dt); },
      };
    },
  });

  /* ============================================================
     3 · fis-deslizar: ejes separados vs movimiento conjunto
     ============================================================ */
  define('fis-deslizar', (() => {
    return {
      fps: 60, size: [340, 220], pixel: false, keys: true,
      create(env) {
        const W = 340, H2 = 220, PS = 12;
        const WALLS = [
          { x: 0, y: 0, w: W, h: 8 }, { x: 0, y: H2 - 8, w: W, h: 8 },
          { x: 0, y: 0, w: 8, h: H2 }, { x: W - 8, y: 0, w: 8, h: H2 },
          { x: 140, y: 20, w: 12, h: 120 },
          { x: 152, y: 140, w: 120, h: 12 },
        ];
        const GOAL = { x: 286, y: 184, w: 34, h: 24 };
        const st = { x: 40, y: 40, vx: 0, vy: 0, trail: [], reached: false, stuck: 0, mode: 'separado', input: false };
        const reset = () => { st.x = 40; st.y = 40; st.vx = 0; st.vy = 0; st.trail.length = 0; st.reached = false; st.stuck = 0; };
        reset();
        env.onParam('reset', 'click', reset);
        const overlap = (ax, ay, aw, ah, b) => ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
        const hits = (x, y) => WALLS.some((w) => overlap(x, y, PS, PS, w));

        function draw(env2) {
          const ctx = env2.ctx;
          ctx.fillStyle = '#0d1322'; ctx.fillRect(0, 0, W, H2);
          // rejilla
          ctx.strokeStyle = 'rgba(120,140,200,0.07)'; ctx.lineWidth = 1;
          for (let x = 0; x <= W; x += 20) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H2); ctx.stroke(); }
          for (let y = 0; y <= H2; y += 20) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); }
          // meta
          const g = ctx.createLinearGradient(GOAL.x, GOAL.y, GOAL.x + GOAL.w, GOAL.y + GOAL.h);
          g.addColorStop(0, 'rgba(56,217,128,0.25)'); g.addColorStop(1, 'rgba(56,217,128,0.55)');
          ctx.fillStyle = g; ctx.fillRect(GOAL.x, GOAL.y, GOAL.w, GOAL.h);
          ctx.strokeStyle = '#38d980'; ctx.lineWidth = 1.5; ctx.strokeRect(GOAL.x + 0.5, GOAL.y + 0.5, GOAL.w - 1, GOAL.h - 1);
          ctx.fillStyle = '#38d980'; ctx.font = MONO; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('META', GOAL.x + GOAL.w / 2, GOAL.y + GOAL.h / 2 + 1);
          // muros
          for (const w of WALLS) {
            ctx.fillStyle = '#3a4a6e'; ctx.fillRect(w.x, w.y, w.w, w.h);
            ctx.fillStyle = '#5d74a4'; ctx.fillRect(w.x, w.y, w.w, Math.min(2, w.h));
          }
          // estela
          ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,154,98,0.35)';
          ctx.beginPath();
          st.trail.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x + PS / 2, y + PS / 2); else ctx.lineTo(x + PS / 2, y + PS / 2); });
          ctx.stroke();
          // jugador
          ctx.fillStyle = '#ff9a62'; ctx.fillRect(st.x, st.y, PS, PS);
          ctx.strokeStyle = '#ffd0a8'; ctx.lineWidth = 1.5; ctx.strokeRect(st.x + 0.75, st.y + 0.75, PS - 1.5, PS - 1.5);
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(st.x + PS / 2, st.y + PS / 2, 2, 0, Math.PI * 2); ctx.fill();

          // HUD
          pill(ctx, `resolución: ${st.mode === 'juntos' ? 'AMBOS EJES A LA VEZ' : 'EJE A EJE (desliza)'}`, 14, 18);
          let msg = '';
          if (st.reached) msg = st.mode === 'juntos' ? '¡META! (con juntos no deberías llegar)' : '¡META! deslizó por los muros';
          else if (st.stuck > 0.25) msg = 'ATASCADO contra el muro…';
          if (msg) pill(ctx, msg, W / 2, H2 - 14, 'center', st.reached ? '#7ff0b3' : '#ffcf5c');
          ctx.font = MONO; ctx.fillStyle = '#6c7699'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.fillText('flechas / WASD: mueve · R: reiniciar', 14, H2 - 4);
        }

        return {
          state: st,
          update(env2, dt) {
            if (env2.just('KeyR')) reset();
            const mode = env2.val('mode', 'separado');
            st.mode = mode;
            const speed = env2.val('speed', 170);
            let ix = (env2.down('ArrowRight') || env2.down('KeyD') ? 1 : 0) - (env2.down('ArrowLeft') || env2.down('KeyA') ? 1 : 0);
            let iy = (env2.down('ArrowDown') || env2.down('KeyS') ? 1 : 0) - (env2.down('ArrowUp') || env2.down('KeyW') ? 1 : 0);
            const len = Math.hypot(ix, iy);
            st.input = len > 0;
            if (len > 0) { ix /= len; iy /= len; }
            const ox = st.x, oy = st.y;
            if (!st.reached) {
              const nx = st.x + ix * speed * dt, ny = st.y + iy * speed * dt;
              if (mode === 'juntos') {
                if (!hits(nx, ny)) { st.x = nx; st.y = ny; }
              } else {
                if (!hits(nx, st.y)) st.x = nx;
                if (!hits(st.x, ny)) st.y = ny;
              }
              if (overlap(st.x, st.y, PS, PS, GOAL)) st.reached = true;
              if (st.input && Math.abs(st.x - ox) < 0.01 && Math.abs(st.y - oy) < 0.01) st.stuck += dt; else st.stuck = 0;
            }
            st.vx = (st.x - ox) / dt; st.vy = (st.y - oy) / dt;
            st.trail.push([st.x, st.y]);
            if (st.trail.length > 180) st.trail.shift();
          },
          draw,
        };
      },
    };
  })());

  /* ============================================================
     4 · fis-orbita: gravedad central v = sqrt(GM/r)
     ============================================================ */
  define('fis-orbita', {
    fps: 60, size: [360, 240], pixel: false, keys: false,
    create(env) {
      const W = 360, H2 = 240;
      const CX = 180, CY = 120, STAR_R = 12;
      const COLORS = ['#5fd6c8', '#ffcf5c', '#ff7d9c', '#9bd86a', '#c39bff', '#ff9a62'];
      const st = { bodies: [], drag: null, colorIdx: 0, t: 0 };

      function addOrbit(r, angle, color) {
        const GM = 250000;
        const x = CX + Math.cos(angle) * r, y = CY + Math.sin(angle) * r;
        const v = Math.sqrt(GM / r);
        st.bodies.push({
          x, y, vx: -Math.sin(angle) * v, vy: Math.cos(angle) * v,
          r: 5, color, trail: [], born: st.t,
        });
      }
      function reset() {
        st.bodies.length = 0; st.colorIdx = 0; st.drag = null; st.t = 0;
        addOrbit(44, -0.6, '#5fd6c8');
        addOrbit(78, 1.4, '#ffcf5c');
        addOrbit(108, 3.1, '#ff7d9c');
      }
      reset();
      env.onParam('reset', 'click', reset);
      env.onPointerDown((x, y) => {
        st.drag = { x0: x, y0: y, x, y, down: true };
      });

      function launch() {
        const d = st.drag;
        if (!d) return;
        const vx = (d.x0 - d.x) * 1.15, vy = (d.y0 - d.y) * 1.15;
        if (Math.hypot(vx, vy) < 4) return; // clic sin arrastre = sin lanzamiento
        if (st.bodies.length >= 40) st.bodies.shift();
        st.bodies.push({
          x: clamp(d.x0, 12, W - 12), y: clamp(d.y0, 12, H2 - 12), vx, vy,
          r: 4.5, color: COLORS[st.colorIdx++ % COLORS.length], trail: [], born: st.t,
        });
      }

      function draw(env2) {
        const ctx = env2.ctx;
        const GM = env2.val('GM', 250000);
        const trails = env2.flag('trails', true);
        ctx.fillStyle = '#070b16'; ctx.fillRect(0, 0, W, H2);
        // campo de estrellas fijo
        let seed = 12345;
        for (let i = 0; i < 46; i++) {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const x = seed % W; seed = (seed * 1664525 + 1013904223) >>> 0;
          const y = seed % H2;
          ctx.fillStyle = `rgba(200,215,255,${0.15 + (i % 4) * 0.08})`;
          ctx.fillRect(x, y, 1, 1);
        }
        // estela
        if (trails) {
          for (const b of st.bodies) {
            if (b.trail.length < 2) continue;
            ctx.lineWidth = 1.2; ctx.strokeStyle = b.color + '66';
            ctx.beginPath();
            b.trail.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
            ctx.stroke();
          }
        }
        // estrella
        const halo = ctx.createRadialGradient(CX, CY, 2, CX, CY, 44);
        halo.addColorStop(0, 'rgba(255,244,200,0.95)');
        halo.addColorStop(0.22, 'rgba(255,214,110,0.55)');
        halo.addColorStop(1, 'rgba(255,180,60,0)');
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(CX, CY, 44, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff4c8'; ctx.beginPath(); ctx.arc(CX, CY, STAR_R, 0, Math.PI * 2); ctx.fill();
        // cuerpos
        for (const b of st.bodies) {
          const g = ctx.createRadialGradient(b.x - 1.5, b.y - 1.5, 0.5, b.x, b.y, b.r);
          g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, b.color); g.addColorStop(1, b.color);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        }
        // arrastre (slingshot)
        if (st.drag && st.drag.down) {
          const d = st.drag;
          ctx.strokeStyle = 'rgba(255,207,92,0.85)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(d.x0, d.y0); ctx.lineTo(d.x, d.y); ctx.stroke(); ctx.setLineDash([]);
          // vector de velocidad previsto
          const vx = (d.x0 - d.x) * 1.15, vy = (d.y0 - d.y) * 1.15;
          ctx.strokeStyle = '#9bd86a'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(d.x0, d.y0); ctx.lineTo(d.x0 + vx * 0.35, d.y0 + vy * 0.35); ctx.stroke();
          ctx.fillStyle = '#9bd86a'; ctx.beginPath(); ctx.arc(d.x0, d.y0, 3, 0, Math.PI * 2); ctx.fill();
        }
        pill(ctx, 'arrastra para lanzar un planeta · reset para las órbitas base', 14, 16);
        pill(ctx, `v = √(GM/r) · GM=${GM} · cuerpos ${st.bodies.length}`, W - 12, H2 - 10, 'right');
      }

      return {
        state: st, draw, reset,
        update(env2, dt) {
          const GM = env2.val('GM', 250000);
          const trails = env2.flag('trails', true);
          // gestionar arrastre
          if (st.drag) {
            if (env2.pointer.down) {
              st.drag.x = env2.pointer.x; st.drag.y = env2.pointer.y;
            } else {
              // arrastre rápido dentro del mismo frame: el último puntero es válido
              st.drag.x = env2.pointer.x; st.drag.y = env2.pointer.y;
              st.drag.down = false;
              launch();
              st.drag = null;
            }
          }
          // integrar con 2 subpasos
          const sub = 2, h = dt / sub;
          const soft = 12;
          for (const b of st.bodies) {
            for (let s = 0; s < sub; s++) {
              const dx = CX - b.x, dy = CY - b.y;
              const d2 = dx * dx + dy * dy + soft * soft;
              const d = Math.sqrt(d2);
              const a = GM / d2;
              b.vx += (dx / d) * a * h;
              b.vy += (dy / d) * a * h;
              b.x += b.vx * h;
              b.y += b.vy * h;
            }
            if (trails) { b.trail.push([b.x, b.y]); if (b.trail.length > 130) b.trail.shift(); } else b.trail.length = 0;
          }
          // eliminar los que caen en la estrella o se escapan
          st.bodies = st.bodies.filter((b) => {
            const d = Math.hypot(b.x - CX, b.y - CY);
            return d > STAR_R + 1 && d < 720 && b.x > -400 && b.x < W + 400 && b.y > -400 && b.y < H2 + 400;
          });
          st.t += dt;
        },
      };
    },
  });
})();
