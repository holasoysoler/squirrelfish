/* ============================================================
   Demos Godot 4: simulaciones JS de lo que hace el motor para
   ilustrar movimiento, luces 2D y shaders. El código real está
   en los paneles GDScript/Shader de cada receta.
   ============================================================ */
(() => {
  'use strict';
  const P8 = window.P8;
  const define = window.__gdmDefineDemo;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  const G = {
    bg: '#121722', bg2: '#182032', panel: '#1e2940', floor: '#2b3852', floor2: '#31405d',
    wall: '#3d4d70', wallTop: '#5b73a3', accent: '#4aa8e0', accent2: '#8fd6ff',
    fg: '#e9effb', muted: '#96a5c7', warm: '#ffd9a0', green: '#38d980', red: '#ff6b7a',
  };

  function gdText(ctx, s, x, y, color = G.muted, size = 10, align = 'left') {
    ctx.font = '600 ' + size + 'px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  }

  /* ============================================================
     G1 · CharacterBody2D top-down: get_vector + move_and_slide
     ============================================================ */
  define('gd-topdown', {
    fps: 60, size: [320, 180], pixel: false, keys: true,
    create(env) {
      const walls = [
        { x: 0, y: 0, w: 320, h: 10 }, { x: 0, y: 170, w: 320, h: 10 },
        { x: 0, y: 0, w: 10, h: 180 }, { x: 310, y: 0, w: 10, h: 180 },
        { x: 70, y: 42, w: 10, h: 62 }, { x: 70, y: 104, w: 62, h: 10 },
        { x: 172, y: 22, w: 10, h: 68 }, { x: 172, y: 90, w: 66, h: 10 },
        { x: 240, y: 100, w: 10, h: 56 }, { x: 112, y: 140, w: 52, h: 10 },
        { x: 212, y: 140, w: 40, h: 10 },
      ];
      const HALF = 7;
      const hits = (cx, cy) => walls.some((w) => cx + HALF > w.x && cx - HALF < w.x + w.w && cy + HALF > w.y && cy - HALF < w.y + w.h);
      const st = { x: 140, y: 70, vx: 0, vy: 0, trail: [], t: 0, dirx: 0, diry: 0 };
      const reset = () => { st.x = 140; st.y = 70; st.vx = 0; st.vy = 0; st.trail.length = 0; };
      env.onParam('reset', 'click', reset);
      const moveToward = (cur, target, maxDelta) => {
        if (Math.abs(target - cur) <= maxDelta) return target;
        return cur + Math.sign(target - cur) * maxDelta;
      };
      return {
        state: st,
        update(env, dt) {
          st.t++;
          // equivale a Input.get_vector("move_left","move_right","move_up","move_down")
          let ix = ((env.down('ArrowRight') || env.down('KeyD')) ? 1 : 0) - ((env.down('ArrowLeft') || env.down('KeyA')) ? 1 : 0);
          let iy = ((env.down('ArrowDown') || env.down('KeyS')) ? 1 : 0) - ((env.down('ArrowUp') || env.down('KeyW')) ? 1 : 0);
          const len = Math.hypot(ix, iy);
          if (len > 1) { ix /= len; iy /= len; } // normaliza la diagonal
          const accelMode = env.flag('accel', true);
          const SPEED = env.val('speed', 140);
          const ACCEL = 900, FRICTION = 1200;
          if (accelMode) {
            if (ix !== 0 || iy !== 0) {
              st.vx = moveToward(st.vx, ix * SPEED, ACCEL * dt);
              st.vy = moveToward(st.vy, iy * SPEED, ACCEL * dt);
            } else {
              st.vx = moveToward(st.vx, 0, FRICTION * dt);
              st.vy = moveToward(st.vy, 0, FRICTION * dt);
            }
          } else {
            st.vx = ix * SPEED; st.vy = iy * SPEED;
          }
          st.dirx = ix; st.diry = iy;
          // move_and_slide(): mueve y resuelve colisiones deslizando
          let nx = st.x + st.vx * dt;
          if (hits(nx, st.y)) {
            if (st.vx > 0) nx = Math.min(nx, ...walls.filter((w) => st.y + HALF > w.y && st.y - HALF < w.y + w.h && w.x >= st.x).map((w) => w.x - HALF));
            else nx = Math.max(nx, ...walls.filter((w) => st.y + HALF > w.y && st.y - HALF < w.y + w.h && w.x + w.w <= st.x).map((w) => w.x + w.w + HALF));
            if (!hits(nx, st.y)) st.x = nx;
            st.vx = 0;
          } else st.x = nx;
          let ny = st.y + st.vy * dt;
          if (hits(st.x, ny)) {
            if (st.vy > 0) ny = Math.min(ny, ...walls.filter((w) => st.x + HALF > w.x && st.x - HALF < w.x + w.w && w.y >= st.y).map((w) => w.y - HALF));
            else ny = Math.max(ny, ...walls.filter((w) => st.x + HALF > w.x && st.x - HALF < w.x + w.w && w.y + w.h <= st.y).map((w) => w.y + w.h + HALF));
            if (!hits(st.x, ny)) st.y = ny;
            st.vy = 0;
          } else st.y = ny;
          st.trail.unshift({ x: st.x, y: st.y });
          if (st.trail.length > 10) st.trail.pop();
        },
        draw() {
          const ctx = env.ctx, W = 320, H = 180;
          ctx.fillStyle = G.bg; ctx.fillRect(0, 0, W, H);
          // suelo
          ctx.fillStyle = G.floor;
          ctx.fillRect(10, 10, 300, 160);
          ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 1;
          ctx.beginPath();
          for (let x = 10; x <= 310; x += 20) { ctx.moveTo(x + 0.5, 10); ctx.lineTo(x + 0.5, 170); }
          for (let y = 10; y <= 170; y += 20) { ctx.moveTo(10, y + 0.5); ctx.lineTo(310, y + 0.5); }
          ctx.stroke();
          // paredes
          for (const w of walls) {
            ctx.fillStyle = G.wall; ctx.fillRect(w.x, w.y, w.w, w.h);
            ctx.fillStyle = G.wallTop; ctx.fillRect(w.x, w.y, w.w, 2);
            ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(w.x, w.y + w.h - 2, w.w, 2);
          }
          // estela
          for (let i = st.trail.length - 1; i >= 1; i--) {
            const t = st.trail[i];
            ctx.fillStyle = 'rgba(74,168,224,' + (0.14 * (1 - i / st.trail.length)).toFixed(2) + ')';
            ctx.beginPath(); ctx.arc(t.x, t.y, 7, 0, Math.PI * 2); ctx.fill();
          }
          // vector velocidad
          ctx.strokeStyle = G.accent; ctx.lineWidth = 2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(st.x, st.y); ctx.lineTo(st.x + st.vx * 0.12, st.y + st.vy * 0.12); ctx.stroke();
          // jugador
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.beginPath(); ctx.ellipse(st.x, st.y + 10, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = G.fg;
          ctx.beginPath(); ctx.arc(st.x, st.y, 8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = G.accent;
          ctx.beginPath(); ctx.arc(st.x, st.y, 8, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = G.accent; ctx.stroke();
          ctx.fillStyle = G.bg;
          ctx.beginPath(); ctx.arc(st.x + st.dirx * 2.6, st.y + st.diry * 2.6, 2.2, 0, Math.PI * 2); ctx.fill();
          // HUD
          gdText(ctx, 'CharacterBody2D · top-down', 16, 24, G.accent2, 10);
          const mode = env.flag('accel', true) ? 'velocity.move_toward(dir * speed, accel * delta)' : 'velocity = dir * speed';
          gdText(ctx, mode, 16, 166, G.muted, 9);
          gdText(ctx, 'speed ' + Math.hypot(st.vx, st.vy).toFixed(0) + ' px/s', 304, 24, G.warm, 10, 'right');
        },
      };
    },
  });

  /* ============================================================
     G2 · Plataformas: gravedad, salto, coyote y buffer
     ============================================================ */
  define('gd-platform', {
    fps: 60, size: [320, 180], pixel: false, keys: true,
    create(env) {
      const solids = [
        { x: 0, y: 158, w: 320, h: 22 },
        { x: 34, y: 126, w: 58, h: 8 },
        { x: 122, y: 102, w: 52, h: 8 },
        { x: 208, y: 78, w: 56, h: 8 },
        { x: 274, y: 116, w: 40, h: 8 },
      ];
      const PW = 14, PH = 14;
      const st = { x: 24, y: 144, vx: 0, vy: 0, onFloor: true, coyote: 0, buf: 0, jumpMsg: null, face: 1, prevJump: false };
      const reset = () => Object.assign(st, { x: 24, y: 144, vx: 0, vy: 0, onFloor: true, coyote: 0, buf: 0, jumpMsg: null, face: 1, prevJump: false });
      env.onParam('reset', 'click', reset);
      const moveToward = (cur, target, maxDelta) => (Math.abs(target - cur) <= maxDelta ? target : cur + Math.sign(target - cur) * maxDelta);
      return {
        state: st,
        update(env, dt) {
          const SPEED = 150, JUMP = -360, GRAV = 980;
          const assist = env.flag('assist', true);
          const COYOTE = assist ? 0.1 : 0;
          const BUFFER = assist ? 0.1 : 0;
          const jumpDown = env.down('Space') || env.down('KeyZ');
          const jumpPressed = (env.just('Space') || env.just('KeyZ'));
          const jumpReleased = !jumpDown && st.prevJump;
          st.prevJump = jumpDown;

          // gravedad (si no está en el suelo)
          if (!st.onFloor) {
            st.vy = Math.min(st.vy + GRAV * dt, 700);
            if (st.coyote > 0) st.coyote -= dt;
          } else {
            st.coyote = COYOTE;
          }
          // buffer de salto (0.1 s de margen si la asistencia está activa)
          if (jumpPressed) st.buf = assist ? BUFFER : 0;
          else if (st.buf > 0) st.buf -= dt;

          // saltar: con asistencia, suelo/coyote + buffer; sin ella, solo en suelo y pulsando
          let canJump = false;
          if (assist) canJump = st.buf > 0 && (st.onFloor || st.coyote > 0);
          else canJump = st.onFloor && jumpPressed;
          if (canJump) {
            let tipo = 'SALTO';
            if (assist) {
              if (!st.onFloor) tipo = jumpPressed ? 'COYOTE' : 'BUFFER';
              else if (!jumpPressed) tipo = 'BUFFER';
            }
            st.jumpMsg = { text: tipo, ttl: 20 };
            st.vy = JUMP; st.onFloor = false; st.coyote = 0; st.buf = 0;
          }
          // salto variable: soltar antes corta el impulso (× 0.5)
          if (jumpReleased && st.vy < 0) st.vy *= 0.5;

          // horizontal directa: velocity.x = direction * speed
          const dir = ((env.down('ArrowRight') || env.down('KeyD')) ? 1 : 0) - ((env.down('ArrowLeft') || env.down('KeyA')) ? 1 : 0);
          st.vx = dir * SPEED;
          if (dir !== 0) st.face = dir;
          st.x = clamp(st.x + st.vx * dt, 0, 320 - PW);

          // integrar Y y aterrizar sobre la cara superior
          const prevBottom = st.y + PH;
          st.y += st.vy * dt;
          let landed = false;
          if (st.vy >= 0) {
            for (const s of solids) {
              if (st.x + PW > s.x && st.x < s.x + s.w) {
                const bottom = st.y + PH;
                if (prevBottom <= s.y + 0.6 && bottom >= s.y) {
                  st.y = s.y - PH; st.vy = 0; landed = true; break;
                }
              }
            }
          }
          if (st.y < 0) { st.y = 0; st.vy = 0; }
          st.onFloor = landed;
          if (st.jumpMsg && --st.jumpMsg.ttl <= 0) st.jumpMsg = null;
        },
        draw() {
          const ctx = env.ctx, W = 320, H = 180;
          // cielo
          const sky = ctx.createLinearGradient(0, 0, 0, H);
          sky.addColorStop(0, '#141a2c'); sky.addColorStop(0.7, '#1e2a44'); sky.addColorStop(1, '#273656');
          ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = 'rgba(233,239,251,0.55)';
          [[22, 22], [64, 38], [110, 16], [160, 30], [214, 14], [270, 34], [300, 22], [88, 58], [246, 52]].forEach(([x, y]) => ctx.fillRect(x, y, 2, 2));
          // luna
          ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(276, 34, 11, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1e2a44'; ctx.beginPath(); ctx.arc(271, 31, 9, 0, Math.PI * 2); ctx.fill();
          // colinas de fondo
          ctx.fillStyle = '#1b2540';
          ctx.beginPath(); ctx.arc(60, 170, 70, Math.PI, 0); ctx.fill();
          ctx.beginPath(); ctx.arc(220, 175, 90, Math.PI, 0); ctx.fill();
          // sólidos
          for (const s of solids) {
            ctx.fillStyle = G.wall; rr(ctx, s.x, s.y, s.w, s.h, 2); ctx.fill();
            ctx.fillStyle = G.wallTop; ctx.fillRect(s.x + 2, s.y, s.w - 4, 2);
            ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(s.x, s.y + s.h - 2, s.w, 2);
            if (s.w < 320) { ctx.fillStyle = 'rgba(74,168,224,0.5)'; ctx.fillRect(s.x + 4, s.y + 4, 6, 1); }
          }
          // jugador
          const x = st.x, y = st.y;
          if (st.onFloor) {
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath(); ctx.ellipse(x + PW / 2, y + PH + 2, 7, 2.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          const squash = st.onFloor && Math.abs(st.vy) < 1 ? 1 : 0;
          ctx.fillStyle = G.fg; rr(ctx, x, y + squash, PW, PH - squash, 4); ctx.fill();
          ctx.fillStyle = G.accent; rr(ctx, x + 2, y + 3 + squash, PW - 4, 4, 1.5); ctx.fill();
          ctx.fillStyle = G.bg;
          ctx.fillRect(x + (st.face < 0 ? 3 : 8), y + 4 + squash, 2, 2);
          ctx.fillStyle = G.accent2;
          ctx.fillRect(x + 3, y + PH - 2, PW - 6, 2);
          // mensaje de tipo de salto
          if (st.jumpMsg) {
            gdText(ctx, st.jumpMsg.text, clamp(x + 7, 30, 290), Math.max(26, y - 8), st.jumpMsg.text === 'SALTO' ? G.fg : G.green, 10, 'center');
          }
          // HUD
          gdText(ctx, 'CharacterBody2D · plataformas', 12, 22, G.accent2, 10);
          gdText(ctx, 'is_on_floor() ' + (st.onFloor ? 'true' : 'false'), 12, H - 26, st.onFloor ? G.green : G.muted, 9);
          gdText(ctx, 'velocity.y ' + st.vy.toFixed(0), 12, H - 13, G.muted, 9);
          gdText(ctx, 'coyote ' + Math.max(0, st.coyote).toFixed(2) + '  buffer ' + Math.max(0, st.buf).toFixed(2), 308, H - 13, G.warm, 9, 'right');
        },
      };
    },
  });

  /* ============================================================
     G3 · Luces 2D: CanvasModulate + PointLight2D + occluders
     ============================================================ */
  define('gd-lights', {
    fps: 60, size: [320, 180], pixel: false, keys: true,
    create(env) {
      const W = 320, H = 180;
      const walls = [
        { x: 0, y: 0, w: W, h: 12 }, { x: 0, y: H - 12, w: W, h: 12 },
        { x: 0, y: 0, w: 12, h: H }, { x: W - 12, y: 0, w: 12, h: H },
        { x: 82, y: 44, w: 54, h: 14 }, { x: 82, y: 58, w: 14, h: 46 },
        { x: 190, y: 96, w: 72, h: 14 }, { x: 248, y: 34, w: 14, h: 62 },
        { x: 138, y: 20, w: 14, h: 46 },
      ];
      // geometría de segmentos para los rayos de sombra
      const segs = [];
      walls.forEach((w) => {
        segs.push([w.x, w.y, w.x + w.w, w.y], [w.x + w.w, w.y, w.x + w.w, w.y + w.h], [w.x + w.w, w.y + w.h, w.x, w.y + w.h], [w.x, w.y + w.h, w.x, w.y]);
      });
      const corners = [];
      walls.forEach((w) => corners.push([w.x, w.y], [w.x + w.w, w.y], [w.x, w.y + w.h], [w.x + w.w, w.y + w.h]));

      // escena base (albedo), se dibuja una vez
      const scene = document.createElement('canvas'); scene.width = W; scene.height = H;
      {
        const c = scene.getContext('2d');
        c.fillStyle = '#6b7da6'; c.fillRect(0, 0, W, H);
        // baldosas
        for (let y = 0; y < H; y += 20) for (let x = 0; x < W; x += 20) {
          c.fillStyle = ((x + y) / 20) & 1 ? '#7b8eb8' : '#7284ae';
          c.fillRect(x, y, 20, 20);
        }
        c.strokeStyle = 'rgba(40,52,84,0.35)'; c.lineWidth = 1;
        c.beginPath();
        for (let x = 0; x <= W; x += 20) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, H); }
        for (let y = 0; y <= H; y += 20) { c.moveTo(0, y + 0.5); c.lineTo(W, y + 0.5); }
        c.stroke();
        // alfombra
        c.fillStyle = '#a48bb8'; c.fillRect(122, 112, 72, 34);
        c.fillStyle = '#8d76a3'; c.fillRect(126, 116, 64, 26);
        // cajas decorativas
        [[40, 130, 18, 18], [44, 112, 12, 12], [288, 70, 16, 16], [30, 44, 14, 14]].forEach(([x, y, w, h]) => {
          c.fillStyle = '#b79a7a'; c.fillRect(x, y, w, h);
          c.fillStyle = '#d2b594'; c.fillRect(x, y, w, 3);
          c.fillStyle = 'rgba(60,40,20,0.35)'; c.fillRect(x, y + h - 3, w, 3);
          c.fillRect(x + w / 2 - 1, y, 2, h);
        });
        // paredes
        for (const w of walls) {
          c.fillStyle = '#c3cfe6'; c.fillRect(w.x, w.y, w.w, w.h);
          c.fillStyle = '#e3ebf8'; c.fillRect(w.x, w.y, w.w, 3);
          c.fillStyle = 'rgba(50,62,94,0.4)'; c.fillRect(w.x, w.y + w.h - 3, w.w, 3);
        }
      }

      const lightC = document.createElement('canvas'); lightC.width = W; lightC.height = H;
      const lctx = lightC.getContext('2d');

      const st = { x: 60, y: 112, t: 0, tx: 60, ty: 112 };
      const reset = () => { st.x = 60; st.y = 112; };
      env.onParam('reset', 'click', reset);

      function visibilityPolygon(lx, ly, R) {
        const angles = [];
        const N = 140;
        for (let i = 0; i < N; i++) angles.push((i / N) * Math.PI * 2);
        for (const [cx, cy] of corners) {
          const a = Math.atan2(cy - ly, cx - lx);
          angles.push(a - 0.0006, a, a + 0.0006);
        }
        angles.sort((a, b) => a - b);
        const pts = [];
        for (const a of angles) {
          const dx = Math.cos(a), dy = Math.sin(a);
          let t = R;
          for (const [x1, y1, x2, y2] of segs) {
            const ex = x2 - x1, ey = y2 - y1;
            const den = dx * ey - dy * ex;
            if (Math.abs(den) < 1e-9) continue;
            const tr = ((x1 - lx) * ey - (y1 - ly) * ex) / den;
            const u = ((x1 - lx) * dy - (y1 - ly) * dx) / den;
            if (tr > 0 && tr < t && u >= 0 && u <= 1) t = tr;
          }
          pts.push([lx + dx * t, ly + dy * t]);
        }
        return pts;
      }

      return {
        state: st,
        update(env, dt) {
          st.t += dt;
          let ix = ((env.down('ArrowRight') || env.down('KeyD')) ? 1 : 0) - ((env.down('ArrowLeft') || env.down('KeyA')) ? 1 : 0);
          let iy = ((env.down('ArrowDown') || env.down('KeyS')) ? 1 : 0) - ((env.down('ArrowUp') || env.down('KeyW')) ? 1 : 0);
          const len = Math.hypot(ix, iy);
          if (len > 1) { ix /= len; iy /= len; }
          st.x = clamp(st.x + ix * 95 * dt, 22, W - 22);
          st.y = clamp(st.y + iy * 95 * dt, 22, H - 22);
        },
        draw() {
          const ctx = env.ctx;
          ctx.drawImage(scene, 0, 0);
          const lightOn = env.flag('light', true);
          const ambientOn = env.flag('ambient', true);
          const shadowsOn = env.flag('shadows', true);
          const energy = env.val('energy', 1.1);
          const radius = env.val('radius', 105);
          const warm = env.val('tone', 'warm') === 'warm';

          // 1) CanvasModulate: multiplica toda la escena por su color
          if (ambientOn) {
            ctx.globalCompositeOperation = 'multiply';
            ctx.fillStyle = '#48547f'; // ambiente azulado (~0.28, 0.33, 0.50)
            ctx.fillRect(0, 0, W, H);
            ctx.globalCompositeOperation = 'source-over';
          }

          // 2) PointLight2D: textura radial aditiva
          if (lightOn) {
            const lx = st.x, ly = st.y;
            const [r, g, b] = warm ? [255, 216, 160] : [160, 214, 255];
            lctx.setTransform(1, 0, 0, 1, 0, 0);
            lctx.globalCompositeOperation = 'source-over';
            lctx.clearRect(0, 0, W, H);
            const grad = lctx.createRadialGradient(lx, ly, 0, lx, ly, radius);
            const a = (v) => Math.min(1, v * energy).toFixed(3);
            grad.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',' + a(0.95) + ')');
            grad.addColorStop(0.4, 'rgba(' + r + ',' + g + ',' + b + ',' + a(0.6) + ')');
            grad.addColorStop(0.75, 'rgba(' + r + ',' + g + ',' + b + ',' + a(0.22) + ')');
            grad.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
            lctx.fillStyle = grad;
            lctx.fillRect(0, 0, W, H);
            // LightOccluder2D: recorta la luz con el polígono de visibilidad
            if (shadowsOn) {
              const poly = visibilityPolygon(lx, ly, radius);
              lctx.globalCompositeOperation = 'destination-in';
              lctx.fillStyle = '#fff';
              lctx.beginPath();
              poly.forEach(([px, py], i) => (i ? lctx.lineTo(px, py) : lctx.moveTo(px, py)));
              lctx.closePath();
              lctx.fill();
            }
            ctx.globalCompositeOperation = 'lighter';
            ctx.drawImage(lightC, 0, 0);
            ctx.globalCompositeOperation = 'source-over';
          }

          // jugador / foco (por encima de la luz; oscurecido si no hay luz ni ambiente)
          const lit = lightOn || !ambientOn;
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath(); ctx.ellipse(st.x, st.y + 8, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = lit ? '#eef2fb' : '#5a668f';
          ctx.beginPath(); ctx.arc(st.x, st.y, 6, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = G.accent; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(st.x, st.y, 6, 0, Math.PI * 2); ctx.stroke();

          // HUD (con fondo para que se lea tanto con ambiente como sin él)
          ctx.fillStyle = 'rgba(8,12,22,0.55)';
          ctx.fillRect(10, 12, 292, 16);
          gdText(ctx, 'Light2D · ' + (ambientOn ? 'ambient ON' : 'ambient OFF') + ' · light ' + (lightOn ? 'ON' : 'OFF') + ' · shadows ' + (shadowsOn ? 'ON' : 'OFF'), 14, 24, 'rgba(236,242,255,0.92)', 9);
          ctx.fillStyle = 'rgba(8,12,22,0.55)';
          ctx.fillRect(112, 156, 200, 16);
          gdText(ctx, 'PointLight2D  energy ' + energy.toFixed(2) + '  radius ' + radius, 308, 168, 'rgba(236,242,255,0.9)', 9, 'right');
        },
      };
    },
  });

  /* ============================================================
     G4 · Shader canvas_item: flash de daño + contorno
     ============================================================ */
  const ART16 = [
    '................',
    '.....eeeeee.....',
    '....e777777e....',
    '...e77777777e...',
    '...e77777777e...',
    '...e70077007e...',
    '...e70077007e...',
    '...e77777777e...',
    '....e777777e....',
    '.....eeeeee.....',
    '....e888888e....',
    '....e7e..e7e....',
    '....e7e..e7e....',
    '...e88e..e88e...',
    '................',
    '................',
  ];
  function artColorAt(ax, ay) {
    if (ay < 0 || ay >= 16 || ax < 0 || ax >= 16) return null;
    const ch = ART16[ay][ax];
    if (ch === '.' || ch === ' ') return null;
    return P8[parseInt(ch, 16)];
  }
  define('gd-shader', {
    fps: 60, size: [320, 180], pixel: false,
    create(env) {
      const small = document.createElement('canvas');
      small.width = 18; small.height = 18;
      const sctx = small.getContext('2d');
      const img = sctx.createImageData(18, 18);
      const data = img.data;
      const st = { anim: 0, t: 0 };
      const flashEl = env.q('flash');
      const flashOut = env.root.querySelector('[data-flashval]');
      const setFlash = (v) => {
        if (flashEl) flashEl.value = Math.round(clamp(v, 0, 1) * 100);
        if (flashOut) flashOut.textContent = clamp(v, 0, 1).toFixed(2);
      };
      env.onParam('flash', 'input', () => {
        st.anim = 0;
        if (flashOut) flashOut.textContent = (env.val('flash', 0) / 100).toFixed(2);
      });
      env.onParam('hit', 'click', () => { st.anim = 1; });
      return {
        state: st,
        update(env, dt) {
          st.t += dt;
          if (st.anim > 0) {
            st.anim = Math.max(0, st.anim - dt / 0.15);
            setFlash(st.anim);
          }
        },
        draw() {
          const ctx = env.ctx, W = 320, H = 180;
          // fondo
          const bg = ctx.createRadialGradient(160, 90, 10, 160, 90, 190);
          bg.addColorStop(0, '#1c2740'); bg.addColorStop(1, '#0c101c');
          ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1;
          ctx.beginPath();
          for (let x = 0; x <= W; x += 20) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
          for (let y = 0; y <= H; y += 20) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
          ctx.stroke();

          const flash = clamp(env.val('flash', 0) / 100, 0, 1);
          const outline = env.flag('outline', true);
          const fR = 255, fG = 255, fB = 255; // flash_color blanco
          const oR = 255, oG = 255, oB = 255;

          // "fragment shader": recorre los 18x18 píxeles (16x16 + 1px de margen)
          // El margen transparente es lo que permite dibujar el contorno.
          for (let sy = 0; sy < 18; sy++) {
            for (let sx = 0; sx < 18; sx++) {
              const ax = sx - 1, ay = sy - 1;
              const col = artColorAt(ax, ay);
              const o = (sy * 18 + sx) * 4;
              if (col) {
                const cr = parseInt(col.slice(1, 3), 16), cg = parseInt(col.slice(3, 5), 16), cb = parseInt(col.slice(5, 7), 16);
                data[o] = cr + (fR - cr) * flash;
                data[o + 1] = cg + (fG - cg) * flash;
                data[o + 2] = cb + (fB - cb) * flash;
                data[o + 3] = 255;
              } else if (outline && (artColorAt(ax - 1, ay) || artColorAt(ax + 1, ay) || artColorAt(ax, ay - 1) || artColorAt(ax, ay + 1))) {
                data[o] = oR; data[o + 1] = oG; data[o + 2] = oB; data[o + 3] = 255;
              } else {
                data[o + 3] = 0;
              }
            }
          }
          sctx.putImageData(img, 0, 0);
          ctx.imageSmoothingEnabled = false;
          // sombra en el suelo
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath(); ctx.ellipse(160, 148, 46, 9, 0, 0, Math.PI * 2); ctx.fill();
          const bob = Math.round(Math.sin(st.t * 2.2) * 2);
          ctx.drawImage(small, 0, 0, 18, 18, 160 - 54, 90 - 54 + bob, 108, 108);

          // anotaciones
          gdText(ctx, 'shader_type canvas_item;', 16, 24, G.accent2, 11);
          gdText(ctx, 'uniform float flash = ' + flash.toFixed(2), 16, 42, flash > 0.05 ? '#ffffff' : G.muted, 10);
          gdText(ctx, 'uniform bool outline_enabled = ' + (outline ? 'true' : 'false'), 16, 57, G.muted, 10);
          gdText(ctx, 'TEXTURE + UV → COLOR', 304, 24, G.muted, 10, 'right');
          gdText(ctx, 'simulación JS del fragment()', 304, 168, G.muted, 9, 'right');
        },
      };
    },
  });

  /* ============================================================
     G5 · Tween / easing: curvas de animación
     ============================================================ */
  const EASES = {
    linear: (t) => t,
    quad_out: (t) => 1 - (1 - t) * (1 - t),
    quad_in_out: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    back_out: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    bounce_out: (t) => {
      const n1 = 7.5625, d1 = 2.75;
      if (t < 1 / d1) return n1 * t * t;
      if (t < 2 / d1) { t -= 1.5 / d1; return n1 * t * t + 0.75; }
      if (t < 2.5 / d1) { t -= 2.25 / d1; return n1 * t * t + 0.9375; }
      t -= 2.625 / d1; return n1 * t * t + 0.984375;
    },
    elastic_out: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  };
  define('gd-tween', {
    fps: 60, size: [320, 180], pixel: false,
    create(env) {
      const st = { t: 0, dir: 1, hold: 0 };
      return {
        state: st,
        update(env, dt) {
          const speed = 1 / 0.9; // 0.9 s por tramo
          if (st.hold > 0) { st.hold -= dt; return; }
          st.t += dt * speed * st.dir;
          if (st.t >= 1) { st.t = 1; st.dir = -1; st.hold = 0.35; }
          if (st.t <= 0) { st.t = 0; st.dir = 1; st.hold = 0.35; }
        },
        draw() {
          const ctx = env.ctx, W = 320, H = 180;
          ctx.fillStyle = G.bg; ctx.fillRect(0, 0, W, H);
          const kind = env.val('ease', 'back_out');
          const ease = EASES[kind] || EASES.linear;
          const p = ease(clamp(st.t, 0, 1));
          const x0 = 44, x1 = 276, y = 104;
          // pista
          ctx.strokeStyle = 'rgba(147,161,196,0.25)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
          for (let i = 0; i <= 10; i++) {
            ctx.fillStyle = 'rgba(147,161,196,0.3)';
            ctx.fillRect(x0 + (x1 - x0) * i / 10 - 1, y + 14, 2, 5);
          }
          // curva de easing (gráfica)
          const gx = 30, gy = 34, gw = 90, gh = 46;
          ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect(gx, gy, gw, gh);
          ctx.strokeStyle = 'rgba(147,161,196,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(gx + 0.5, gy + 0.5, gw, gh);
          ctx.strokeStyle = G.accent; ctx.lineWidth = 2; ctx.beginPath();
          for (let i = 0; i <= 60; i++) {
            const tt = i / 60;
            const v = ease(tt);
            const px = gx + tt * gw, py = gy + gh - v * gh;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.fillStyle = G.warm;
          ctx.beginPath(); ctx.arc(gx + st.t * gw, gy + gh - p * gh, 3, 0, Math.PI * 2); ctx.fill();
          // bola
          const bx = x0 + (x1 - x0) * p;
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath(); ctx.ellipse(bx, y - 12, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = G.accent2;
          ctx.beginPath(); ctx.arc(bx, y - 14, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath(); ctx.arc(bx - 4, y - 18, 3.5, 0, Math.PI * 2); ctx.fill();
          // HUD
          const meta = {
            linear: ['LINEAR', 'IN_OUT'], quad_out: ['QUAD', 'OUT'], quad_in_out: ['QUAD', 'IN_OUT'],
            back_out: ['BACK', 'OUT'], bounce_out: ['BOUNCE', 'OUT'], elastic_out: ['ELASTIC', 'OUT'],
          }[kind] || ['LINEAR', 'IN_OUT'];
          gdText(ctx, 'Tween · ' + kind.replace(/_/g, ' '), 16, 24, G.accent2, 11);
          gdText(ctx, 'tween.tween_property(node, "position", target, 0.9)', 16, 150, G.muted, 10);
          gdText(ctx, '.set_trans(Tween.TRANS_' + meta[0] + ').set_ease(Tween.EASE_' + meta[1] + ')', 16, 165, G.warm, 10);
        },
      };
    },
  });
})();
