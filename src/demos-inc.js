/* ============================================================
   Demo incremental: inc-clicker
   Mini juego idle con 3 generadores, coste geométrico (1.15×),
   clic manual, ingresos pasivos, avance rápido y prestigio.
   ============================================================ */
(() => {
  'use strict';
  const define = window.__gdmDefineDemo;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const MONO = '600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  const BUILDINGS = [
    { name: 'Curiosear', baseCost: 15, baseCps: 0.5, color: '#ffcf5c' },
    { name: 'Mina', baseCost: 100, baseCps: 4, color: '#5fd6c8' },
    { name: 'Fábrica', baseCost: 1100, baseCps: 30, color: '#ff7d9c' },
  ];
  const GOAL = 1000; // total de la run para poder ascender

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
    if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(1) + 'k';
    if (n >= 100) return Math.round(n).toString();
    return (Math.round(n * 10) / 10).toString();
  };

  define('inc-clicker', {
    fps: 30, size: [420, 260], pixel: false, keys: false, label: 'Mini juego incremental',
    create(env) {
      const W = 420, H2 = 260;
      const st = {
        cookies: 0, total: 0, allTime: 0, clicks: 0, chips: 0, ascensions: 0,
        buildings: [0, 0, 0], cps: 0, mult: 1, time: 0,
        pops: [], history: [], histT: 0, t: 0, lastMsg: null, msgT: 0, pulse: 0, autoT: 0,
      };
      function growth() { return clamp(env.val('growth', 1.15), 1.01, 1.5); }
      function costOf(i) { return BUILDINGS[i].baseCost * Math.pow(growth(), st.buildings[i]); }
      function recalc() {
        const g = growth();
        st.mult = 1 + st.chips * 0.1;
        let cps = 0;
        BUILDINGS.forEach((b, i) => { cps += st.buildings[i] * b.baseCps; });
        st.cps = cps * st.mult;
        // costes (se leen con costOf; aquí nada más que saneza)
        void g;
      }
      function reset(full = true) {
        st.cookies = 0; st.total = 0; st.buildings = [0, 0, 0]; st.time = 0; st.pops = []; st.history = []; st.histT = 0;
        st.lastMsg = null; st.msgT = 0; st.pulse = 0; st.autoT = 0;
        if (full) { st.allTime = 0; st.clicks = 0; st.chips = 0; st.ascensions = 0; }
        recalc();
      }
      reset(true);
      function popup(text, x, y, col = '#7ff0b3') { st.pops.push({ text, x, y, t: 0.9, col }); if (st.pops.length > 24) st.pops.shift(); }
      function clickCookie() {
        const v = 1 * st.mult;
        st.cookies += v; st.total += v; st.allTime += v; st.clicks++; st.pulse = 0.18;
        popup('+' + fmt(v), 92 + (Math.random() - 0.5) * 40, 112 + (Math.random() - 0.5) * 16, '#ffe9a8');
      }
      function buy(i) {
        const c = costOf(i);
        if (st.cookies < c) { st.lastMsg = `Faltan ${fmt(c - st.cookies)} cookies`; st.msgT = 1.2; return; }
        st.cookies -= c; st.buildings[i]++; recalc();
        popup(`+1 ${BUILDINGS[i].name}`, 286, 58 + i * 38 + 6, BUILDINGS[i].color);
        st.lastMsg = `${BUILDINGS[i].name} comprado`; st.msgT = 1;
      }
      function ascendGain() { return Math.floor(Math.sqrt(st.total / GOAL)); }
      function ascend() {
        const gain = ascendGain();
        if (st.total < GOAL || gain < 1) { st.lastMsg = `Necesitas ${GOAL} totales en la run (llevas ${fmt(st.total)})`; st.msgT = 1.4; return; }
        st.chips += gain; st.ascensions++;
        st.cookies = 0; st.total = 0; st.buildings = [0, 0, 0]; st.history = [];
        recalc();
        popup(`ASCENSIÓN +${gain} chips`, 210, 120, '#ffcf5c');
        st.lastMsg = `+${gain} chips · multiplicador ×${st.mult.toFixed(1)}`; st.msgT = 1.6;
      }
      function skip(sec) {
        const gain = st.cps * sec;
        st.cookies += gain; st.total += gain; st.allTime += gain; st.time += sec;
        st.history.push({ t: st.time, cps: st.cps });
        if (st.history.length > 200) st.history.shift();
        popup(`+${fmt(gain)} (${sec}s)`, 300, 220, '#5fd6c8');
      }
      env.onParam('click', 'click', clickCookie);
      env.onParam('buy0', 'click', () => buy(0));
      env.onParam('buy1', 'click', () => buy(1));
      env.onParam('buy2', 'click', () => buy(2));
      env.onParam('ascend', 'click', ascend);
      env.onParam('skip10', 'click', () => skip(10));
      env.onParam('reset', 'click', () => reset(true));
      env.onParam('growth', 'input', () => { recalc(); });
      env.onPointerDown((x, y) => {
        // clic sobre la galleta o en cualquier zona libre de la mitad izquierda
        if (x < 160) clickCookie(); else if (y > 60 && y < 174) { const i = Math.floor((y - 54) / 38); if (i >= 0 && i < 3) buy(i); }
      });

      return {
        state: st, reset, costOf, ascendGain, draw(env2) {
          const ctx = env2.ctx;
          ctx.fillStyle = '#0c1120'; ctx.fillRect(0, 0, W, H2);
          const bg = ctx.createLinearGradient(0, 0, 0, H2);
          bg.addColorStop(0, 'rgba(255,125,156,0.08)'); bg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H2);

          // --- HUD superior ---
          ctx.fillStyle = '#e9effb'; ctx.font = '800 22px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          const cookiesText = fmt(st.cookies);
          ctx.fillText(cookiesText, 14, 30);
          const cookiesW = ctx.measureText(cookiesText).width;
          ctx.fillStyle = '#9aa5c6'; ctx.font = MONO;
          ctx.fillText('cookies', 22 + cookiesW, 28);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#ffcf5c'; ctx.font = '700 11px ui-monospace, monospace';
          ctx.fillText(`${fmt(st.cps)}/s`, W - 14, 22);
          ctx.fillStyle = '#c39bff'; ctx.font = '600 9px ui-monospace, monospace';
          ctx.fillText(`chips ${st.chips} · ×${st.mult.toFixed(1)} · total run ${fmt(st.total)}`, W - 14, 36);
          ctx.fillStyle = '#6c7699'; ctx.font = '600 8.5px ui-monospace, monospace'; ctx.textAlign = 'left';
          ctx.fillText('cookies/s ↑', 14, 52);

          // --- galleta ---
          const cx = 92, cy = 142;
          const pr = 1 + Math.sin(st.t * 4) * 0.015 + st.pulse * 0.35;
          if (st.pulse > 0) st.pulse = Math.max(0, st.pulse - 0.02);
          const g = ctx.createRadialGradient(cx - 16, cy - 18, 6, cx, cy, 52 * pr);
          g.addColorStop(0, '#ffe9a8'); g.addColorStop(0.35, '#ffcf5c'); g.addColorStop(1, '#b07a2a');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 46 * pr, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(42,24,8,0.6)'; ctx.lineWidth = 3; ctx.stroke();
          // pepitas
          const seeds = [[-16, -10, 5], [10, -18, 4], [18, 8, 5], [-8, 14, 4], [-24, 8, 3], [4, 26, 3], [24, -6, 3]];
          ctx.fillStyle = 'rgba(74,44,14,0.8)';
          for (const [sx, sy, sr] of seeds) { ctx.beginPath(); ctx.arc(cx + sx * pr, cy + sy * pr, sr, 0, Math.PI * 2); ctx.fill(); }
          ctx.fillStyle = '#2a1c0a'; ctx.font = '800 11px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('CLIC', cx, cy + 2);
          ctx.font = '600 8.5px ui-monospace, monospace'; ctx.fillStyle = '#5a4018';
          ctx.fillText(`+${fmt(1 * st.mult)}`, cx, cy + 15);
          ctx.textBaseline = 'alphabetic';

          // --- filas de generadores ---
          const rx = 166, rw = 240;
          BUILDINGS.forEach((b, i) => {
            const y = 58 + i * 38;
            const c = costOf(i);
            const afford = st.cookies >= c;
            ctx.fillStyle = afford ? 'rgba(56,217,128,0.10)' : 'rgba(20,27,48,0.9)';
            ctx.strokeStyle = afford ? 'rgba(56,217,128,0.55)' : '#2b3658'; ctx.lineWidth = 1;
            ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(rx, y, rw, 32, 7); else ctx.rect(rx, y, rw, 32); ctx.fill(); ctx.stroke();
            ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(rx + 15, y + 16, 6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#e9effb'; ctx.font = '700 10px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
            ctx.fillText(`${b.name} ×${st.buildings[i]}`, rx + 26, y + 14);
            ctx.fillStyle = '#6c7699'; ctx.font = '600 8.5px ui-monospace, monospace';
            ctx.fillText(`+${fmt(b.baseCps * st.mult)}/s c/u`, rx + 26, y + 26);
            ctx.textAlign = 'right'; ctx.fillStyle = afford ? '#7ff0b3' : '#ff9a62'; ctx.font = '700 10px ui-monospace, monospace';
            ctx.fillText(`coste ${fmt(c)}`, rx + rw - 9, y + 20);
          });

          // --- ascender ---
          const ay = 176;
          const canAsc = st.total >= GOAL && ascendGain() >= 1;
          const gain = ascendGain();
          ctx.fillStyle = canAsc ? 'rgba(255,207,92,0.12)' : 'rgba(20,27,48,0.7)';
          ctx.strokeStyle = canAsc ? 'rgba(255,207,92,0.6)' : '#2b3658'; ctx.lineWidth = 1;
          ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(rx, ay, rw, 34, 7); else ctx.rect(rx, ay, rw, 34); ctx.fill(); ctx.stroke();
          ctx.fillStyle = canAsc ? '#ffcf5c' : '#7b86a8'; ctx.font = '700 10px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.fillText(canAsc ? `ASCENDER → +${gain} chips (×${(1 + (st.chips + gain) * 0.1).toFixed(1)})` : `ASCENDER: llega a ${GOAL} totales`, rx + 10, ay + 14);
          ctx.fillStyle = '#6c7699'; ctx.font = '600 8px ui-monospace, monospace';
          ctx.fillText(`progreso run ${fmt(st.total)} / ${GOAL} · ${st.ascensions} ascensiones`, rx + 10, ay + 27);

          // --- gráfica de historial / mensaje ---
          const gx = 14, gy = 218, gw = 392, gh = 26;
          ctx.fillStyle = 'rgba(10,14,26,0.8)'; ctx.fillRect(gx, gy, gw, gh);
          ctx.strokeStyle = '#2b3555'; ctx.lineWidth = 1; ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);
          if (st.history.length > 1) {
            const maxCps = Math.max(...st.history.map((h) => h.cps), 1);
            ctx.strokeStyle = '#5fd6c8'; ctx.lineWidth = 1.4; ctx.beginPath();
            st.history.forEach((h, i) => {
              const x = gx + 5 + (i / (st.history.length - 1)) * (gw - 10);
              const y = gy + gh - 4 - (h.cps / maxCps) * (gh - 8);
              if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            });
            ctx.stroke();
            ctx.fillStyle = '#6c7699'; ctx.font = '600 7.5px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
            ctx.fillText('INGRESO/SEC', gx + 5, gy - 3);
          } else {
            ctx.fillStyle = '#4a5880'; ctx.font = '600 9px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('la curva de ingresos aparecerá con la primera compra…', gx + gw / 2, gy + gh / 2 + 1);
          }
          // popups
          for (const p of st.pops) {
            if (!p.text) continue;
            ctx.globalAlpha = clamp(p.t / 0.4, 0, 1);
            ctx.fillStyle = p.col; ctx.font = '800 12px ui-sans-serif, system-ui, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
            ctx.fillText(p.text, p.x, p.y);
            ctx.globalAlpha = 1;
          }
          if (st.lastMsg && st.msgT > 0) {
            pill(ctx, st.lastMsg, W / 2, 50, 'center', '#ffe9a8');
          }
        },
        update(env2, dt) {
          st.t += dt;
          recalc();
          const gain = st.cps * dt;
          st.cookies += gain; st.total += gain; st.allTime += gain;
          st.time += dt;
          if (st.msgT > 0) st.msgT = Math.max(0, st.msgT - dt);
          for (const p of st.pops) p.t -= dt;
          st.pops = st.pops.filter((p) => p.t > 0);
          // registrar historia cada 0.5 s o al cambiar mucho
          st.histT -= dt;
          if (st.histT <= 0) {
            st.histT = 0.5;
            st.history.push({ t: st.time, cps: st.cps });
            if (st.history.length > 200) st.history.shift();
          }
          if (env2.flag('autoclick', false)) {
            st.autoT -= dt;
            if (st.autoT <= 0) { st.autoT = 0.5; clickCookie(); }
          }
        },
      };
    },
  });
})();
