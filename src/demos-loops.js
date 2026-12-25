/* ============================================================
   Demos de gameplay loops:
   - loop-tuner  simulador de core loop (acción → recompensa → inversión → mejora)
   - loop-curve  curvas de pacing/enganche conceptuales por género
   ============================================================ */
(() => {
  'use strict';
  const define = window.__gdmDefineDemo;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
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
  const fmt = (n) => {
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(1) + 'k';
    if (n >= 100) return Math.round(n).toString();
    return (Math.round(n * 10) / 10).toString();
  };

  /* ============================================================
     1 · loop-tuner: core loop jugable
     ============================================================ */
  define('loop-tuner', {
    fps: 30, size: [380, 240], pixel: false, keys: true, label: 'Simulador de core loop',
    create(env) {
      const W = 380, H2 = 240;
      const st = {
        ore: 0, total: 0, level: 0, cost: 10, perClick: 2, perSec: 0,
        clicks: 0, buys: 0, time: 0, phase: null, phaseT: 0,
        pops: [], history: [], histT: 0, autoT: 0, shake: 0, mineX: 86, mineY: 140,
      };
      const PHASES = ['accion', 'recompensa', 'inversion', 'mejora'];
      const PHASE_LABEL = { accion: 'ACCIÓN', recompensa: 'RECOMPENSA', inversion: 'INVERSIÓN', mejora: 'MEJORA' };
      function recalc() {
        const reward = env.val('reward', 2);
        const growth = env.val('growth', 1.15);
        st.perClick = reward + st.level;
        st.perSec = st.level * reward * 0.6;
        st.cost = 10 * Math.pow(growth, st.level);
      }
      env.onParam('reward', 'input', recalc);
      env.onParam('growth', 'input', recalc);
      function reset() {
        st.ore = 0; st.total = 0; st.level = 0; st.cost = 10;
        st.clicks = 0; st.buys = 0; st.time = 0; st.phase = 'accion'; st.phaseT = 0.7;
        st.pops = []; st.history = []; st.histT = 0; st.autoT = 0; st.shake = 0;
        recalc();
      }
      reset();
      function setPhase(p) { st.phase = p; st.phaseT = 0.65; }
      function mine() {
        st.ore += st.perClick; st.total += st.perClick; st.clicks++;
        st.pops.push({ text: '+' + fmt(st.perClick), x: st.mineX + (Math.random() - 0.5) * 46, y: st.mineY - 26, t: 0.8 });
        setPhase('recompensa');
        recalc();
      }
      function buy() {
        if (st.ore < st.cost) { st.shake = 0.22; return; }
        st.ore -= st.cost; st.level++; st.buys++;
        setPhase('mejora');
        recalc();
      }
      env.onParam('mine', 'click', mine);
      env.onParam('buy', 'click', buy);
      env.onParam('reset', 'click', reset);
      env.onPointerDown(() => mine());

      return {
        state: st, reset, draw(env2) {
          const ctx = env2.ctx;
          ctx.fillStyle = '#0d1220'; ctx.fillRect(0, 0, W, H2);
          const shake = st.shake > 0 ? Math.sin(st.shake * 90) * 3 : 0;
          // --- diagrama del loop (4 fases) ---
          const nodes = [
            ['accion', 'ACCIÓN', 'clic'], ['recompensa', 'RECOMPENSA', 'oro'],
            ['inversion', 'INVERSIÓN', 'comprar'], ['mejora', 'MEJORA', '+ritmo'],
          ];
          const nw = 78, gap = 14, x0 = (W - (nw * 4 + gap * 3)) / 2, ny = 14;
          nodes.forEach(([id, label, sub], i) => {
            const x = x0 + i * (nw + gap);
            const hot = st.phase === id;
            ctx.fillStyle = hot ? 'rgba(195,155,255,0.22)' : 'rgba(30,38,64,0.9)';
            ctx.strokeStyle = hot ? '#c39bff' : '#2f3b60'; ctx.lineWidth = hot ? 2 : 1;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(x, ny, nw, 30, 6); else ctx.rect(x, ny, nw, 30);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = hot ? '#f1e8ff' : '#aab6d6'; ctx.font = '700 8px ui-monospace, monospace';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(label, x + nw / 2, ny + 10);
            ctx.fillStyle = hot ? '#c39bff' : '#6c7699'; ctx.font = '600 7.5px ui-monospace, monospace';
            ctx.fillText(sub, x + nw / 2, ny + 21);
            if (i < 3) {
              ctx.strokeStyle = '#4a5a88'; ctx.lineWidth = 1.2;
              ctx.beginPath(); ctx.moveTo(x + nw + 2, ny + 15); ctx.lineTo(x + nw + gap - 3, ny + 15); ctx.stroke();
              ctx.fillStyle = '#4a5a88';
              ctx.beginPath(); ctx.moveTo(x + nw + gap - 3, ny + 15); ctx.lineTo(x + nw + gap - 7, ny + 12); ctx.lineTo(x + nw + gap - 7, ny + 18); ctx.closePath(); ctx.fill();
            }
          });
          // flecha de retorno (mejora -> acción) por debajo
          ctx.strokeStyle = '#3b4a72'; ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x0 + 3 * (nw + gap) + nw / 2, ny + 32);
          ctx.lineTo(x0 + 3 * (nw + gap) + nw / 2, ny + 40);
          ctx.lineTo(x0 + nw / 2, ny + 40);
          ctx.lineTo(x0 + nw / 2, ny + 34);
          ctx.stroke();
          ctx.fillStyle = '#3b4a72';
          ctx.beginPath(); ctx.moveTo(x0 + nw / 2, ny + 33); ctx.lineTo(x0 + nw / 2 - 3, ny + 38); ctx.lineTo(x0 + nw / 2 + 3, ny + 38); ctx.closePath(); ctx.fill();

          // --- botón minar ---
          const mx = st.mineX, my = st.mineY;
          const mg = ctx.createRadialGradient(mx - 10, my - 12, 4, mx, my, 40);
          mg.addColorStop(0, '#ffe9a8'); mg.addColorStop(0.35, '#ffcf5c'); mg.addColorStop(1, '#b07a2a');
          ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx + shake, my, 34, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(40,24,8,0.65)'; ctx.lineWidth = 3; ctx.stroke();
          ctx.fillStyle = '#2a1c0a'; ctx.font = '800 10px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('MINAR', mx + shake, my - 2);
          ctx.font = '600 8px ui-monospace, monospace'; ctx.fillStyle = '#5a4018';
          ctx.fillText('clic / Z', mx + shake, my + 10);

          // pops flotantes
          for (const p of st.pops) {
            ctx.globalAlpha = clamp(p.t / 0.4, 0, 1);
            ctx.fillStyle = '#ffe9a8'; ctx.font = '800 12px ui-sans-serif, system-ui, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
            ctx.fillText(p.text, p.x, p.y);
            ctx.globalAlpha = 1;
          }

          // --- tarjeta de mejora ---
          const cx = 164, cy = 74, cw = 202, ch = 74;
          const afford = st.ore >= st.cost;
          ctx.fillStyle = afford ? 'rgba(56,217,128,0.10)' : 'rgba(30,38,64,0.8)';
          ctx.strokeStyle = afford ? 'rgba(56,217,128,0.55)' : '#2f3b60'; ctx.lineWidth = 1;
          ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx, cy, cw, ch, 8); else ctx.rect(cx, cy, cw, ch); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#e9effb'; ctx.font = '700 11px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.fillText(`MEJORA nivel ${st.level}`, cx + 12, cy + 20);
          ctx.fillStyle = '#9aa5c6'; ctx.font = '600 9px ui-monospace, monospace';
          ctx.fillText(`+1 por clic · +${fmt(st.perSec + env.val('reward', 2) * 0.6)}/s`, cx + 12, cy + 36);
          ctx.fillStyle = afford ? '#7ff0b3' : '#ff9a62';
          ctx.fillText(`coste ${fmt(st.cost)} oro · X / botón`, cx + 12, cy + 52);
          ctx.fillStyle = '#6c7699'; ctx.font = '600 8.5px ui-monospace, monospace';
          const nextCost = st.cost * env.val('growth', 1.15);
          ctx.fillText(`siguiente coste: ${fmt(nextCost)} (×${Number(env.val('growth', 1.15)).toFixed(2)})`, cx + 12, cy + 66);

          // --- HUD y gráfica ---
          pill(ctx, `ORO ${fmt(st.ore)} · +${fmt(st.perClick)}/clic · +${fmt(st.perSec)}/s`, 12, 66);
          const gx = 162, gy = 158, gw = 206, gh = 66;
          ctx.fillStyle = 'rgba(10,14,26,0.85)'; ctx.fillRect(gx, gy, gw, gh);
          ctx.strokeStyle = '#2b3555'; ctx.lineWidth = 1; ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);
          ctx.fillStyle = '#6c7699'; ctx.font = '600 8px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.fillText('ORO / INGRESO POR SEGUNDO', gx + 7, gy + 11);
          if (st.history.length > 1) {
            const t0 = st.history[0].t, t1 = Math.max(st.time, t0 + 1);
            const maxOre = Math.max(...st.history.map((h) => h.ore), 1);
            const maxCps = Math.max(...st.history.map((h) => h.cps), 1);
            ctx.strokeStyle = '#ffcf5c'; ctx.lineWidth = 1.6; ctx.beginPath();
            st.history.forEach((h, i) => {
              const x = gx + 6 + ((h.t - t0) / (t1 - t0)) * (gw - 12);
              const y = gy + gh - 7 - (h.ore / maxOre) * (gh - 22);
              if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            });
            ctx.stroke();
            ctx.strokeStyle = '#c39bff'; ctx.lineWidth = 1.2; ctx.beginPath();
            st.history.forEach((h, i) => {
              const x = gx + 6 + ((h.t - t0) / (t1 - t0)) * (gw - 12);
              const y = gy + gh - 7 - (h.cps / maxCps) * (gh - 22);
              if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            });
            ctx.stroke();
          } else {
            ctx.fillStyle = '#3d4a70'; ctx.font = '600 9px ui-monospace, monospace'; ctx.textAlign = 'center';
            ctx.fillText('minará aquí tu curva de progreso…', gx + gw / 2, gy + gh / 2 + 6);
          }
          pill(ctx, 'Space/Z mina · X compra · R reinicia', W - 12, H2 - 10, 'right');
        },
        update(env2, dt) {
          recalc();
          st.time += dt;
          // ingresos pasivos
          st.ore += st.perSec * dt; st.total += st.perSec * dt;
          // auto-clic opcional
          if (env2.flag('auto', false)) {
            st.autoT -= dt;
            if (st.autoT <= 0) { st.autoT = 1; mine(); }
          }
          // input teclado
          if (env2.just('Space') || env2.just('KeyZ')) mine();
          if (env2.just('KeyX')) buy();
          if (env2.just('KeyR')) reset();
          // fases y pops
          if (st.phaseT > 0) { st.phaseT -= dt; if (st.phaseT <= 0 && st.phase) st.phase = null; }
          if (st.shake > 0) st.shake = Math.max(0, st.shake - dt);
          for (const p of st.pops) p.t -= dt;
          st.pops = st.pops.filter((p) => p.t > 0);
          st.histT -= dt;
          if (st.histT <= 0) {
            st.histT = 0.25;
            st.history.push({ t: st.time, ore: st.ore, cps: st.perSec });
            if (st.history.length > 240) st.history.shift();
          }
        },
      };
    },
  });

  /* ============================================================
     2 · loop-curve: pacing conceptual por género
     ============================================================ */
  define('loop-curve', {
    fps: 30, size: [380, 240], pixel: false, keys: false,
    create(env) {
      const W = 380, H2 = 240;
      const GENRES = {
        arcade: {
          name: 'Arcade / acción', color: '#ff9a62',
          note: 'Picos cortos y reinicio inmediato: el enganche está en la repetición rápida y la puntuación.',
          y: (t, hook) => {
            const spike = 16 * Math.exp(-Math.pow((t % 4) - 1.2, 2) / 2.2);
            return clamp(66 + 12 * (1 - Math.exp(-t / 2)) + spike - t * 0.25 + (hook - 0.5) * 26 * Math.exp(-t / 12), 5, 100);
          },
          events: [[0.5, 'primera partida'], [4, 'retry inmediato'], [14, 'puntuación personal'], [30, 'domina el patrón']],
        },
        plataformas: {
          name: 'Plataformas / aventura', color: '#5fd6c8',
          note: 'Arranque suave; la curva sube con descubrimientos, checkpoints y nuevas habilidades.',
          y: (t, hook) => clamp(22 + 68 * (1 - Math.exp(-t / 18)) + (hook - 0.5) * 26 * Math.exp(-t / 14), 5, 100),
          events: [[1, 'primer salto'], [8, 'primer checkpoint'], [22, 'nueva habilidad'], [40, 'cima / jefe']],
        },
        roguelike: {
          name: 'Roguelike / roguelite', color: '#c39bff',
          note: 'Dientes de sierra: cada run sube y cae, pero la base sube con la progresión permanente.',
          y: (t, hook) => {
            const run = (t % 9) / 9;
            const saw = Math.sin(run * Math.PI) * 18;
            const meta = 34 + 42 * (1 - Math.exp(-t / 26));
            return clamp(meta + saw - 10 + (hook - 0.5) * 22 * Math.exp(-t / 16), 5, 100);
          },
          events: [[3, 'death → meta'], [9, 'nuevo build'], [18, 'desbloqueo'], [36, 'maestría']],
        },
        incremental: {
          name: 'Incremental / idle', color: '#ff7d9c',
          note: 'Recompensa inmediata y luego meseta; los picos llegan con automatización y prestigio.',
          y: (t, hook) => {
            const early = 46 * (1 - Math.exp(-t / 0.8));
            const grind = -22 * (1 - Math.exp(-t / 10)) * (t > 4 ? 1 : 0.3);
            const prest = 18 * Math.sin(Math.max(0, t - 12) * 0.25) * (t > 12 ? 1 : 0);
            const sp = 14 * Math.exp(-Math.pow(t - 12, 2) / 14) + 14 * Math.exp(-Math.pow(t - 30, 2) / 20);
            return clamp(38 + early + grind + prest + sp + (hook - 0.5) * 26 * Math.exp(-t / 10), 5, 100);
          },
          events: [[0.5, 'primer clic'], [5, 'primera mejora'], [12, 'automatización'], [30, 'primer prestigio']],
        },
        rpg: {
          name: 'RPG / narrativa', color: '#9bd86a',
          note: 'Curva lenta con hitos: historia, build y jefes sostienen el interés; el hook acorta el arranque.',
          y: (t, hook) => {
            const beats = 7 * Math.exp(-Math.pow((t % 15) - 7, 2) / 16);
            return clamp(18 + 64 * (1 - Math.exp(-t / 20)) + beats + (hook - 0.5) * 24 * Math.exp(-t / 18), 5, 100);
          },
          events: [[2, 'tutorial'], [10, 'primer jefe'], [25, 'giro de trama'], [45, 'build completa']],
        },
      };

      return {
        state: { genre: 'arcade', hook: 0.5 },
        draw(env2) {
          const ctx = env2.ctx;
          const genreKey = env2.val('genre', 'arcade');
          const g = GENRES[genreKey] || GENRES.arcade;
          const hook = env2.val('hook', 0.5);
          env2.root.querySelectorAll('[data-curve-note]').forEach((el) => { el.textContent = g.note; });
          ctx.fillStyle = '#0c1120'; ctx.fillRect(0, 0, W, H2);
          // área de gráfica
          const px = 40, py = 28, pw = W - 58, ph = H2 - 78;
          ctx.fillStyle = 'rgba(10,15,28,0.9)'; ctx.fillRect(px, py, pw, ph);
          ctx.strokeStyle = 'rgba(120,140,200,0.13)'; ctx.lineWidth = 1;
          for (let i = 0; i <= 5; i++) {
            const y = py + (ph * i) / 5;
            ctx.beginPath(); ctx.moveTo(px, y + 0.5); ctx.lineTo(px + pw, y + 0.5); ctx.stroke();
          }
          for (let i = 0; i <= 6; i++) {
            const x = px + (pw * i) / 6;
            ctx.beginPath(); ctx.moveTo(x + 0.5, py); ctx.lineTo(x + 0.5, py + ph); ctx.stroke();
          }
          // etiquetas de ejes
          ctx.fillStyle = '#6c7699'; ctx.font = '600 8.5px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.fillText('ENGANCHE (conceptual)', px, 18);
          ctx.textAlign = 'center';
          [0, 10, 20, 30, 40, 50, 60].forEach((m, i) => ctx.fillText(m + (i === 6 ? ' min' : ''), px + (pw * i) / 6, py + ph + 12));

          // curva
          const pts = [];
          const N = 180;
          for (let i = 0; i <= N; i++) {
            const t = (i / N) * 60;
            const y = clamp(g.y(t, hook), 0, 100);
            pts.push([px + (t / 60) * pw, py + ph - (y / 100) * ph]);
          }
          // relleno
          ctx.beginPath();
          ctx.moveTo(pts[0][0], py + ph);
          pts.forEach(([x, y]) => ctx.lineTo(x, y));
          ctx.lineTo(pts[pts.length - 1][0], py + ph); ctx.closePath();
          const grad = ctx.createLinearGradient(0, py, 0, py + ph);
          grad.addColorStop(0, g.color + '55'); grad.addColorStop(1, g.color + '00');
          ctx.fillStyle = grad; ctx.fill();
          // línea
          ctx.strokeStyle = g.color; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
          ctx.beginPath(); pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }); ctx.stroke();
          // hooks iniciales
          ctx.fillStyle = g.color; ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], 3, 0, Math.PI * 2); ctx.fill();

          // marcadores de eventos
          let lastLabelX = -999;
          g.events.forEach(([tm, label]) => {
            const x = px + (Math.min(tm, 60) / 60) * pw;
            const tIdx = Math.round((Math.min(tm, 60) / 60) * N);
            const y = pts[tIdx][1];
            ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
            ctx.beginPath(); ctx.moveTo(x + 0.5, py); ctx.lineTo(x + 0.5, py + ph); ctx.stroke(); ctx.setLineDash([]);
            ctx.fillStyle = '#0c1120'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = g.color; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#aab6d6'; ctx.font = '600 8px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
            const ly = py + 12 + (x - lastLabelX < 92 ? 12 : 0);
            ctx.fillText(label, Math.min(x + 4, px + pw - 72), ly);
            lastLabelX = x;
          });

          // pie
          ctx.fillStyle = g.color; ctx.font = '700 10px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.fillText(g.name.toUpperCase(), 12, H2 - 20);
          ctx.fillStyle = '#6c7699'; ctx.font = '600 8.5px ui-monospace, monospace';
          ctx.fillText('curva conceptual · no son datos medidos', 12, H2 - 8);
          pill(ctx, `hook ${Math.round(hook * 100)}%`, W - 12, 16, 'right');
        },
        update() {},
      };
    },
  });
})();
