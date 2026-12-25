/* ============================================================
   Demos de iluminación:
   - luz-lab      luz 2D aditiva con ambiente, radio y sombras
   - luz-normal   normal map procedural iluminado por un punto
   - luz-dither   cuantización a paleta + dithering ordenado (estilo retro)
   ============================================================ */
(() => {
  'use strict';
  const define = window.__gdmDefineDemo;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

  const SANS = '600 11px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
  const MONO = '600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  function pill(ctx, text, x, y, align = 'left', font = MONO, fg = '#e9effb', bg = 'rgba(8,12,22,0.72)') {
    ctx.font = font; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const w = ctx.measureText(text).width;
    let bx = x;
    if (align === 'center') bx = x - w / 2;
    else if (align === 'right') bx = x - w;
    ctx.fillStyle = bg;
    const r = 5, h = 17;
    ctx.beginPath();
    ctx.moveTo(bx - 6 + r, y - h / 2); ctx.lineTo(bx + w + 6 - r, y - h / 2);
    ctx.quadraticCurveTo(bx + w + 6, y - h / 2, bx + w + 6, y - h / 2 + r);
    ctx.lineTo(bx + w + 6, y + h / 2 - r); ctx.quadraticCurveTo(bx + w + 6, y + h / 2, bx + w + 6 - r, y + h / 2);
    ctx.lineTo(bx - 6 + r, y + h / 2); ctx.quadraticCurveTo(bx - 6, y + h / 2, bx - 6, y + h / 2 - r);
    ctx.lineTo(bx - 6, y - h / 2 + r); ctx.quadraticCurveTo(bx - 6, y - h / 2, bx - 6 + r, y - h / 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(text, bx, y + 0.5);
  }

  /* Segmento (x1,y1)-(x2,y2) interseca rectángulo [rx,ry,rw,rh] (Liang-Barsky) */
  function segRect(x1, y1, x2, y2, rx, ry, rw, rh) {
    const dx = x2 - x1, dy = y2 - y1;
    let t0 = 0, t1 = 1;
    const clip = (p, q) => {
      if (p === 0) return q >= 0;
      const r = q / p;
      if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
      else { if (r < t0) return false; if (r < t1) t1 = r; }
      return true;
    };
    if (!clip(-dx, x1 - rx)) return false;
    if (!clip(dx, rx + rw - x1)) return false;
    if (!clip(-dy, y1 - ry)) return false;
    if (!clip(dy, ry + rh - y1)) return false;
    return t0 <= t1;
  }

  /* ============================================================
     1 · luz-lab: CanvasModulate + PointLight2D + occluders
     ============================================================ */
  define('luz-lab', {
    fps: 60, size: [360, 220], pixel: false, keys: true,
    create(env) {
      const W = 360, H2 = 220, LW = 180, LH = 110, S = 2;
      const st = {
        lx: 180, ly: 120,
        colors: { warm: [1.0, 0.76, 0.44], cool: [0.52, 0.72, 1.0], green: [0.48, 1.0, 0.62] },
      };
      const occluders = [
        [68, 66, 28, 28], [122, 28, 20, 74], [200, 78, 62, 18], [252, 24, 22, 96], [148, 142, 72, 20],
      ];
      const R = { x: 18, y: 18, w: 324, h: 184 };

      // --- albedo precalculado por píxel (low-res) ---
      const albedo = new Float32Array(LW * LH * 3);
      function albedoAt(x, y) {
        // pared exterior
        if (x < R.x || x > R.x + R.w || y < R.y || y > R.y + R.h) {
          const brick = (Math.floor(y / 12) % 2 ? 14 : 0);
          const mortar = (y % 12 < 1.5) || ((x + brick) % 26 < 1.5);
          const v = mortar ? 20 : 34 + ((Math.floor((x + brick) / 26) + Math.floor(y / 12)) % 2) * 5;
          return [v, v + 2, v + 12];
        }
        // suelo de baldosas
        let r = 40, g = 47, b = 70;
        const tx = Math.floor((x - R.x) / 22), ty = Math.floor((y - R.y) / 22);
        if ((tx + ty) % 2 === 0) { r = 46; g = 54; b = 80; }
        if (((x - R.x) % 22 < 1) || ((y - R.y) % 22 < 1)) { r = 32; g = 38; b = 58; }
        // alfombra
        if (x > 138 && x < 236 && y > 122 && y < 194) {
          const edge = Math.min(x - 138, 236 - x, y - 122, 194 - y);
          r = 96; g = 52; b = 64;
          if (edge < 5) { r = 128; g = 88; b = 62; }
          if (((x + y) % 14 === 0)) { r = 120; g = 70; b = 78; }
        }
        // oclusores: cajas y pilares
        for (let i = 0; i < occluders.length; i++) {
          const [ox, oy, ow, oh] = occluders[i];
          if (x >= ox && x <= ox + ow && y >= oy && y <= oy + oh) {
            const plank = (i === 0 || i === 4);
            if (plank) {
              r = 122; g = 84; b = 52;
              const edge = Math.min(x - ox, ox + ow - x, y - oy, oy + oh - y);
              if (edge < 2) { r = 74; g = 48; b = 32; }
              if (((x + y) % 11 < 1) && edge > 2) { r = 96; g = 64; b = 40; }
              if (y - oy > oh / 2 && edge < 2) { r = 60; g = 40; b = 28; }
            } else {
              r = 66; g = 74; b = 102;
              const edge = Math.min(x - ox, ox + ow - x, y - oy, oy + oh - y);
              if (edge < 2) { r = 88; g = 98; b = 130; } else if (edge < 4) { r = 48; g = 55; b = 80; }
            }
          }
        }
        return [r, g, b];
      }
      for (let ly = 0; ly < LH; ly++) {
        for (let lx = 0; lx < LW; lx++) {
          const sx = (lx + 0.5) * S, sy = (ly + 0.5) * S;
          const c = albedoAt(sx, sy);
          const k = (lx + ly * LW) * 3;
          albedo[k] = c[0] / 255; albedo[k + 1] = c[1] / 255; albedo[k + 2] = c[2] / 255;
        }
      }

      // Lienzo low-res para volcar el resultado iluminado
      const lo = document.createElement('canvas');
      lo.width = LW; lo.height = LH;
      const lctx = lo.getContext('2d');
      const img = lctx.createImageData(LW, LH);
      const out = img.data;
      const buf = new Float32Array(LW * LH * 3);

      function draw(env2) {
        const ctx = env2.ctx;
        const ambient = clamp(env2.val('ambient', 0.25), 0, 1);
        const energy = clamp(env2.val('energy', 1.4), 0, 3);
        const radius = clamp(env2.val('radius', 110), 20, 200);
        const shadows = env2.flag('shadows', true);
        const color = env2.val('color', 'warm');
        const lc = st.colors[color] || st.colors.warm;
        const lx = st.lx, ly = st.ly;

        // ambiente: color frío de CanvasModulate
        const amb = 0.10 + ambient * 0.98;
        const ar = 0.60 * amb, ag = 0.70 * amb, ab = 0.95 * amb;
        for (let i = 0, n = LW * LH; i < n; i++) {
          const k = i * 3;
          buf[k] = albedo[k] * ar; buf[k + 1] = albedo[k + 1] * ag; buf[k + 2] = albedo[k + 2] * ab;
        }

        // luz aditiva dentro de su bounding box (en low-res)
        const rLow = radius / S;
        const cx = lx / S, cy = ly / S;
        const x0 = Math.max(0, Math.floor(cx - rLow)), x1 = Math.min(LW - 1, Math.ceil(cx + rLow));
        const y0 = Math.max(0, Math.floor(cy - rLow)), y1 = Math.min(LH - 1, Math.ceil(cy + rLow));
        const r2 = radius * radius;
        for (let lyi = y0; lyi <= y1; lyi++) {
          const py = (lyi + 0.5) * S;
          for (let lxi = x0; lxi <= x1; lxi++) {
            const px = (lxi + 0.5) * S;
            const dx = px - lx, dy = py - ly;
            const d2 = dx * dx + dy * dy;
            if (d2 > r2) continue;
            let t = 1 - Math.sqrt(d2) / radius;
            let fall = t * t * (3 - 2 * t);
            if (shadows) {
              let blocked = false;
              for (let o = 0; o < occluders.length; o++) {
                const [ox, oy, ow, oh] = occluders[o];
                if (segRect(px, py, lx, ly, ox, oy, ow, oh)) { blocked = true; break; }
              }
              if (blocked) continue;
            }
            const L = energy * fall;
            const k = (lxi + lyi * LW) * 3;
            const al = 0.55 + 0.45 * Math.max(albedo[k], albedo[k + 1], albedo[k + 2]);
            buf[k] += lc[0] * L * al;
            buf[k + 1] += lc[1] * L * al;
            buf[k + 2] += lc[2] * L * al;
          }
        }

        // tonemap suave + a ImageData
        for (let i = 0, n = LW * LH; i < n; i++) {
          const k = i * 3, j = i * 4;
          const r = buf[k], g = buf[k + 1], b = buf[k + 2];
          out[j] = (r / (1 + Math.max(0, r - 0.85) * 0.9)) * 255;
          out[j + 1] = (g / (1 + Math.max(0, g - 0.85) * 0.9)) * 255;
          out[j + 2] = (b / (1 + Math.max(0, b - 0.85) * 0.9)) * 255;
          out[j + 3] = 255;
        }
        lctx.putImageData(img, 0, 0);

        ctx.imageSmoothingEnabled = true;
        ctx.clearRect(0, 0, W, H2);
        ctx.drawImage(lo, 0, 0, W, H2);

        // pequeña llama en el foco
        const gr = ctx.createRadialGradient(lx, ly, 0, lx, ly, 14);
        gr.addColorStop(0, 'rgba(255,245,220,0.95)');
        gr.addColorStop(0.35, `rgba(${lc[0] * 255 | 0},${lc[1] * 255 | 0},${lc[2] * 255 | 0},0.6)`);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(lx, ly, 14, 0, Math.PI * 2); ctx.fill();

        pill(ctx, 'WASD / flechas · arrastra la luz', 14, 16);
        pill(ctx, `ambiente ${ambient.toFixed(2)} · energía ${energy.toFixed(2)} · radio ${radius}px`, W - 12, H2 - 15, 'right');
      }

      return {
        state: st, draw,
        update(env2, dt) {
          const sp = 150 * dt;
          let vx = (env2.down('KeyD') || env2.down('ArrowRight') ? 1 : 0) - (env2.down('KeyA') || env2.down('ArrowLeft') ? 1 : 0);
          let vy = (env2.down('KeyS') || env2.down('ArrowDown') ? 1 : 0) - (env2.down('KeyW') || env2.down('ArrowUp') ? 1 : 0);
          if (vx && vy) { vx *= 0.7071; vy *= 0.7071; }
          st.lx = clamp(st.lx + vx * sp, 6, W - 6);
          st.ly = clamp(st.ly + vy * sp, 6, H2 - 6);
          if (env2.pointer.down) {
            st.lx = clamp(env2.pointer.x, 6, W - 6);
            st.ly = clamp(env2.pointer.y, 6, H2 - 6);
          }
        },
      };
    },
  });

  /* ============================================================
     2 · luz-normal: normal map procedural + luz puntual
     ============================================================ */
  define('luz-normal', {
    fps: 60, size: [360, 220], pixel: false, keys: false,
    create(env) {
      const W = 360, H2 = 220, LW = 180, LH = 110, S = 2;
      const st = { px: 180, py: 105 };

      function smooth(e0, e1, x) { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
      function heightAt(x, y) {
        const row = Math.floor(y / 27);
        const off = (row % 2) * 28;
        const bx = ((x + off) % 56 + 56) % 56;
        const by = ((y % 27) + 27) % 27;
        const ex = Math.min(bx, 56 - bx), ey = Math.min(by, 27 - by);
        const edge = Math.min(ex, ey);
        if (edge < 1.8) return 0.18;
        let h = 0.52 + 0.30 * smooth(1.8, 7, edge);
        // irregularidad por ladrillo
        const id = Math.floor((x + off) / 56) * 131 + row * 57;
        const n = ((id * 16807) % 97) / 97;
        h += (n - 0.5) * 0.10 + Math.sin(x * 0.7 + y * 0.45) * 0.015;
        return h;
      }
      function brickAt(x, y) {
        const row = Math.floor(y / 27);
        const off = (row % 2) * 28;
        const bx = ((x + off) % 56 + 56) % 56, by = ((y % 27) + 27) % 27;
        const edge = Math.min(bx, 56 - bx, by, 27 - by);
        const id = Math.floor((x + off) / 56) * 131 + row * 57;
        const n = ((id * 16807) % 97) / 97;
        if (edge < 2.2) return [58, 54, 52];
        return [118 + n * 34, 96 + n * 26, 82 + n * 22];
      }

      const albedo = new Float32Array(LW * LH * 3);
      const nxA = new Float32Array(LW * LH);
      const nyA = new Float32Array(LW * LH);
      const nzA = new Float32Array(LW * LH);
      for (let ly = 0; ly < LH; ly++) {
        for (let lx = 0; lx < LW; lx++) {
          const x = (lx + 0.5) * S, y = (ly + 0.5) * S;
          const c = brickAt(x, y);
          const k = (lx + ly * LW) * 3;
          albedo[k] = c[0] / 255; albedo[k + 1] = c[1] / 255; albedo[k + 2] = c[2] / 255;
        }
      }
      const hField = new Float32Array(LW * LH);
      for (let ly = 0; ly < LH; ly++) {
        for (let lx = 0; lx < LW; lx++) hField[lx + ly * LW] = heightAt((lx + 0.5) * S, (ly + 0.5) * S);
      }
      for (let ly = 0; ly < LH; ly++) {
        for (let lx = 0; lx < LW; lx++) {
          const l = hField[Math.max(0, lx - 1) + ly * LW];
          const r = hField[Math.min(LW - 1, lx + 1) + ly * LW];
          const u = hField[lx + Math.max(0, ly - 1) * LW];
          const d = hField[lx + Math.min(LH - 1, ly + 1) * LW];
          const nx = (l - r) * 9, ny = (u - d) * 9, nz = 1;
          const len = Math.hypot(nx, ny, nz);
          nxA[lx + ly * LW] = nx / len; nyA[lx + ly * LW] = ny / len; nzA[lx + ly * LW] = nz / len;
        }
      }

      const lo = document.createElement('canvas'); lo.width = LW; lo.height = LH;
      const lctx = lo.getContext('2d');
      const img = lctx.createImageData(LW, LH);
      const out = img.data;
      const nm = document.createElement('canvas'); nm.width = LW; nm.height = LH;
      const nctx = nm.getContext('2d');
      const nimg = nctx.createImageData(LW, LH);
      for (let i = 0; i < LW * LH; i++) {
        const j = i * 4;
        nimg.data[j] = (nxA[i] * 0.5 + 0.5) * 255;
        nimg.data[j + 1] = (nyA[i] * 0.5 + 0.5) * 255;
        nimg.data[j + 2] = (nzA[i] * 0.5 + 0.5) * 255;
        nimg.data[j + 3] = 255;
      }
      nctx.putImageData(nimg, 0, 0);

      function draw(env2) {
        const ctx = env2.ctx;
        const depth = env2.val('depth', 5);
        const ambient = env2.val('ambient', 0.14);
        const spec = env2.val('spec', 0.45);
        const radius = env2.val('radius', 150);
        const lx = st.px, ly = st.py;
        const lz = 52;
        const r2 = radius * radius;
        for (let lyi = 0; lyi < LH; lyi++) {
          const y = (lyi + 0.5) * S;
          for (let lxi = 0; lxi < LW; lxi++) {
            const x = (lxi + 0.5) * S;
            const i = lxi + lyi * LW, j = i * 4, k = i * 3;
            // normal escalada por el deslizador de profundidad
            let nx = nxA[i] * depth, ny = nyA[i] * depth, nz = nzA[i];
            const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
            const dx = lx - x, dy = ly - y;
            const d2 = dx * dx + dy * dy;
            const dl = Math.sqrt(d2 + lz * lz);
            const Lx = dx / dl, Ly = dy / dl, Lz = lz / dl;
            let att = clamp(1 - Math.sqrt(d2) / radius, 0, 1); att = att * att;
            const ndl = Math.max(0, nx * Lx + ny * Ly + nz * Lz);
            // half-vector para el brillo especular (vista = (0,0,1))
            let hx = Lx, hy = Ly, hz = Lz + 1;
            const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl;
            const ndh = Math.max(0, nx * hx + ny * hy + nz * hz);
            const sp = Math.pow(ndh, 26) * spec * att;
            const amb = ambient * (0.55 + 0.45 * (ny + 1) * 0.5);
            const lit = amb + ndl * att * 1.55;
            out[j] = clamp(albedo[k] * lit + sp * 255, 0, 255);
            out[j + 1] = clamp(albedo[k + 1] * lit + sp * 240, 0, 255);
            out[j + 2] = clamp(albedo[k + 2] * lit + sp * 215, 0, 255);
            out[j + 3] = 255;
          }
        }
        lctx.putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(lo, 0, 0, W, H2);

        // marcador de luz
        const gr = ctx.createRadialGradient(lx, ly, 0, lx, ly, 18);
        gr.addColorStop(0, 'rgba(255,246,224,0.9)'); gr.addColorStop(1, 'rgba(255,220,150,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(lx, ly, 18, 0, Math.PI * 2); ctx.fill();

        // inset: normal map
        const iw = 74, ih = 45, ix = W - iw - 12, iy = H2 - ih - 12;
        ctx.fillStyle = 'rgba(8,12,22,0.78)'; ctx.fillRect(ix - 4, iy - 16, iw + 8, ih + 20);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(nm, ix, iy, iw, ih);
        ctx.imageSmoothingEnabled = true;
        ctx.fillStyle = '#e9effb'; ctx.font = MONO; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillText('NORMAL MAP', ix, iy - 4);

        pill(ctx, 'mueve el ratón · la luz define el relieve', 14, 16);
        pill(ctx, `profundidad ${depth} · ambiente ${ambient.toFixed(2)} · especular ${spec.toFixed(2)}`, 12, H2 - 15);
      }

      return {
        state: st, draw,
        update(env2) {
          if (env2.pointer.inside || env2.pointer.down) {
            st.px = clamp(env2.pointer.x, 0, W);
            st.py = clamp(env2.pointer.y, 0, H2);
          }
        },
      };
    },
  });

  /* ============================================================
     3 · luz-dither: escena 180×110 cuantizada con dithering ordenado
     ============================================================ */
  define('luz-dither', {
    fps: 30, size: [180, 110], keys: false,
    create(env) {
      const W = 180, H2 = 110;
      const PALS = {
        gameboy: [[15, 56, 15], [48, 98, 48], [139, 172, 15], [155, 188, 15]],
        pico: [[0, 0, 0], [29, 43, 83], [126, 37, 83], [0, 135, 81], [171, 82, 54], [255, 163, 0], [255, 236, 39], [255, 241, 232]],
        sepia: [[27, 20, 12], [74, 53, 32], [160, 122, 69], [240, 216, 168]],
      };
      const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      const st = { px: 90, py: 62 };

      function quantize(r, g, b, pal, dither, bx, by) {
        const off = dither ? (BAYER[bx + by * 4] / 16 - 0.5) * 46 : 0;
        let best = 0, bd = Infinity;
        for (let i = 0; i < pal.length; i++) {
          const c = pal[i];
          const dr = r + off - c[0], dg = g + off - c[1], db = b + off - c[2];
          const d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
          if (d < bd) { bd = d; best = i; }
        }
        return pal[best];
      }

      function draw(env2) {
        const ctx = env2.ctx;
        const t = clamp(env2.val('time', 0.55), 0, 1);
        const radius = env2.val('radius', 70);
        const ambient = env2.val('ambient', 0.2);
        const dither = env2.flag('dither', true);
        const palName = env2.val('palette', 'gameboy');
        const pal = PALS[palName] || PALS.gameboy;
        const lx = st.px, ly = st.py;
        const img = ctx.createImageData(W, H2);
        const out = img.data;
        // colores de cielo según hora (0 día, 0.5 atardecer, 1 noche)
        const dayTop = [70, 130, 210], nightTop = [10, 14, 42];
        const dayHor = [186, 222, 238], setHor = [238, 132, 84], nightHor = [24, 30, 72];
        const top = t < 0.5 ? mix(dayTop, [58, 80, 170], t * 2) : mix([58, 80, 170], nightTop, (t - 0.5) * 2);
        const hor = t < 0.5 ? mix(dayHor, setHor, t * 2) : mix(setHor, nightHor, (t - 0.5) * 2);
        const night = clamp((t - 0.42) / 0.45, 0, 1);
        const bright = 0.60 + ambient;
        const sunX = 128, sunY = 16 + t * 62;
        const sunCol = t < 0.55 ? [255, 220, 120] : [220, 230, 255];

        for (let y = 0; y < H2; y++) {
          for (let x = 0; x < W; x++) {
            let r, g, b;
            const horizon = 74;
            if (y < horizon) {
              const k = Math.pow(y / horizon, 1.3);
              r = lerp(top[0], hor[0], k); g = lerp(top[1], hor[1], k); b = lerp(top[2], hor[2], k);
              // estrellas
              if (night > 0.05 && y < 58) {
                const hsh = (x * 374761393 + y * 668265263) >>> 0;
                if ((hsh % 211) === 0) { r += 220 * night; g += 220 * night; b += 200 * night; }
              }
              // sol / luna
              const sdx = x - sunX, sdy = y - sunY;
              if (sdx * sdx + sdy * sdy < 9 * 9) {
                const c = t < 0.55 ? sunCol : [210, 225, 255];
                r = c[0]; g = c[1]; b = c[2];
              }
              // colinas lejanas
              const hill1 = 62 + Math.sin(x * 0.045 + 0.8) * 7 + Math.sin(x * 0.11) * 2;
              if (y > hill1) { const mk = 0.5 + night * 0.2; r = lerp(r, 44, mk); g = lerp(g, 74, mk); b = lerp(b, 92, mk); }
              const hill2 = 70 + Math.sin(x * 0.07 + 2.2) * 5;
              if (y > hill2) { const mk = 0.7; r = lerp(r, 32, mk); g = lerp(g, 62, mk); b = lerp(b, 60, mk); }
            } else {
              // suelo con variación
              const k = (y - horizon) / (H2 - horizon);
              r = lerp(48, 34, k); g = lerp(86, 72, k); b = lerp(56, 48, k);
              if (((x + (y % 2) * 3) % 7) === 0) { r += 10; g += 12; b += 6; }
            }
            // casa
            if (x >= 38 && x < 74 && y >= 62 && y < 84) {
              r = 126; g = 66; b = 52;
              if (y % 5 === 0) { r = 92; g = 46; b = 38; }
              if (x >= 58 && x < 68 && y >= 66 && y < 76) { r = 255; g = 214; b = 110; }
            }
            if (y >= 52 && y < 62 && x >= 33 && x < 79) {
              const roof = (x - 56) * 0.9 + 60;
              if (roof <= y + 8 && roof >= y - 10) { r = 76; g = 40; b = 58; }
            }
            // árbol
            if (x >= 104 && x < 112 && y >= 66 && y < 84) { r = 74; g = 48; b = 34; }
            if (((x - 108) * (x - 108)) / 121 + ((y - 60) * (y - 60)) / 144 < 1) {
              r = 32; g = 96; b = 62; if ((x + y) % 5 === 0) { r = 24; g = 116; b = 70; }
            }
            // personaje
            if (x >= 88 && x < 94 && y >= 78 && y < 88) { r = 240; g = 230; b = 210; if (y < 81) { r = 40; g = 34; b = 30; } }

            // luz de antorcha (aditiva)
            const dx = x - lx, dy = y - ly;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < radius) {
              const f = Math.pow(1 - dist / radius, 1.6);
              r += 255 * f * 1.05; g += 178 * f * 0.95; b += 96 * f * 0.8;
            }
            r = clamp(r * bright, 0, 255); g = clamp(g * bright, 0, 255); b = clamp(b * bright, 0, 255);

            const q = quantize(r, g, b, pal, dither, x & 3, y & 3);
            const j = (x + y * W) * 4;
            out[j] = q[0]; out[j + 1] = q[1]; out[j + 2] = q[2]; out[j + 3] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);
        // HUD mínimo sobre el canvas
        ctx.font = 'bold 5px ui-monospace, monospace'; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(2, 2, 86, 7);
        ctx.fillStyle = dither ? '#fff1e8' : '#ffcf5c';
        ctx.fillText((dither ? 'DITHER 4×4 · ' : 'SIN DITHER · ') + palName.toUpperCase(), 4, 3);
      }

      return {
        state: st, draw,
        update(env2) {
          if (env2.pointer.inside || env2.pointer.down) {
            st.px = clamp(env2.pointer.x, 0, W);
            st.py = clamp(env2.pointer.y, 0, H2);
          }
        },
      };
    },
  });
})();
