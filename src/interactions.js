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

  function init() {
    initTabs();
    initFilters();
    initMDA();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
