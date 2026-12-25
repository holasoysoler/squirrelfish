/* ============================================================
   Interacciones DOM: pestañas, filtros y constructor MDA.
   ============================================================ */
(() => {
  'use strict';

  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- pestañas ---------- */
  function initTabs() {
    $$('[data-tabs]').forEach((tabs) => {
      const buttons = $$('.tab-btn', tabs);
      const panels = $$('.tab-panel', tabs);
      const activate = (id) => {
        buttons.forEach((b) => {
          const on = b.dataset.tab === id;
          b.classList.toggle('active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        panels.forEach((p) => p.classList.toggle('active', p.dataset.panel === id));
      };
      buttons.forEach((b) => {
        b.addEventListener('click', () => activate(b.dataset.tab));
        b.addEventListener('keydown', (e) => {
          if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
          const i = buttons.indexOf(b);
          const next = buttons[(i + (e.key === 'ArrowRight' ? 1 : buttons.length - 1)) % buttons.length];
          next.focus(); activate(next.dataset.tab);
        });
      });
      if (buttons.length) activate(buttons.find((b) => b.classList.contains('active'))?.dataset.tab || buttons[0].dataset.tab);
    });
  }

  /* ---------- filtros ---------- */
  function initFilters() {
    $$('[data-filter-group]').forEach((group) => {
      const buttons = $$('.filter-btn', group);
      const scope = group.closest('[data-filter-scope]') || group.parentElement;
      const items = $$('[data-filter-item]', scope);
      const apply = (filter) => {
        buttons.forEach((b) => b.classList.toggle('active', b.dataset.filter === filter));
        items.forEach((item) => {
          const tags = (item.dataset.tags || '').split(/\s+/);
          item.classList.toggle('is-hidden', filter !== 'all' && !tags.includes(filter));
        });
      };
      buttons.forEach((b) => b.addEventListener('click', () => apply(b.dataset.filter)));
      apply(buttons.find((b) => b.classList.contains('active'))?.dataset.filter || 'all');
    });
  }

  /* ---------- constructor MDA ---------- */
  const MDA_MAP = {
    coyote: {
      dynamics: ['perdona errores de timing', 'el jugador arriesga saltos al borde', 'menos frustración en huecos'],
      aesthetics: ['Competencia', 'Sensación de control', 'Desafío justo'],
    },
    risk: {
      dynamics: ['el jugador decide cuándo arriesgar', 'tensión creciente', 'codicia vs seguridad'],
      aesthetics: ['Tensión', 'Suspense', 'Emoción'],
    },
    economy: {
      dynamics: ['trade-offs entre gastar y ahorrar', 'crecimiento compuesto', 'decisiones cada vez más espaciadas'],
      aesthetics: ['Estrategia', 'Progresión', 'Expresión'],
    },
    rng: {
      dynamics: ['rachas buenas y malas', 'necesidad de gestionar varianza', 'momentos memorables'],
      aesthetics: ['Sorpresa', 'Drama', 'Azar'],
    },
    skill: {
      dynamics: ['el dominio mejora los resultados', 'curva de aprendizaje', 'maestría visible'],
      aesthetics: ['Maestría', 'Competencia', 'Logro'],
    },
    progression: {
      dynamics: ['objetivos a corto y largo plazo', 'poda y reinicio', 'optimización del build'],
      aesthetics: ['Logro', 'Fantasía', 'Progresión'],
    },
    combo: {
      dynamics: ['ritmo y encadenamiento', 'feedback inmediato', 'castigo por pausa'],
      aesthetics: ['Flow', 'Expresión', 'Sensación rítmica'],
    },
    social: {
      dynamics: ['coordinación', 'comparación', 'ayuda mutua'],
      aesthetics: ['Compañerismo', 'Estatus', 'Comunidad'],
    },
    hidden: {
      dynamics: ['especulación', 'deducción', 'información asimétrica'],
      aesthetics: ['Misterio', 'Descubrimiento', 'Bloqueo'],
    },
    procedural: {
      dynamics: ['cada partida es distinta', 'improvisación', 'no se puede memorizar'],
      aesthetics: ['Descubrimiento', 'Variedad', 'Sorpresa'],
    },
  };

  function initMDA() {
    $$('[data-mda]').forEach((widget) => {
      const checks = $$('input[type="checkbox"][data-mda-mech]', widget);
      const out = widget.querySelector('[data-mda-out]');
      if (!checks.length || !out) return;
      const render = () => {
        const picked = checks.filter((c) => c.checked).map((c) => c.dataset.mdaMech);
        if (!picked.length) {
          out.innerHTML = '<p class="mda-empty">Marca una o varias mecánicas para ver qué dinámicas generan y qué estéticas producen.</p>';
          return;
        }
        const dyn = [];
        const aes = new Set();
        picked.forEach((k) => {
          const m = MDA_MAP[k];
          if (!m) return;
          m.dynamics.forEach((d) => dyn.push(d));
          m.aesthetics.forEach((a) => aes.add(a));
        });
        out.innerHTML =
          `<h4>Mecánicas elegidas</h4><div>${picked.map((k) => {
            const lbl = checks.find((c) => c.dataset.mdaMech === k);
            return `<span class="mda-tag">${lbl ? lbl.closest('label').querySelector('b').textContent : k}</span>`;
          }).join('')}</div>` +
          `<h4>Dinámicas emergentes (el comportamiento real)</h4><ul>${dyn.map((d) => `<li>${d}</li>`).join('')}</ul>` +
          `<h4>Estéticas que el jugador siente</h4><div>${[...aes].map((a) => `<span class="mda-tag">${a}</span>`).join('')}</div>`;
      };
      checks.forEach((c) => c.addEventListener('change', render));
      render();
    });
  }

  /* ---------- comparativa Unity vs Godot ---------- */
  function initCompare() {
    $$('[data-compare]').forEach((widget) => {
      const bars = {};
      $$('[data-cmp]', widget).forEach((bar) => {
        bars[bar.dataset.cmp] = bar;
        $$('.filter-btn', bar).forEach((btn) => {
          btn.addEventListener('click', () => {
            $$('.filter-btn', bar).forEach((b) => b.classList.toggle('active', b === btn));
            bar.dataset.value = btn.dataset.cmpVal;
            render();
          });
        });
        const active = bar.querySelector('.filter-btn.active') || bar.querySelector('.filter-btn');
        if (active) bar.dataset.value = active.dataset.cmpVal;
      });
      const out = widget.querySelector('[data-cmp-out]');
      if (!out) return;

      const label = (key) => {
        const bar = bars[key];
        if (!bar) return '';
        const active = bar.querySelector('.filter-btn.active') || bar.querySelector('.filter-btn');
        return active ? active.textContent.trim() : '';
      };

      const render = () => {
        const scope = bars.scope?.dataset.value || '2d';
        const target = bars.target?.dataset.value || 'pc';
        const team = bars.team?.dataset.value || 'solo';
        const priority = bars.priority?.dataset.value || 'open';
        const score = { unity: 0, godot: 0 };
        const add = (who, n) => { score[who] += n; };

        if (scope === '2d') add('godot', 2);
        if (scope === '3d-small') add('godot', 1);
        if (scope === '3d-large') add('unity', 3);
        if (target === 'mobile') add('unity', 5);
        if (target === 'console') add('unity', 5);
        if (target === 'web') add('godot', 1);
        if (team === 'solo') add('godot', 1);
        if (team === 'studio') add('unity', 1);
        if (priority === 'open') add('godot', 2);
        if (priority === 'ecosystem') add('unity', 3);
        if (priority === 'perf') add('unity', 2);
        if (priority === 'learn') add('godot', 1);

        const winner = score.godot > score.unity ? 'godot' : score.unity > score.godot ? 'unity' : 'tie';
        const reasons = [];
        if (scope === '2d') reasons.push('El 2D es el terreno más directo de Godot 4: nodos 2D, <code>TileMapLayer</code>, física 2D y luces 2D sin arrastrar conceptos 3D.');
        if (scope === '3d-small') reasons.push('Godot 4 puede 3D indie de scope controlado; Road to Vostok es el caso de referencia.');
        if (scope === '3d-large') reasons.push('Para 3D grande, Unity o Unreal tienen más ecosistema, herramientas y casos de producción.');
        if (target === 'mobile') reasons.push('En móvil F2P, Unity integra ads, IAP, analytics y SDKs con mucha menos fricción.');
        if (target === 'console') reasons.push('Las consolas siguen necesitando en Unity un soporte oficial y pipelines rodados; en Godot suele requerir portadora o trabajo propio.');
        if (target === 'web') reasons.push('Godot exporta a web y es ligero; Unity también, pero con más peso y dependencias.');
        if (team === 'solo') reasons.push('Un solo dev gana con un editor ligero y control total; Godot reduce fricción y coste.');
        if (team === 'studio') reasons.push('Un estudio grande gana con el mercado laboral, el soporte y el ecosistema de Unity.');
        if (priority === 'open') reasons.push('La licencia MIT de Godot elimina royalties, splash obligatorio y riesgo de cambios de reglas.');
        if (priority === 'ecosystem') reasons.push('El Asset Store, los plugins y la comunidad de Unity ahorran horas de producción.');
        if (priority === 'perf') reasons.push('Para rendimiento y escala masiva, Unity tiene más camino recorrido con C#/DOTS; Godot cubre bien juegos pequeños con C#/GDExtension.');
        if (priority === 'learn') reasons.push('Godot es más ligero y directo para empezar; Unity tiene más tutoriales y ofertas laborales.');
        if (scope === '3d-small' && target === 'pc' && team === 'solo' && priority === 'open') {
          reasons.push('Es exactamente el perfil de <strong>Road to Vostok</strong>: 3D indie, PC-first, solo dev y prioridad a licencia abierta. Tardó ~615 horas en portar desde Unity.');
        }

        const title = winner === 'godot' ? 'Godot 4' : winner === 'unity' ? 'Unity' : 'Empate técnico';
        const tag = winner === 'godot'
          ? '<span class="mda-tag" style="border-color:var(--godot);color:var(--godot)">Godot 4</span>'
          : winner === 'unity'
            ? '<span class="mda-tag" style="border-color:var(--pico);color:var(--pico)">Unity</span>'
            : '<span class="mda-tag">Godot 4</span><span class="mda-tag">Unity</span>';
        const summary = winner === 'godot'
          ? 'Tu combinación empuja hacia Godot 4. Revisa igualmente el soporte de consolas/móvil si lo necesitas más adelante.'
          : winner === 'unity'
            ? 'Tu combinación empuja hacia Unity. Si el riesgo de licencia te preocupa, valora Godot 4 para un proyecto futuro o de scope más pequeño.'
            : 'No hay una ventaja clara: elige por el ecosistema que ya conoces y por la plataforma que más te importa.';

        out.innerHTML =
          `<h4>Recomendación</h4><div class="cmp-score">${tag}<span class="mda-tag">Godot ${score.godot}</span><span class="mda-tag">Unity ${score.unity}</span></div>` +
          `<p><strong>${title}.</strong> ${summary}</p>` +
          `<h4>Por qué</h4><ul class="cmp-list">${reasons.map((r) => `<li>${r}</li>`).join('')}</ul>` +
          `<p class="small dim">Perfil: ${label('scope')} · ${label('target')} · ${label('team')} · ${label('priority')}.</p>`;
      };
      render();
    });
  }

  function init() {
    initTabs();
    initFilters();
    initMDA();
    initCompare();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
