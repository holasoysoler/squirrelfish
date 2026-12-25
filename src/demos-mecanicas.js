/* ============================================================
   Demos de mecánicas:
   - mec-push   riesgo-recompensa (push your luck)
   - mec-prob   probabilidad, varianza y sistema de pity
   - mec-combo  combos, ventana de acierto y feedback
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
  const fmt = (n) => (n >= 100 ? Math.round(n).toString() : (Math.round(n * 10) / 10).toString());

  /* ============================================================
     1 · mec-push: risk / reward
     ============================================================ */
  define('mec-push', {
    fps: 60, size: [360, 240], pixel: false, keys: true, label: 'Demo de riesgo y recompensa',
    create(env) {
      const W = 360, H2 = 240;
      const st = {
        pot: 0, pushes: 0, bank: 0, best: 0, busts: 0, cashes: 0, totalPushes: 0,
        risk: 0, last: null, flash: 0, history: [], t: 0,
      };
      function riskNow(pushes) {
        const base = env.val('base', 0.15), grow = env.val('grow', 0.06);
        return clamp(base + grow * pushes, 0, 0.95);
      }
      function gainNow() { return env.val('reward', 1); }
      function reset() {
        Object.assign(st, { pot: 0, pushes: 0, bank: 0, best: 0, busts: 0, cashes: 0, totalPushes: 0, risk: riskNow(0), last: null, flash: 0, history: [], t: 0 });
      }
      reset();
      env.onParam('reset', 'click', reset);
      function push() {
        const risk = riskNow(st.pushes);
        const gain = gainNow();
        st.pushes++; st.totalPushes++;
        const bust = Math.random() < risk;
        st.risk = risk;
        if (bust) {
          st.history.push({ type: 'bust', v: st.pot });
          st.last = { type: 'bust', text: `¡QUEMADO! −${fmt(st.pot)}` };
          st.busts++; st.pot = 0; st.pushes = 0; st.flash = 0.5;
        } else {
          st.pot += gain;
          st.last = { type: 'gain', text: `+${fmt(gain)} · riesgo ${(riskNow(st.pushes) * 100).toFixed(0)}%` };
        }
        if (st.history.length > 12) st.history.shift();
      }
      function cash() {
        if (st.pot <= 0) return;
        st.bank += st.pot; st.best = Math.max(st.best, st.pot); st.cashes++;
        st.history.push({ type: 'cash', v: st.pot });
        st.last = { type: 'cash', text: `COBRADO +${fmt(st.pot)}` };
        st.pot = 0; st.pushes = 0; st.flash = 0.35;
        if (st.history.length > 12) st.history.shift();
      }
      env.onParam('push', 'click', push);
      env.onParam('cash', 'click', cash);
      env.onPointerDown(() => push());
      reset();
      st.risk = riskNow(0);

      return {
        state: st, reset, draw(env2) {
          const ctx = env2.ctx;
          ctx.fillStyle = '#0f1220'; ctx.fillRect(0, 0, W, H2);
          const danger = clamp(st.risk, 0, 1);
          const bg = ctx.createRadialGradient(W * 0.5, H2 * 0.45, 20, W * 0.5, H2 * 0.45, 260);
          bg.addColorStop(0, `rgba(${Math.round(120 + danger * 135)},60,70,${0.10 + danger * 0.22})`);
          bg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H2);
          if (st.flash > 0) {
            ctx.fillStyle = st.last && st.last.type === 'bust' ? `rgba(255,70,70,${st.flash * 0.35})` : `rgba(56,217,128,${st.flash * 0.22})`;
            ctx.fillRect(0, 0, W, H2);
          }
          // panel del bote
          const cx = W / 2, cy = 104;
          ctx.fillStyle = 'rgba(16,22,40,0.92)'; ctx.strokeStyle = '#2b3658'; ctx.lineWidth = 1;
          ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(28, 48, W - 56, 112, 12); else ctx.rect(28, 48, W - 56, 112); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#9aa5c6'; ctx.font = MONO; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
          ctx.fillText('BOTE ACTUAL', cx, 68);
          ctx.fillStyle = '#ffcf5c'; ctx.font = '800 34px ui-sans-serif, system-ui, sans-serif';
          ctx.fillText(fmt(st.pot), cx, 102);
          ctx.fillStyle = '#6c7699'; ctx.font = MONO;
          ctx.fillText(`empujes seguidos: ${st.pushes} · ganancia +${fmt(gainNow())}`, cx, 118);
          // barra de riesgo
          const bx = 62, bw = W - 124, by = 132;
          ctx.fillStyle = '#1a2138'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, bw, 9, 5); else ctx.rect(bx, by, bw, 9); ctx.fill();
          const rg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
          rg.addColorStop(0, '#38d980'); rg.addColorStop(0.55, '#ffcf5c'); rg.addColorStop(1, '#ff5c5c');
          ctx.fillStyle = rg; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, Math.max(4, bw * danger), 9, 5); else ctx.rect(bx, by, bw * danger, 9); ctx.fill();
          ctx.fillStyle = '#e9effb'; ctx.font = MONO; ctx.textAlign = 'right';
          ctx.fillText(`riesgo de quemarse: ${(danger * 100).toFixed(0)}%`, bx + bw, by + 24);
          ctx.textAlign = 'left';
          ctx.fillText(`cobrar: ${fmt(st.pot)}`, bx, by + 24);

          // último resultado
          if (st.last) {
            ctx.textAlign = 'center'; ctx.font = '700 11px ui-sans-serif, system-ui, sans-serif';
            ctx.fillStyle = st.last.type === 'bust' ? '#ff7d7d' : st.last.type === 'cash' ? '#7ff0b3' : '#ffcf5c';
            ctx.fillText(st.last.text, cx, 176);
          }
          // stats
          pill(ctx, `banco ${fmt(st.bank)} · mejor ${fmt(st.best)} · quemados ${st.busts} · cobros ${st.cashes}`, 12, 20);
          // historial
          ctx.fillStyle = '#6c7699'; ctx.font = MONO; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.fillText('historial', 16, 198);
          st.history.slice(-10).forEach((h, i) => {
            const x = 16 + i * 33, y = 206, hh = clamp(h.v * 3, 4, 26);
            ctx.fillStyle = h.type === 'bust' ? '#ff5c5c' : h.type === 'cash' ? '#38d980' : '#ffcf5c';
            ctx.fillRect(x, y + (26 - hh), 24, hh);
          });
          // EV
          const gain = gainNow(), risk = riskNow(st.pushes);
          const evPush = (1 - risk) * (st.pot + gain);
          const evCash = st.pot;
          ctx.textAlign = 'right'; ctx.fillStyle = evPush >= evCash ? '#7ff0b3' : '#ff9a62'; ctx.font = MONO;
          ctx.fillText(`EV empujar ${fmt(evPush)} vs cobrar ${fmt(evCash)}`, W - 14, 231);
          pill(ctx, 'Space empuja · X cobra', W / 2, 20, 'center');
        },
        update(env2, dt) {
          st.t += dt;
          st.flash = Math.max(0, st.flash - dt);
          if (env2.just('Space') || env2.just('KeyZ')) push();
          if (env2.just('KeyX') || env2.just('KeyC')) cash();
          if (env2.just('KeyR')) reset();
          st.risk = riskNow(st.pushes);
        },
      };
    },
  });

  /* ============================================================
     2 · mec-prob: RNG y pity
     ============================================================ */
  define('mec-prob', {
    fps: 60, size: [360, 240], pixel: false, keys: false, label: 'Laboratorio de probabilidad y pity',
    create(env) {
      const W = 360, H2 = 240;
      const st = { attacks: 0, crits: 0, misses: 0, log: [], autoT: 0, flash: 0, sparks: [], t: 0 };
      function reset() {
        Object.assign(st, { attacks: 0, crits: 0, misses: 0, log: [], autoT: 0, flash: 0, sparks: [], t: 0 });
      }
      reset();
      function params() {
        const p = clamp(env.val('crit', 0.2), 0.001, 1);
        const pity = parseInt(env.val('pity', 8), 10);
        return { p, pity };
      }
      function attack() {
        const { p, pity } = params();
        const forced = pity > 0 && st.misses >= pity;
        const crit = forced || Math.random() < p;
        st.attacks++;
        if (crit) {
          st.crits++;
          st.misses = 0;
          st.log.push(1);
          st.flash = 0.35;
          for (let i = 0; i < 6; i++) st.sparks.push({ x: 0.5 + (Math.random() - 0.5) * 0.5, y: 0.34 + (Math.random() - 0.5) * 0.25, vx: (Math.random() - 0.5) * 60, vy: -20 - Math.random() * 50, t: 0.5, c: '#ffcf5c' });
        } else {
          st.misses++;
          st.log.push(0);
        }
        if (st.log.length > 80) st.log.shift();
      }
      env.onParam('attack', 'click', attack);
      env.onParam('reset', 'click', reset);
      env.onPointerDown(() => attack());

      return {
        state: st, reset, draw(env2) {
          const ctx = env2.ctx;
          const { p, pity } = params();
          const q = 1 - p;
          const eff = pity > 0 ? p / (1 - Math.pow(q, pity)) : p;
          const observed = st.attacks ? st.crits / st.attacks : 0;
          ctx.fillStyle = '#0e1322'; ctx.fillRect(0, 0, W, H2);
          if (st.flash > 0) { ctx.fillStyle = `rgba(255,207,92,${st.flash * 0.16})`; ctx.fillRect(0, 0, W, H2); }
          // enemigo / dado
          const ex = W / 2, ey = 72;
          ctx.fillStyle = '#1a2138'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(ex - 28, ey - 28, 56, 56, 12) : ctx.rect(ex - 28, ey - 28, 56, 56); ctx.fill();
          ctx.strokeStyle = st.flash > 0 ? '#ffcf5c' : '#3a466b'; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = st.flash > 0 ? '#ffcf5c' : '#9aa5c6'; ctx.font = '800 22px ui-monospace, monospace';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('D6', ex, ey + 1);
          for (const sp of st.sparks) {
            ctx.globalAlpha = clamp(sp.t / 0.5, 0, 1); ctx.fillStyle = sp.c;
            ctx.beginPath(); ctx.arc(ex + sp.x * 200 - 100, ey - 20 + sp.y * 80, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
          }
          // racha de fallos / pity
          ctx.fillStyle = '#9aa5c6'; ctx.font = MONO; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.fillText(pity > 0 ? `fallos seguidos: ${st.misses} / ${pity}` : 'pity desactivado', 16, 34);
          if (pity > 0) {
            const cellW = Math.min(16, 190 / pity), x0 = 16, y0 = 42;
            for (let i = 0; i < pity; i++) {
              ctx.fillStyle = i < st.misses ? '#ff7d7d' : 'rgba(255,125,125,0.16)';
              ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0 + i * cellW, y0, cellW - 2, 7, 2); else ctx.rect(x0 + i * cellW, y0, cellW - 2, 7); ctx.fill();
            }
            ctx.fillStyle = '#6c7699'; ctx.font = '600 8.5px ui-monospace, monospace';
            ctx.fillText('próximo ataque garantizado', x0, y0 + 20);
          }
          ctx.textAlign = 'right';
          ctx.fillStyle = '#9aa5c6'; ctx.font = MONO;
          ctx.fillText(`p base ${(p * 60).toFixed(1)}%`, W - 16, 34);
          ctx.fillStyle = eff > p + 0.0001 ? '#7ff0b3' : '#9aa5c6';
          ctx.fillText(`p efectiva ${(eff * 60).toFixed(1)}%`, W - 16, 50);
          ctx.fillStyle = '#6c7699';
          ctx.fillText(`observado ${(observed * 60).toFixed(1)}%`, W - 16, 66);

          // registro de ataques
          ctx.textAlign = 'left'; ctx.fillStyle = '#6c7699'; ctx.font = '600 9px ui-monospace, monospace';
          ctx.fillText('últimos 60 ataques (■ crítico · □ normal)', 16, 112);
          const cw = 5.2;
          for (let i = 0; i < 60; i++) {
            const v = st.log[st.log.length - 60 + i];
            const x = 16 + i * cw, y = 122;
            if (v === undefined) { ctx.fillStyle = 'rgba(110,130,180,0.14)'; ctx.fillRect(x, y, 4, 16); }
            else if (v === 1) { ctx.fillStyle = '#ffcf5c'; ctx.fillRect(x, y, 4, 16); }
            else { ctx.fillStyle = 'rgba(155,170,210,0.32)'; ctx.fillRect(x, y, 4, 16); }
          }
          // tarjetas de stats
          const cards = [
            ['ataques', st.attacks, '#e9effb'], ['críticos', st.crits, '#ffcf5c'],
            ['observado', (observed * 100).toFixed(1) + '%', '#7ff0b3'], ['base → efectiva', `${(p * 100).toFixed(0)}% → ${(eff * 100).toFixed(0)}%`, '#c39bff'],
          ];
          cards.forEach(([label, val, col], i) => {
            const x = 16 + i * 84, y = 158, w = 78, h = 46;
            ctx.fillStyle = 'rgba(18,24,42,0.95)'; ctx.strokeStyle = '#2b3658'; ctx.lineWidth = 1;
            ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 7); else ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#6c7699'; ctx.font = '600 7.5px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
            ctx.fillText(label.toUpperCase(), x + 8, y + 14);
            ctx.fillStyle = col; ctx.font = '800 15px ui-monospace, monospace';
            ctx.fillText(String(val), x + 8, y + 34);
          });
          pill(ctx, 'auto: cada 0.35 s · clic para atacar', 12, H2 - 10);
          pill(ctx, `pity ${pity} ⇒ esperado ${(1 / eff).toFixed(1)} ataques/crítico`, W - 12, H2 - 10, 'right');
        },
        update(env2, dt) {
          st.t += dt;
          st.flash = Math.max(0, st.flash - dt);
          for (const s of st.sparks) { s.t -= dt; s.x += s.vx * dt / 200; s.y += s.vy * dt / 100; }
          st.sparks = st.sparks.filter((s) => s.t > 0);
          if (env2.flag('auto', true)) {
            st.autoT -= dt;
            if (st.autoT <= 0) { st.autoT = 0.35; attack(); }
          }
          if (env2.just('Space')) attack();
        },
      };
    },
  });

  /* ============================================================
     3 · mec-combo: ventana de acierto y feedback
     ============================================================ */
  define('mec-combo', {
    fps: 60, size: [360, 240], pixel: false, keys: false, label: 'Demo de combos',
    create(env) {
      const W = 360, H2 = 240;
      const st = {
        target: null, combo: 0, best: 0, score: 0, hits: 0, misses: 0,
        popups: [], shake: 0, sinceHit: 0, t: 0, lastHit: false,
      };
      function spawn() {
        const win = env.val('window', 1.2);
        st.target = {
          x: 44 + Math.random() * (W - 88), y: 84 + Math.random() * (H2 - 140),
          r: 18, ttl: win, max: win, born: st.t,
        };
      }
      function reset() {
        Object.assign(st, { target: null, combo: 0, best: 0, score: 0, hits: 0, misses: 0, popups: [], shake: 0, sinceHit: 0, t: 0, lastHit: false });
        spawn();
      }
      reset();
      env.onParam('reset', 'click', reset);
      env.onPointerDown((x, y) => {
        const tg = st.target;
        if (tg && Math.hypot(x - tg.x, y - tg.y) <= tg.r + 8) {
          st.combo = Math.floor(st.combo) + 1;
          st.best = Math.max(st.best, st.combo);
          const pts = Math.round(10 * (1 + st.combo * 0.15));
          st.score += pts; st.hits++; st.sinceHit = 0; st.shake = 0.18; st.lastHit = true;
          st.popups.push({ text: `+${pts}  x${st.combo}`, x: tg.x, y: tg.y - 20, t: 0.7, col: '#ffcf5c' });
          spawn();
        } else {
          st.combo = 0; st.misses++; st.shake = 0.25; st.lastHit = false;
          st.popups.push({ text: 'FALLO', x: x, y: y - 10, t: 0.6, col: '#ff7d7d' });
        }
      });

      return {
        state: st, reset, draw(env2) {
          const ctx = env2.ctx;
          const decay = env2.val('decay', 0.6);
          ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, W, H2);
          // fondo radial según combo
          const heat = clamp(st.combo / 20, 0, 1);
          const bg = ctx.createRadialGradient(W / 2, H2 / 2, 20, W / 2, H2 / 2, 240);
          bg.addColorStop(0, `rgba(${Math.round(120 + heat * 135)},${Math.round(90 - heat * 30)},${Math.round(200 - heat * 150)},${0.08 + heat * 0.2})`);
          bg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H2);
          if (st.shake > 0) { ctx.save(); ctx.translate(Math.sin(st.shake * 80) * 2.5 * (st.lastHit ? 1 : 0.6), 0); }
          // objetivo
          const tg = st.target;
          if (tg) {
            const life = clamp(tg.ttl / tg.max, 0, 1);
            const pulse = 1 + Math.sin(st.t * 10) * 0.04;
            ctx.strokeStyle = '#ffcf5c'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(tg.x, tg.y, (tg.r + 8) * pulse, 0, Math.PI * 2); ctx.stroke();
            // anillo de tiempo restante
            ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.r + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * life); ctx.stroke();
            const g = ctx.createRadialGradient(tg.x - 5, tg.y - 5, 2, tg.x, tg.y, tg.r);
            g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#ffcf5c'); g.addColorStop(1, '#ff9a3c');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
          }
          // popups
          for (const p of st.popups) {
            ctx.globalAlpha = clamp(p.t / 0.4, 0, 1);
            ctx.fillStyle = p.col; ctx.font = '800 13px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
            ctx.fillText(p.text, p.x, p.y);
            ctx.globalAlpha = 1;
          }
          ctx.restore();
          // HUD combo
          const combo = Math.floor(st.combo);
          ctx.fillStyle = '#e9effb'; ctx.font = '800 36px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.fillText(`x${combo}`, 16, 48);
          ctx.fillStyle = '#9aa5c6'; ctx.font = MONO;
          ctx.fillText(`COMBO · mejor x${st.best}`, 16, 64);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#ffcf5c'; ctx.font = '800 20px ui-monospace, monospace';
          ctx.fillText(String(st.score), W - 16, 42);
          ctx.fillStyle = '#9aa5c6'; ctx.font = MONO;
          ctx.fillText(`aciertos ${st.hits} · fallos ${st.misses}`, W - 16, 58);
          // barra de decay: tiempo hasta que empieza a decaer
          const grace = 1.5;
          const frac = st.sinceHit <= grace ? 1 : clamp(1 - (st.sinceHit - grace) * Math.max(0.15, decay), 0, 1);
          ctx.fillStyle = 'rgba(20,26,46,0.9)'; ctx.fillRect(16, 72, 120, 6);
          ctx.fillStyle = frac > 0.4 ? '#38d980' : '#ff7d7d'; ctx.fillRect(16, 72, 120 * frac, 6);
          ctx.fillStyle = '#6c7699'; ctx.font = '600 8px ui-monospace, monospace';
          ctx.fillText(frac >= 1 ? 'combo estable' : `combo decayendo (${decay}/s)`, 16, 88);
          pill(ctx, 'clic en el objetivo dorado antes de que se agote el anillo', W - 12, H2 - 10, 'right');
        },
        update(env2, dt) {
          st.t += dt;
          st.shake = Math.max(0, st.shake - dt);
          st.sinceHit += dt;
          if (st.target) {
            st.target.ttl -= dt;
            if (st.target.ttl <= 0) {
              st.combo = 0; st.misses++;
              st.popups.push({ text: 'EXPIRÓ', x: st.target.x, y: st.target.y - 12, t: 0.6, col: '#ff7d7d' });
              spawn();
            }
          }
          const decay = env2.val('decay', 0.6);
          if (st.sinceHit > 1.5 && st.combo > 0) st.combo = Math.max(0, st.combo - decay * dt);
          for (const p of st.popups) p.t -= dt;
          st.popups = st.popups.filter((p) => p.t > 0);
        },
      };
    },
  });
})();
