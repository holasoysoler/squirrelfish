(() => {
  const D = window.__gdmDemos || {};
  const out = {};
  const q = (id, name) => D[id].root.querySelector('[data-param="' + name + '"]');
  const has = (id) => !!D[id];
  function key(id, code, down) {
    const c = D[id].root.querySelector('canvas');
    c.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  }
  function steps(id, n, dt) { for (let i = 0; i < n; i++) D[id].step(dt); }
  function run(name, fn) { try { out[name] = fn(); } catch (e) { out[name] = 'ERROR: ' + (e && e.message || e); } }
  const skip = () => ({ ok: true, skipped: true });

  run('every demo boots', () => {
    const bad = [];
    for (const [id, r] of Object.entries(D)) {
      try { r.step(1 / 60); } catch (e) { bad.push(id + ': ' + e.message); }
    }
    return { demos: Object.keys(D).length, bad, ok: bad.length === 0 };
  });

  run('p8-move', () => {
    if (!has('p8-move')) return skip();
    const r = D['p8-move'];
    Object.assign(r.api.state, { x: 64, y: 64, vx: 0, vy: 0 }); r.api.state.trail.length = 0;
    key('p8-move', 'ArrowRight', true); steps('p8-move', 15); key('p8-move', 'ArrowRight', false);
    const x1 = r.api.state.x;
    Object.assign(r.api.state, { x: 64, y: 64, vx: 0, vy: 0 });
    key('p8-move', 'ArrowRight', true); key('p8-move', 'ArrowUp', true); steps('p8-move', 15);
    const speed = Math.hypot(r.api.state.vx, r.api.state.vy);
    key('p8-move', 'ArrowRight', false); key('p8-move', 'ArrowUp', false); steps('p8-move', 1);
    return { xAfterRight: +x1.toFixed(2), diagonalSpeed: +speed.toFixed(3), ok: x1 > 80 && Math.abs(speed - 2) < 0.15 };
  });

  run('p8-input', () => {
    if (!has('p8-input')) return skip();
    const r = D['p8-input']; r.api.state.pulses = 0;
    key('p8-input', 'KeyZ', true); steps('p8-input', 1); const p1 = r.api.state.pulses;
    steps('p8-input', 30); const p2 = r.api.state.pulses;
    key('p8-input', 'KeyZ', false); steps('p8-input', 2);
    return { pulsesAfterTap: p1, pulsesAfterHold1s: p2, heldAfterRelease: r.api.state.held[4], ok: p1 === 1 && p2 >= 4 && !r.api.state.held[4] };
  });

  run('p8-jump', () => {
    if (!has('p8-jump')) return skip();
    const r = D['p8-jump'];
    q('p8-jump', 'reset').click(); steps('p8-jump', 1);
    const y0 = r.api.state.y, onGround = r.api.state.ground;
    key('p8-jump', 'KeyZ', true); steps('p8-jump', 1);
    const j1 = r.api.state.jumps, vy = r.api.state.vy, msg = r.api.state.jumpMsg && r.api.state.jumpMsg.text;
    steps('p8-jump', 4); key('p8-jump', 'KeyZ', false);
    const yUp = r.api.state.y; steps('p8-jump', 50); const landed = r.api.state.ground;
    Object.assign(r.api.state, { x: 96, y: 64, vx: 0, vy: 0, ground: true, coyote: 6, buf: 0, cut: false, jumpMsg: null });
    const jumps0 = r.api.state.jumps;
    key('p8-jump', 'ArrowRight', true); steps('p8-jump', 6); key('p8-jump', 'ArrowRight', false);
    key('p8-jump', 'KeyZ', true); steps('p8-jump', 1); key('p8-jump', 'KeyZ', false);
    const coyote = { jumps: r.api.state.jumps - jumps0, msg: r.api.state.jumpMsg && r.api.state.jumpMsg.text, ground: r.api.state.ground };
    steps('p8-jump', 40);
    return { onGroundStart: onGround, jumped: j1, vyAfterJump: +vy.toFixed(2), msg, yRose: yUp < y0, landedAgain: landed, coyote, ok: j1 === 1 && vy < -3 && yUp < y0 && landed && coyote.jumps === 1 };
  });

  run('p8-tiles', () => {
    if (!has('p8-tiles')) return skip();
    const r = D['p8-tiles']; q('p8-tiles', 'reset').click();
    key('p8-tiles', 'ArrowRight', true); key('p8-tiles', 'ArrowDown', true); steps('p8-tiles', 40);
    key('p8-tiles', 'ArrowRight', false); key('p8-tiles', 'ArrowDown', false); steps('p8-tiles', 2);
    const movedX = r.api.state.x, movedY = r.api.state.y;
    q('p8-tiles', 'reset').click();
    key('p8-tiles', 'ArrowLeft', true); steps('p8-tiles', 30); key('p8-tiles', 'ArrowLeft', false);
    const blockedX = r.api.state.x;
    return { movedX: +movedX.toFixed(2), movedY: +movedY.toFixed(2), leftWallX: +blockedX.toFixed(2), ok: movedX > 16 && movedY > 16 && blockedX >= 8 && blockedX < 12 && Number.isFinite(movedX + movedY) };
  });

  run('p8-camera', () => {
    if (!has('p8-camera')) return skip();
    const r = D['p8-camera']; q('p8-camera', 'reset').click();
    key('p8-camera', 'ArrowRight', true); key('p8-camera', 'ArrowDown', true); steps('p8-camera', 60);
    key('p8-camera', 'ArrowRight', false); key('p8-camera', 'ArrowDown', false);
    const s = r.api.state;
    return { x: +s.x.toFixed(1), y: +s.y.toFixed(1), camX: +s.camX.toFixed(1), camY: +s.camY.toFixed(1), ok: s.x > 200 && s.camX > 150 && s.camX <= 192 && s.camY <= 64 };
  });

  run('p8-anim', () => {
    if (!has('p8-anim')) return skip();
    const r = D['p8-anim']; const x0 = r.api.state.x;
    key('p8-anim', 'ArrowRight', true); steps('p8-anim', 5); const frameMid = r.api.state.frame;
    steps('p8-anim', 25); key('p8-anim', 'ArrowRight', false);
    const right = { frame: frameMid, faceLeft: r.api.state.faceLeft, x: +r.api.state.x.toFixed(1) };
    key('p8-anim', 'ArrowLeft', true); steps('p8-anim', 30); key('p8-anim', 'ArrowLeft', false);
    const left = { faceLeft: r.api.state.faceLeft, x: +r.api.state.x.toFixed(1) };
    steps('p8-anim', 2); const idle = { frame: r.api.state.frame, moving: r.api.state.moving };
    return { right, left, idle, ok: right.frame !== 0 && right.faceLeft === false && right.x > x0 && left.faceLeft === true && left.x < right.x && idle.frame === 0 && idle.moving === false };
  });

  run('p8-shoot', () => {
    if (!has('p8-shoot')) return skip();
    const r = D['p8-shoot']; q('p8-shoot', 'reset').click(); steps('p8-shoot', 1);
    key('p8-shoot', 'KeyZ', true); steps('p8-shoot', 1); key('p8-shoot', 'KeyZ', false);
    const fired = r.api.state.bullets.length; steps('p8-shoot', 2);
    if (r.api.state.bullets[0] && r.api.state.targets[0]) {
      r.api.state.targets[0].x = r.api.state.bullets[0].x; r.api.state.targets[0].y = r.api.state.bullets[0].y;
      const score0 = r.api.state.score; steps('p8-shoot', 1);
      return { fired, scoreAfterHit: r.api.state.score - score0, targets: r.api.state.targets.length, ok: fired === 1 && r.api.state.score > score0 && r.api.state.targets.length === 3 };
    }
    return { fired, ok: false };
  });

  run('p8-pal', () => {
    if (!has('p8-pal')) return skip();
    const r = D['p8-pal']; const range = q('p8-pal', 'time');
    range.value = 100; range.dispatchEvent(new Event('input', { bubbles: true })); steps('p8-pal', 1);
    const t = r.api.state.time; q('p8-pal', 'flash').click(); steps('p8-pal', 1);
    const flash = r.api.state.flash; steps('p8-pal', 8);
    return { time: t, flash, flashAfter: r.api.state.flash, ok: t === 1 && flash > 0 && r.api.state.flash === 0 };
  });

  run('p8-fillp', () => {
    if (!has('p8-fillp')) return skip();
    const r = D['p8-fillp']; const c = r.root.querySelector('canvas'); const rect = c.getBoundingClientRect();
    const before = r.api.state.bits[0];
    const lx = 4 + 7, ly = 16 + 7;
    const cx = rect.left + (lx / 128) * rect.width, cy = rect.top + (ly / 128) * rect.height;
    c.dispatchEvent(new PointerEvent('pointerdown', { clientX: cx, clientY: cy, bubbles: true }));
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    steps('p8-fillp', 1); const after = r.api.state.bits[0];
    q('p8-fillp', 'p50').click(); steps('p8-fillp', 1);
    let n = 0; for (const b of r.api.state.bits) if (b) n++;
    return { before, after, presetBitsOn: n, ok: before !== after && n === 8 };
  });

  run('p8-lander', () => {
    if (!has('p8-lander')) return skip();
    const r = D['p8-lander']; q('p8-lander', 'reset').click(); const y0 = r.api.state.p.y;
    steps('p8-lander', 15); const s = r.api.state;
    const yFalling = s.p.y, dyFalling = s.p.dy, falling = yFalling > y0 && dyFalling > 0;
    key('p8-lander', 'ArrowUp', true); steps('p8-lander', 10); key('p8-lander', 'ArrowUp', false);
    const thrust = s.p.dy < dyFalling;
    q('p8-lander', 'reset').click();
    Object.assign(s.p, { x: s.pad.x, y: s.pad.y - 8, dx: 0, dy: 0.5 }); steps('p8-lander', 1);
    const winTest = { over: s.over, win: s.win };
    return { y0: +y0.toFixed(1), yFalling: +yFalling.toFixed(2), dyFalling: +dyFalling.toFixed(3), falling, thrustWorked: thrust, winTest, ok: falling && thrust && winTest.over && winTest.win };
  });

  run('gd-topdown', () => {
    if (!has('gd-topdown')) return skip();
    const r = D['gd-topdown']; q('gd-topdown', 'reset').click(); const dt = 1 / 60;
    Object.assign(r.api.state, { x: 100, y: 160, vx: 0, vy: 0 });
    key('gd-topdown', 'KeyD', true); steps('gd-topdown', 30, dt);
    const x1 = r.api.state.x, v1 = r.api.state.vx;
    key('gd-topdown', 'KeyD', false); steps('gd-topdown', 45, dt); const v2 = r.api.state.vx;
    Object.assign(r.api.state, { x: 160, y: 50, vx: 0, vy: 0 });
    key('gd-topdown', 'KeyD', true); key('gd-topdown', 'KeyS', true); steps('gd-topdown', 20, dt);
    const wall = { x: +r.api.state.x.toFixed(2), y: +r.api.state.y.toFixed(2) };
    key('gd-topdown', 'KeyD', false); key('gd-topdown', 'KeyS', false);
    return { x1: +x1.toFixed(1), v1: +v1.toFixed(1), vAfterRelease: +v2.toFixed(1), wall, ok: x1 > 150 && v1 > 100 && Math.abs(v2) < 10 && wall.x <= 165.6 && wall.x >= 164.2 && wall.y > 58 };
  });

  run('gd-platform', () => {
    if (!has('gd-platform')) return skip();
    const r = D['gd-platform']; q('gd-platform', 'reset').click(); const dt = 1 / 60; const y0 = r.api.state.y;
    key('gd-platform', 'Space', true); steps('gd-platform', 1, dt);
    const afterJump = { vy: +r.api.state.vy.toFixed(1), msg: r.api.state.jumpMsg && r.api.state.jumpMsg.text, onFloor: r.api.state.onFloor };
    steps('gd-platform', 10, dt); const yUp = r.api.state.y; key('gd-platform', 'Space', false);
    steps('gd-platform', 60, dt); const landed = r.api.state.onFloor;
    key('gd-platform', 'ArrowRight', true); steps('gd-platform', 20, dt); key('gd-platform', 'ArrowRight', false);
    const xMoved = r.api.state.x;
    return { y0, afterJump, yUp: +yUp.toFixed(1), jumped: yUp < y0 - 10, landed, xMoved: +xMoved.toFixed(1), ok: afterJump.vy < -300 && yUp < y0 && landed && xMoved > 30 };
  });

  run('gd-lights', () => {
    if (!has('gd-lights')) return skip();
    const r = D['gd-lights']; const dt = 1 / 60, x0 = r.api.state.x;
    key('gd-lights', 'KeyD', true); steps('gd-lights', 30, dt); key('gd-lights', 'KeyD', false);
    const moved = r.api.state.x - x0;
    q('gd-lights', 'shadows').click(); steps('gd-lights', 2, dt);
    q('gd-lights', 'light').click(); steps('gd-lights', 2, dt);
    q('gd-lights', 'light').click(); q('gd-lights', 'shadows').click(); steps('gd-lights', 2, dt);
    return { moved: +moved.toFixed(1), ok: moved > 30, shadowsChecked: q('gd-lights', 'shadows').checked };
  });

  run('gd-shader', () => {
    if (!has('gd-shader')) return skip();
    const r = D['gd-shader']; const outEl = r.root.querySelector('[data-flashval]');
    q('gd-shader', 'hit').click(); steps('gd-shader', 1, 1 / 60); const a1 = r.api.state.anim;
    steps('gd-shader', 6, 1 / 60); const a2 = r.api.state.anim; const outMid = outEl.textContent;
    steps('gd-shader', 40, 1 / 60); const a3 = r.api.state.anim; const flashVal = q('gd-shader', 'flash').value;
    return { a1: +a1.toFixed(2), a2: +a2.toFixed(2), a3, outMid, flashValAfter: flashVal, ok: a1 > 0.8 && a2 < a1 && a3 === 0 && flashVal === '0' };
  });

  run('gd-tween', () => {
    if (!has('gd-tween')) return skip();
    const r = D['gd-tween']; const sel = q('gd-tween', 'ease');
    sel.value = 'bounce_out'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    steps('gd-tween', 20, 1 / 60); const t1 = r.api.state.t;
    sel.value = 'elastic_out'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    steps('gd-tween', 20, 1 / 60);
    return { t: +t1.toFixed(3), ease: sel.value, ok: t1 > 0.2 };
  });

  run('code panels + theme', () => {
    const themeBtn = document.getElementById('themeBtn');
    themeBtn.click(); const light = document.documentElement.getAttribute('data-theme'); themeBtn.click();
    const panels = document.querySelectorAll('.code-panel').length;
    const heads = document.querySelectorAll('.code-panel .code-head').length;
    const dl = [...document.querySelectorAll('.code-head button')].filter((b) => b.textContent.includes('Descargar')).length;
    const hl = document.querySelectorAll('.code-panel .tok-k, .code-panel .tok-c, .code-panel .tok-s').length;
    let bad = [];
    document.querySelectorAll('.code-panel pre code').forEach((el, i) => {
      const t = el.textContent;
      if (!t.trim()) bad.push('vacío ' + i);
      if (/&(lt|gt|amp);/.test(t)) bad.push('entidad ' + i);
    });
    return { light, panels, heads, dl, hl, bad, ok: light === 'light' && panels === heads && panels > 0 && hl > 0 && bad.length === 0 };
  });

  return JSON.stringify(out);
})()
