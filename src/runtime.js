/* ============================================================
   Runtime de interfaz: navegación, tema, resaltado de código,
   copiar/descargar, paleta, checklist de skills.
   ============================================================ */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- utilidades ---------- */
  const escHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const P8_PALETTE = [
    ['#000000', '0', 'negro'], ['#1D2B53', '1', 'azul oscuro'], ['#7E2553', '2', 'púrpura oscuro'], ['#008751', '3', 'verde oscuro'],
    ['#AB5236', '4', 'marrón'], ['#5F574F', '5', 'gris oscuro'], ['#C2C3C7', '6', 'gris claro'], ['#FFF1E8', '7', 'blanco'],
    ['#FF004D', '8', 'rojo'], ['#FFA300', '9', 'naranja'], ['#FFEC27', '10', 'amarillo'], ['#00E436', '11', 'verde'],
    ['#29ADFF', '12', 'azul'], ['#83769C', '13', 'índigo'], ['#FF77A8', '14', 'rosa'], ['#FFCCAA', '15', 'melocotón'],
  ];

  /* ---------- toast ---------- */
  let toastTimer = null;
  function toast(msg) {
    let el = $('#toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translate(-50%,14px);z-index:200;' +
        'background:#e9edfb;color:#101322;padding:9px 16px;border-radius:10px;font-size:13px;font-weight:600;' +
        'box-shadow:0 10px 30px rgba(0,0,0,.45);opacity:0;transition:opacity .18s,transform .18s;pointer-events:none;max-width:88vw;text-align:center;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translate(-50%,0)'; });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translate(-50%,14px)'; }, 1900);
  }
  window.__gdmToast = toast;

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) { /* fallback */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) { return false; }
  }
  window.__gdmCopy = copyText;

  /* ---------- resaltado de sintaxis ---------- */
  const LUA_KW = new Set(('and break do else elseif end false for function goto if in local nil not or repeat return then true until while').split(' '));
  const LUA_BI = new Set(('btn btnp cls pset pget sget sset fget fset print cursor color circ circfill oval ovalfill line rect rectfill rrect rrectfill pal palt fillp spr sspr map mget mset tline camera clip cls add del deli count all foreach pairs flr ceil cos sin atan2 sqrt abs rnd srand mid min max t time stat sfx music poke peek memcpy memset sub tostr tonum split stop run reset flip assert'.split(' ')));
  const GD_KW = new Set(('func var const static extends class_name signal func if elif else for while match return and or not in is as pass break continue await class enum').split(' '));
  const GD_BI = new Set(('Vector2 Vector2i Vector3 Color Input InputEvent CharacterBody2D Node2D Sprite2D PointLight2D CanvasModulate LightOccluder2D GradientTexture2D Texture2D Camera2D RayCast2D Area2D CollisionShape2D Timer Tween create_tween move_toward clamp lerp lerp_angle abs min max sign exp randf randi randi_range randf_range deg_to_rad rad_to_deg sin cos PI TAU INF'.split(' ')));
  const GLSL_KW = new Set(('shader_type uniform varying void bool float int vec2 vec3 vec4 mat2 mat3 mat4 return if else in out inout const true false discard struct').split(' '));
  const GLSL_BI = new Set(('canvas_item source_color hint_range UV TIME COLOR TEXTURE TEXTURE_PIXEL_SIZE SCREEN_UV VERTEX FRAGCOORD LIGHT_VERTEX SHADOW_VERTEX LIGHT_COLOR LIGHT_ENERGY LIGHT_DIRECTION LIGHT mix floor smoothstep clamp step fract sin cos length normalize texture dot').split(' '));
  const JS_KW = new Set(('const let var function return if else for while of in new class extends this true false null undefined async await try catch switch case break continue typeof throw import export default').split(' '));
  const JS_BI = new Set(('Math Array Object Set Map Number String Boolean JSON console document window requestAnimationFrame cancelAnimationFrame performance localStorage parseInt parseFloat isFinite isNaN Date Infinity NaN undefined').split(' '));
  const LANG_LABEL = {
    lua: 'PICO-8 Lua', gd: 'GDScript 4', glsl: 'Godot Shader', js: 'JavaScript',
    text: 'Texto', pseudo: 'Pseudocódigo', bash: 'Terminal',
  };
  const LANG_FILE = { lua: 'main.lua', gd: 'script.gd', glsl: 'efecto.gdshader', js: 'script.js', text: 'notas.txt', pseudo: 'algoritmo.pseudo', bash: 'comandos.sh' };

  function highlight(code, lang) {
    if (lang !== 'lua' && lang !== 'gd' && lang !== 'glsl' && lang !== 'js') return escHtml(code);
    const isLua = lang === 'lua';
    const isGlsl = lang === 'glsl';
    const isJs = lang === 'js';
    const kw = isLua ? LUA_KW : isGlsl ? GLSL_KW : isJs ? JS_KW : GD_KW;
    const bi = isLua ? LUA_BI : isGlsl ? GLSL_BI : isJs ? JS_BI : GD_BI;
    const re = isLua
      ? /(--[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(@?[A-Za-z_]\w*)|\b(0x[0-9a-fA-F]+|\d+(?:\.\d+)?)\b/g
      : isGlsl || isJs
        ? /(\/\/[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|([A-Za-z_$]\w*)|\b(\d+(?:\.\d+)?)\b/g
        : /(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(@?[A-Za-z_]\w*)|\b(0x[0-9a-fA-F]+|\d+(?:\.\d+)?)\b/g;
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(code)) !== null) {
      if (m.index > last) out += escHtml(code.slice(last, m.index));
      last = re.lastIndex;
      const tok = m[0];
      if (m[1] !== undefined) {
        out += `<span class="tok-c">${escHtml(tok)}</span>`;
      } else if (m[2] !== undefined) {
        out += `<span class="tok-s">${escHtml(tok)}</span>`;
      } else if (m[3] !== undefined) {
        if (tok.startsWith('@')) {
          out += `<span class="tok-k">${escHtml(tok)}</span>`;
        } else {
          const next = code.slice(re.lastIndex).match(/^\s*\(/);
          if (kw.has(tok)) out += `<span class="tok-k">${escHtml(tok)}</span>`;
          else if (bi.has(tok) || next) out += `<span class="tok-f">${escHtml(tok)}</span>`;
          else out += escHtml(tok);
        }
      } else if (m[4] !== undefined) {
        out += `<span class="tok-n">${escHtml(tok)}</span>`;
      } else {
        out += escHtml(tok);
      }
    }
    if (last < code.length) out += escHtml(code.slice(last));
    return out;
  }
  window.__gdmHighlight = highlight;

  /* ---------- utilidades de código ---------- */
  function rawCode(panel) {
    const codeEl = panel.querySelector('pre code');
    return codeEl ? codeEl.textContent.replace(/\n+$/, '') : '';
  }

  function buildCart(code, gfx) {
    let out = 'pico-8 cartridge // http://www.pico-8.com\nversion 42\n__lua__\n' + code + '\n';
    if (gfx && gfx.length) {
      out += '__gfx__\n' + gfx.join('\n') + '\n';
    }
    return out;
  }

  function downloadBlob(name, text, type = 'text/plain') {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function initCodePanels() {
    $$('.code-panel').forEach((panel) => {
      const codeEl = panel.querySelector('pre code');
      if (!codeEl) return;
      const raw = codeEl.textContent.replace(/^\n+/, '').replace(/\n+$/, '');
      const lang = panel.dataset.lang || 'lua';
      const file = panel.dataset.file || LANG_FILE[lang] || 'main.lua';
      const cart = panel.dataset.cart || '';
      codeEl.innerHTML = highlight(raw, lang);

      if (!panel.querySelector('.code-head')) {
        const head = document.createElement('div');
        head.className = 'code-head';
        const langLabel = LANG_LABEL[lang] || lang;
        head.innerHTML = `<span class="lang">${langLabel}</span>` +
          `<span class="file">${escHtml(file)}</span><span class="spacer"></span>`;
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button'; copyBtn.textContent = 'Copiar';
        copyBtn.addEventListener('click', async () => {
          const ok = await copyText(rawCode(panel));
          copyBtn.textContent = ok ? '¡Copiado!' : 'No se pudo';
          copyBtn.classList.toggle('ok', ok);
          setTimeout(() => { copyBtn.textContent = 'Copiar'; copyBtn.classList.remove('ok'); }, 1400);
        });
        head.appendChild(copyBtn);
        if (cart) {
          const dl = document.createElement('button');
          dl.type = 'button'; dl.textContent = 'Descargar .p8';
          dl.title = 'Cartucho PICO-8 listo para abrir con LOAD';
          dl.addEventListener('click', () => {
            const gfx = (window.P8_CART_GFX || {})[cart] || null;
            downloadBlob(cart.replace(/^p8-/, '') + '.p8', buildCart(rawCode(panel), gfx), 'text/plain');
            toast('Cartucho .p8 descargado · ábrelo con LOAD');
          });
          head.appendChild(dl);
        }
        panel.insertBefore(head, panel.firstChild);
      }
    });
  }

  /* ---------- navegación ---------- */
  function initNav() {
    const body = document.body;
    const menuBtn = $('#menuBtn');
    const scrim = $('#scrim');
    const closeNav = () => body.classList.remove('nav-open');
    if (menuBtn) menuBtn.addEventListener('click', () => body.classList.toggle('nav-open'));
    if (scrim) scrim.addEventListener('click', closeNav);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNav(); });

    const links = $$('.nav a[href^="#"]');
    const targets = links
      .map((a) => ({ a, el: document.getElementById(a.getAttribute('href').slice(1)) }))
      .filter((x) => x.el);

    links.forEach((a) => a.addEventListener('click', () => { if (window.innerWidth <= 900) closeNav(); }));

    let ticking = false;
    function updateActive() {
      ticking = false;
      const y = window.scrollY + 130;
      let current = null;
      for (const t of targets) {
        const top = t.el.getBoundingClientRect().top + window.scrollY;
        if (top <= y) current = t;
        else break;
      }
      if (!current && targets.length) current = targets[0];
      links.forEach((a) => a.classList.remove('active'));
      if (current) {
        current.a.classList.add('active');
        // si es una subsección, marcar también el enlace de capítulo
        $$('.nav a[data-chapter="' + (current.a.dataset.chapter || '') + '"]').forEach((a) => {
          if (a !== current.a && current.a.dataset.sub === '1') a.classList.add('active');
        });
      }
    }
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(updateActive); }
    }, { passive: true });
    window.addEventListener('resize', updateActive);
    updateActive();
  }

  /* ---------- tema ---------- */
  function initTheme() {
    const root = document.documentElement;
    const btn = $('#themeBtn');
    let saved = null;
    try { saved = localStorage.getItem('gdm-theme'); } catch (_) {}
    if (saved === 'light') root.setAttribute('data-theme', 'light');
    const sync = () => {
      const light = root.getAttribute('data-theme') === 'light';
      if (btn) { btn.textContent = light ? '☀' : '☾'; btn.title = light ? 'Tema oscuro' : 'Tema claro'; }
    };
    sync();
    if (btn) btn.addEventListener('click', () => {
      const light = root.getAttribute('data-theme') === 'light';
      if (light) root.removeAttribute('data-theme'); else root.setAttribute('data-theme', 'light');
      try { localStorage.setItem('gdm-theme', light ? 'dark' : 'light'); } catch (_) {}
      sync();
    });
  }

  /* ---------- paleta ---------- */
  function initPalette() {
    $$('[data-palette]').forEach((grid) => {
      if (grid.children.length) return;
      P8_PALETTE.forEach(([hex, idx, name]) => {
        const d = document.createElement('div');
        d.className = 'pal';
        d.innerHTML = `<button type="button" class="copy-hex" title="Copiar ${hex}" aria-label="Copiar ${hex}">` +
          `<div class="swatch" style="background:${hex}"></div>` +
          `<div class="meta"><b>${idx}</b>${name}<br>${hex.toLowerCase()}</div></button>`;
        d.querySelector('button').addEventListener('click', async () => {
          await copyText(hex.toLowerCase());
          toast(`Color ${idx} (${hex.toLowerCase()}) copiado`);
        });
        grid.appendChild(d);
      });
    });
  }

  /* ---------- checklist de skills ---------- */
  function initSkills() {
    const inputs = $$('.skill input[data-skill]');
    if (!inputs.length) return;
    let state = {};
    try { state = JSON.parse(localStorage.getItem('gdm-skills') || '{}') || {}; } catch (_) {}
    const fill = $('#skillFill');
    const text = $('#skillText');
    const update = () => {
      const done = inputs.filter((i) => i.checked).length;
      const pct = Math.round((done / inputs.length) * 100);
      if (fill) fill.style.width = pct + '%';
      if (text) text.textContent = `${done} / ${inputs.length} · ${pct}%`;
    };
    inputs.forEach((inp) => {
      const id = inp.dataset.skill;
      inp.checked = !!state[id];
      inp.addEventListener('change', () => {
        state[id] = inp.checked;
        try { localStorage.setItem('gdm-skills', JSON.stringify(state)); } catch (_) {}
        update();
      });
    });
    update();
    const reset = $('#skillReset');
    if (reset) reset.addEventListener('click', () => {
      inputs.forEach((i) => { i.checked = false; state[i.dataset.skill] = false; });
      try { localStorage.setItem('gdm-skills', '{}'); } catch (_) {}
      update();
      toast('Progreso reiniciado');
    });
  }

  /* ---------- contadores ---------- */
  function initCounts() {
    // En multipágina los totales globales los inyecta el build ({{TOTAL_*}}).
    const recipes = $$('.recipe').length;
    const demos = $$('[data-demo]').length;
    const chapters = $$('section.chapter').length;
    // Solo rellena contadores de esta página si existen y no son estáticos.
    if (!$$('[data-count]').length) return;
    $$('[data-count="recipes"]').forEach((el) => { el.textContent = recipes; });
    $$('[data-count="demos"]').forEach((el) => { el.textContent = demos; });
    $$('[data-count="chapters"]').forEach((el) => { el.textContent = chapters; });
  }

  function init() {
    initTheme();
    initNav();
    initCodePanels();
    initPalette();
    initSkills();
    initCounts();
    // año / footer
    const y = $('#year'); if (y) y.textContent = String(new Date().getFullYear());
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
