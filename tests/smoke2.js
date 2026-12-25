(() => {
  const D = window.__gdmDemos || {};
  const out = {};
  const run = (name, fn) => { try { out[name] = fn(); } catch (e) { out[name] = 'ERROR: ' + (e && e.stack || e); } };
  const R = (id) => D[id];
  const root = (id) => R(id).root;
  const q = (id, name) => root(id).querySelector('[data-param="' + name + '"]');
  const steps = (id, n, dt) => { for (let i = 0; i < n; i++) R(id).step(dt); };
  const setVal = (id, name, v) => {
    const el = q(id, name);
    if (el.type === 'checkbox') el.checked = !!v; else el.value = String(v);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  };
  const clickParam = (id, name) => q(id, name).click();
  const key = (id, code, down) => {
    const c = R(id).canvas;
    c.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  };
  const ptr = (id, type, lx, ly) => {
    const c = R(id).canvas; const r = c.getBoundingClientRect();
    const x = r.left + (lx / R(id).env.W) * r.width;
    const y = r.top + (ly / R(id).env.H) * r.height;
    c.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, pointerId: 1, pointerType: 'mouse' }));
  };
  const clickCanvas = (id, lx, ly) => ptr(id, 'pointerdown', lx, ly);
  const moveCanvas = (id, lx, ly) => ptr(id, 'pointermove', lx, ly);
  const upWindow = () => window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
  const pixelSum = (id, x, y) => {
    const d = R(id).env.ctx.getImageData(x, y, 1, 1).data;
    return d[0] + d[1] + d[2];
  };
  const page = document.body.dataset.page;

  if (page === 'luz') {
    run('luz-lab moves + renders', () => {
      const r = R('luz-lab'); const x0 = r.api.state.lx;
      key('luz-lab', 'ArrowRight', true); steps('luz-lab', 10); key('luz-lab', 'ArrowRight', false);
      setVal('luz-lab', 'shadows', false); setVal('luz-lab', 'ambient', 0.8); setVal('luz-lab', 'energy', 2.2);
      const t0 = performance.now(); r.step(1 / 60); const ms = performance.now() - t0;
      const px = pixelSum('luz-lab', 180, 110);
      return { moved: +(r.api.state.lx - x0).toFixed(1), ms: +ms.toFixed(1), px, ok: r.api.state.lx > x0 && px > 0 && ms < 120 };
    });
    run('luz-normal pointer light', () => {
      const r = R('luz-normal'); moveCanvas('luz-normal', 300, 60); r.step(1 / 60);
      const t0 = performance.now(); r.step(1 / 60); const ms = performance.now() - t0;
      return { px: +r.api.state.px.toFixed(1), py: +r.api.state.py.toFixed(1), ms: +ms.toFixed(1), pixel: pixelSum('luz-normal', 150, 55), ok: Math.abs(r.api.state.px - 300) < 2 && Math.abs(r.api.state.py - 60) < 2 && ms < 120 };
    });
    run('luz-dither palettes', () => {
      const r = R('luz-dither'); moveCanvas('luz-dither', 40, 40); setVal('luz-dither', 'palette', 'pico'); setVal('luz-dither', 'dither', false); setVal('luz-dither', 'time', 0.9);
      r.step(1 / 30); const p1 = pixelSum('luz-dither', 90, 50);
      setVal('luz-dither', 'dither', true); setVal('luz-dither', 'palette', 'gameboy'); setVal('luz-dither', 'time', 0.1);
      r.step(1 / 30); const p2 = pixelSum('luz-dither', 90, 50);
      return { p1, p2, px: r.api.state.px, ok: p1 > 0 && p2 > 0 && Math.abs(r.api.state.px - 40) < 2 };
    });
  }

  if (page === 'fisica') {
    run('fis-rebote balls + controls', () => {
      const r = R('fis-rebote'); clickParam('fis-rebote', 'reset'); steps('fis-rebote', 15);
      const y0 = r.api.state.balls[0].y; const n0 = r.api.state.balls.length;
      clickParam('fis-rebote', 'add'); clickCanvas('fis-rebote', 100, 100); steps('fis-rebote', 3);
      setVal('fis-rebote', 'integrator', 'explicit'); steps('fis-rebote', 20);
      return { n0, n: r.api.state.balls.length, y0: +y0.toFixed(1), y1: +r.api.state.balls[0].y.toFixed(1), energy: Math.round(r.api.state.energy), ok: n0 === 4 && r.api.state.balls.length === 6 && r.api.state.energy > 0 };
    });
    run('fis-verlet rope + drag', () => {
      const r = R('fis-verlet'); clickParam('fis-verlet', 'reset'); steps('fis-verlet', 10);
      const y0 = r.api.state.pts[10].y; let yMax = y0;
      for (let i = 0; i < 40; i++) { r.step(1 / 60); yMax = Math.max(yMax, r.api.state.pts[10].y); }
      const p = r.api.state.pts[6];
      ptr('fis-verlet', 'pointerdown', p.x, p.y); moveCanvas('fis-verlet', 100, 60); steps('fis-verlet', 4);
      const dragged = { x: r.api.state.pts[6].x, y: r.api.state.pts[6].y };
      upWindow(); steps('fis-verlet', 2);
      return { count: r.api.state.pts.length, y0: +y0.toFixed(1), yMax: +yMax.toFixed(1), dragTo: [Math.round(dragged.x), Math.round(dragged.y)], drag: r.api.state.drag, ok: r.api.state.pts.length === 23 && yMax > y0 + 1 && Math.abs(dragged.x - 100) < 2 && Math.abs(dragged.y - 60) < 2 && r.api.state.drag === -1 };
    });
    run('fis-deslizar separated vs together', () => {
      const r = R('fis-deslizar');
      setVal('fis-deslizar', 'mode', 'separado'); clickParam('fis-deslizar', 'reset');
      key('fis-deslizar', 'ArrowRight', true); key('fis-deslizar', 'ArrowDown', true);
      steps('fis-deslizar', 420); key('fis-deslizar', 'ArrowRight', false); key('fis-deslizar', 'ArrowDown', false);
      const sep = { reached: r.api.state.reached, x: Math.round(r.api.state.x), y: Math.round(r.api.state.y) };
      setVal('fis-deslizar', 'mode', 'juntos'); clickParam('fis-deslizar', 'reset');
      key('fis-deslizar', 'ArrowRight', true); key('fis-deslizar', 'ArrowDown', true);
      steps('fis-deslizar', 180); key('fis-deslizar', 'ArrowRight', false); key('fis-deslizar', 'ArrowDown', false);
      const tog = { reached: r.api.state.reached, x: Math.round(r.api.state.x), y: Math.round(r.api.state.y), stuck: r.api.state.stuck > 0.2 };
      return { sep, tog, ok: sep.reached === true && tog.reached === false && tog.stuck === true };
    });
    run('fis-orbita orbits + slingshot', () => {
      const r = R('fis-orbita'); clickParam('fis-orbita', 'reset');
      const y0 = r.api.state.bodies[0].y; steps('fis-orbita', 10); const moved = Math.abs(r.api.state.bodies[0].y - y0) > 1;
      ptr('fis-orbita', 'pointerdown', 60, 60); moveCanvas('fis-orbita', 30, 40); upWindow(); steps('fis-orbita', 2);
      return { moved, n: r.api.state.bodies.length, ok: moved && r.api.state.bodies.length === 4 };
    });
  }

  if (page === 'movimiento') {
    run('mov-lab jump, double, dash', () => {
      const r = R('mov-lab'); setVal('mov-lab', 'double', false); clickParam('mov-lab', 'reset');
      key('mov-lab', 'ArrowRight', true); steps('mov-lab', 20); key('mov-lab', 'ArrowRight', false);
      const xMoved = r.api.state.x;
      key('mov-lab', 'Space', true); steps('mov-lab', 1); key('mov-lab', 'Space', false);
      const jump = { vy: +r.api.state.vy.toFixed(0), jumps: r.api.state.jumps, msg: r.api.state.msg, onGround: r.api.state.onGround };
      steps('mov-lab', 60);
      const landed = r.api.state.onGround;
      setVal('mov-lab', 'double', true); clickParam('mov-lab', 'reset');
      key('mov-lab', 'Space', true); steps('mov-lab', 1); key('mov-lab', 'Space', false); steps('mov-lab', 3);
      key('mov-lab', 'Space', true); steps('mov-lab', 1); key('mov-lab', 'Space', false);
      const dbl = { jumps: r.api.state.jumps, msg: r.api.state.msg };
      clickParam('mov-lab', 'reset'); key('mov-lab', 'ArrowRight', true); steps('mov-lab', 2);
      key('mov-lab', 'KeyX', true); steps('mov-lab', 1); key('mov-lab', 'KeyX', false); key('mov-lab', 'ArrowRight', false);
      const dash = { dashTime: r.api.state.dashTime, vx: r.api.state.vx, msg: r.api.state.msg };
      return { xMoved: +xMoved.toFixed(1), jump, landed, dbl, dash, ok: xMoved > 40 && jump.vy < -300 && jump.jumps === 1 && landed && dbl.jumps === 2 && dbl.msg === 'DOBLE' && dash.dashTime > 0 && dash.vx > 400 };
    });
    run('mov-grid modes', () => {
      const r = R('mov-grid'); clickParam('mov-grid', 'reset'); setVal('mov-grid', 'mode', 'grid');
      key('mov-grid', 'ArrowRight', true); steps('mov-grid', 30); key('mov-grid', 'ArrowRight', false); steps('mov-grid', 10);
      const grid = { x: Math.round(r.api.state.x), snap: r.api.state.x % 20 === 0 };
      setVal('mov-grid', 'mode', 'directo'); clickParam('mov-grid', 'reset'); key('mov-grid', 'ArrowDown', true); steps('mov-grid', 30); key('mov-grid', 'ArrowDown', false);
      const direct = { moved: r.api.state.y - 100 };
      setVal('mov-grid', 'mode', 'inercia'); setVal('mov-grid', 'inertia', 0.3); clickParam('mov-grid', 'reset'); key('mov-grid', 'ArrowLeft', true); steps('mov-grid', 10); key('mov-grid', 'ArrowLeft', false);
      const inert = { moved: 160 - r.api.state.x, vx: r.api.state.vx };
      return { grid, direct: +direct.moved.toFixed(1), inert: +inert.moved.toFixed(1), ok: grid.snap && grid.x > 160 && direct.moved > 50 && inert.moved < direct.moved && inert.moved > 0 && inert.vx < 0 };
    });
    run('mov-cam modes', () => {
      const r = R('mov-cam'); setVal('mov-cam', 'mode', 'centro'); clickParam('mov-cam', 'reset');
      key('mov-cam', 'ArrowRight', true); steps('mov-cam', 30); key('mov-cam', 'ArrowRight', false);
      const centro = { camX: +r.api.state.camX.toFixed(1) };
      setVal('mov-cam', 'mode', 'deadzone'); clickParam('mov-cam', 'reset'); key('mov-cam', 'ArrowRight', true); steps('mov-cam', 15);
      const dz = { camX: +r.api.state.camX.toFixed(1) };
      steps('mov-cam', 40); const dz2 = { camX: +r.api.state.camX.toFixed(1) }; key('mov-cam', 'ArrowRight', false);
      setVal('mov-cam', 'mode', 'lookahead'); clickParam('mov-cam', 'reset'); key('mov-cam', 'ArrowRight', true); steps('mov-cam', 20); key('mov-cam', 'ArrowRight', false);
      const look = { camX: +r.api.state.camX.toFixed(1) };
      return { centro, dz, dz2, look, ok: centro.camX > 240 && Math.abs(dz.camX - 210) < 0.5 && dz2.camX > 215 && look.camX > 220 };
    });
    run('mov-rutas pathfinding', () => {
      const r = R('mov-rutas'); const p0 = r.api.state.path.length, v0 = r.api.state.visited.length;
      clickCanvas('mov-rutas', 210, 90); steps('mov-rutas', 5);
      const goal = r.api.state.goal; const p1 = r.api.state.path.length;
      setVal('mov-rutas', 'editar', true); clickCanvas('mov-rutas', 230, 90); const wallAdded = r.api.state.walls.has('11,4');
      setVal('mov-rutas', 'editar', false); setVal('mov-rutas', 'heur', 'cero'); const vDijk = r.api.state.visited.length;
      clickParam('mov-rutas', 'limpiar'); const walls0 = r.api.state.walls.size, p2 = r.api.state.path.length;
      const startX = r.api.state.px, startY = r.api.state.py; steps('mov-rutas', 60);
      const walked = Math.hypot(r.api.state.px - startX, r.api.state.py - startY);
      return { p0, v0, goal, p1, wallAdded, vDijk, walls0, p2, walked: +walked.toFixed(1), ok: p0 > 3 && p1 > 0 && goal.x === 10 && goal.y === 4 && wallAdded && vDijk > 0 && walls0 === 0 && p2 > 10 && walked > 30 };
    });
  }

  if (page === 'loops') {
    run('loop-tuner core loop', () => {
      const r = R('loop-tuner'); clickParam('loop-tuner', 'reset');
      for (let i = 0; i < 6; i++) clickParam('loop-tuner', 'mine');
      const afterMine = { ore: r.api.state.ore, clicks: r.api.state.clicks, perClick: r.api.state.perClick };
      clickParam('loop-tuner', 'buy');
      const afterBuy = { ore: r.api.state.ore, level: r.api.state.level, cost: r.api.state.cost, perSec: r.api.state.perSec };
      steps('loop-tuner', 30);
      const afterTick = { ore: r.api.state.ore, hist: r.api.state.history.length };
      setVal('loop-tuner', 'growth', 1.5); steps('loop-tuner', 1); const costGrow = r.api.state.cost;
      return { afterMine, afterBuy: { ore: +afterBuy.ore.toFixed(1), level: afterBuy.level, cost: +afterBuy.cost.toFixed(1), perSec: +afterBuy.perSec.toFixed(2) }, afterTick: +afterTick.ore.toFixed(2), hist: afterTick.hist, costGrow: +costGrow.toFixed(1), ok: afterMine.ore === 12 && afterMine.clicks === 6 && afterBuy.level === 1 && afterTick.ore > 3.1 && afterTick.hist > 0 && Math.abs(costGrow - 15) < 0.1 };
    });
    run('loop-curve + tabs', () => {
      const r = R('loop-curve'); setVal('loop-curve', 'genre', 'roguelike'); setVal('loop-curve', 'hook', 0.8); R('loop-curve').step(1 / 30);
      const note = root('loop-curve').querySelector('[data-curve-note]').textContent.slice(0, 30);
      const btn = document.querySelector('.tab-btn[data-tab="roguelike"]'); btn.click();
      const panel = document.querySelector('.tab-panel[data-panel="roguelike"]');
      return { note, tabActive: panel.classList.contains('active'), tabHasRun: panel.textContent.includes('run'), ok: note.includes('Dientes') && panel.classList.contains('active') && panel.textContent.includes('run') };
    });
  }

  if (page === 'mecanicas') {
    run('MDA widget', () => {
      const w = document.querySelector('[data-mda]'); const risk = w.querySelector('[data-mda-mech="risk"]'); const eco = w.querySelector('[data-mda-mech="economy"]');
      risk.checked = true; risk.dispatchEvent(new Event('change', { bubbles: true }));
      eco.checked = true; eco.dispatchEvent(new Event('change', { bubbles: true }));
      const html = w.querySelector('[data-mda-out]').textContent;
      return { dyn: html.includes('Dinámicas'), tension: html.includes('Tensión'), strategy: html.includes('Estrategia'), ok: html.includes('Dinámicas') && html.includes('Tensión') && html.includes('Estrategia') };
    });
    run('filter catalog', () => {
      const btn = document.querySelector('.filter-btn[data-filter="azar"]'); btn.click();
      const items = [...document.querySelectorAll('[data-filter-item]')];
      const visible = items.filter((el) => !el.classList.contains('is-hidden'));
      return { total: items.length, visible: visible.length, allAzar: visible.every((el) => el.dataset.tags.split(' ').includes('azar')), ok: visible.length >= 3 && visible.length < items.length && visible.every((el) => el.dataset.tags.split(' ').includes('azar')) };
    });
    run('mec-push push + cash', () => {
      const r = R('mec-push'); const orig = Math.random; Math.random = () => 0.999;
      setVal('mec-push', 'base', 0.15); setVal('mec-push', 'grow', 0); setVal('mec-push', 'reward', 1); clickParam('mec-push', 'reset');
      clickParam('mec-push', 'push'); clickParam('mec-push', 'push'); clickParam('mec-push', 'push');
      const pot = r.api.state.pot, pushes = r.api.state.pushes;
      clickParam('mec-push', 'cash'); const bank = r.api.state.bank, potAfter = r.api.state.pot;
      Math.random = orig;
      return { pot, pushes, bank, potAfter, ok: pot === 3 && pushes === 3 && bank === 3 && potAfter === 0 };
    });
    run('mec-prob pity guarantee', () => {
      const r = R('mec-prob'); const orig = Math.random; Math.random = () => 0.999;
      setVal('mec-prob', 'auto', false); setVal('mec-prob', 'crit', 0.2); setVal('mec-prob', 'pity', 5);
      clickParam('mec-prob', 'reset');
      for (let i = 0; i < 6; i++) clickParam('mec-prob', 'attack');
      const s = { attacks: r.api.state.attacks, crits: r.api.state.crits, misses: r.api.state.misses, last: r.api.state.log.slice(-1)[0] };
      Math.random = orig;
      return { ...s, ok: s.attacks === 6 && s.crits === 1 && s.misses === 0 && s.last === 1 };
    });
    run('mec-combo hit + miss', () => {
      const r = R('mec-combo'); clickParam('mec-combo', 'reset');
      const tg = r.api.state.target; clickCanvas('mec-combo', tg.x, tg.y); steps('mec-combo', 1);
      const hit = { combo: r.api.state.combo, hits: r.api.state.hits, score: r.api.state.score };
      clickCanvas('mec-combo', 6, 6); steps('mec-combo', 1);
      return { hit, comboAfterMiss: r.api.state.combo, misses: r.api.state.misses, ok: hit.combo === 1 && hit.hits === 1 && hit.score > 0 && r.api.state.combo === 0 && r.api.state.misses >= 1 };
    });
  }

  if (page === 'incrementales') {
    run('inc-clicker loop + prestige', () => {
      const r = R('inc-clicker'); clickParam('inc-clicker', 'reset');
      for (let i = 0; i < 10; i++) clickParam('inc-clicker', 'click');
      const c10 = r.api.state.cookies;
      clickParam('inc-clicker', 'buy0'); const fail = { cookies: r.api.state.cookies, b: r.api.state.buildings[0] };
      for (let i = 0; i < 5; i++) clickParam('inc-clicker', 'click');
      clickParam('inc-clicker', 'buy0');
      const bought = { cookies: +r.api.state.cookies.toFixed(2), b: r.api.state.buildings[0], cps: r.api.state.cps };
      setVal('inc-clicker', 'growth', 1.3); const cost1 = r.api.costOf(0);
      setVal('inc-clicker', 'growth', 1.15);
      steps('inc-clicker', 60); const ticked = r.api.state.cookies;
      clickParam('inc-clicker', 'skip10'); const skipped = r.api.state.cookies;
      r.api.state.total = 1000; r.api.state.cookies = 1000; clickParam('inc-clicker', 'ascend');
      const asc = { chips: r.api.state.chips, mult: +r.api.state.mult.toFixed(2), cookies: r.api.state.cookies, b: r.api.state.buildings.join(',') };
      clickParam('inc-clicker', 'click'); const afterPrestigeClick = r.api.state.cookies;
      return { c10, fail, bought, cost1: +cost1.toFixed(2), ticked: +ticked.toFixed(2), skipped: +skipped.toFixed(1), asc, afterPrestigeClick: +afterPrestigeClick.toFixed(2), ok: c10 === 10 && fail.cookies === 10 && bought.b === 1 && Math.abs(bought.cps - 0.5) < 1e-9 && Math.abs(cost1 - 19.5) < 1e-9 && ticked > bought.cookies && skipped > ticked + 4 && asc.chips === 1 && asc.mult === 1.1 && asc.cookies === 0 && Math.abs(afterPrestigeClick - 1.1) < 1e-9 };
    });
  }

  if (page === 'inicio') {
    run('home UI + tokens', () => {
      const text = document.body.textContent;
      const noTokens = !/\{\{[A-Z_]+\}\}/.test(text);
      const skill = document.querySelector('.skill input[data-skill]');
      const before = skill.checked; skill.click(); const toggled = before !== skill.checked;
      const progress = document.getElementById('skillText').textContent; skill.click();
      const theme = document.getElementById('themeBtn'); theme.click(); const light = document.documentElement.getAttribute('data-theme'); theme.click();
      const cards = [...document.querySelectorAll('a.game-card')].map((a) => a.getAttribute('href'));
      return { noTokens, toggled, progress, light, cards: cards.length, ok: noTokens && toggled && progress.startsWith('1 /') && light === 'light' && cards.length >= 12 };
    });
  }

  return JSON.stringify(out);
})()
