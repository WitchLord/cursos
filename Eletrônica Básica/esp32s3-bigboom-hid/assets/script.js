/* ===========================================================
   CURSO ESP32-S3 BIGBOOM — INTERATIVIDADE
   - Progresso por módulo (localStorage)
   - Botão copiar código
   - Quiz com feedback
   - Simulador de botão + fita LED
   - TOC ativo no scroll
   - Realce de sintaxe leve para C/C++ do Arduino
   =========================================================== */

(function () {
  const KEY_PROGRESS = 'esp32_bigboom_progress_v1';
  const TOTAL_MODULES = 9; // 0 a 8

  /* ---------- Progresso ---------- */
  function lerProgresso() {
    try {
      const raw = localStorage.getItem(KEY_PROGRESS);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }
  function salvarProgresso(p) {
    try { localStorage.setItem(KEY_PROGRESS, JSON.stringify(p)); } catch (e) {}
  }
  function marcarConcluido(mod) {
    const p = lerProgresso();
    p[mod] = true;
    salvarProgresso(p);
    renderProgresso();
    renderCheckpoints();
  }
  function desmarcar(mod) {
    const p = lerProgresso();
    delete p[mod];
    salvarProgresso(p);
    renderProgresso();
    renderCheckpoints();
  }
  function limparTudo() {
    if (!confirm('Apagar todo o progresso? Esta ação não tem volta.')) return;
    localStorage.removeItem(KEY_PROGRESS);
    renderProgresso();
    renderCheckpoints();
  }

  function renderProgresso() {
    const p = lerProgresso();
    const done = Object.keys(p).filter(k => p[k]).length;
    const pct = Math.round((done / TOTAL_MODULES) * 100);

    document.querySelectorAll('[data-progress-fill]').forEach(el => {
      el.style.width = pct + '%';
    });
    document.querySelectorAll('[data-progress-count]').forEach(el => {
      el.textContent = done + ' de ' + TOTAL_MODULES;
    });
    document.querySelectorAll('[data-progress-pct]').forEach(el => {
      el.textContent = pct + '%';
    });

    document.querySelectorAll('.module-card[data-mod]').forEach(card => {
      const mod = card.getAttribute('data-mod');
      if (p[mod]) {
        card.classList.add('done');
        const bar = card.querySelector('.bar');
        if (bar) bar.style.width = '100%';
      } else {
        card.classList.remove('done');
        const bar = card.querySelector('.bar');
        if (bar) bar.style.width = '0%';
      }
    });
  }

  function renderCheckpoints() {
    const p = lerProgresso();
    document.querySelectorAll('[data-checkpoint-mod]').forEach(el => {
      const mod = el.getAttribute('data-checkpoint-mod');
      const btn = el.querySelector('button');
      if (p[mod]) {
        el.classList.add('done');
        if (btn) btn.textContent = 'Desmarcar conclusão';
      } else {
        el.classList.remove('done');
        if (btn) btn.textContent = 'Marcar módulo como concluído';
      }
    });
  }

  /* ---------- Botão copiar ---------- */
  function setupCopyButtons() {
    document.querySelectorAll('.code-block').forEach(block => {
      const head = block.querySelector('.code-head');
      if (!head || head.querySelector('.copy-btn')) return;
      const btn = document.createElement('button');
      btn.className = 'copy-btn';
      btn.type = 'button';
      btn.textContent = 'copiar';
      btn.addEventListener('click', () => {
        const pre = block.querySelector('pre');
        const txt = pre ? pre.innerText : '';
        if (navigator.clipboard) {
          navigator.clipboard.writeText(txt).then(() => {
            btn.classList.add('copied');
            btn.textContent = 'copiado!';
            setTimeout(() => {
              btn.classList.remove('copied');
              btn.textContent = 'copiar';
            }, 1400);
          });
        }
      });
      head.appendChild(btn);
    });
  }

  /* ---------- Quiz ---------- */
  function setupQuiz() {
    document.querySelectorAll('.quiz-q').forEach(q => {
      const correct = q.getAttribute('data-correct');
      const explain = q.getAttribute('data-explain') || '';
      const buttons = q.querySelectorAll('.quiz-options button');
      const feedback = q.querySelector('.quiz-feedback');
      buttons.forEach((b, i) => {
        b.addEventListener('click', () => {
          buttons.forEach(x => { x.classList.remove('correct', 'wrong'); x.disabled = false; });
          const value = b.getAttribute('data-value') || String(i);
          if (value === correct) {
            b.classList.add('correct');
            if (feedback) {
              feedback.className = 'quiz-feedback show ok';
              feedback.textContent = 'Correto! ' + explain;
            }
          } else {
            b.classList.add('wrong');
            if (feedback) {
              feedback.className = 'quiz-feedback show no';
              feedback.textContent = 'Não exatamente. ' + explain;
            }
            buttons.forEach(x => {
              if (x.getAttribute('data-value') === correct) x.classList.add('correct');
            });
          }
        });
      });
    });
  }

  /* ---------- Simulador (botão + fita LED) ---------- */
  function setupSimulator() {
    document.querySelectorAll('[data-simulador]').forEach(sim => {
      const tipo = sim.getAttribute('data-simulador'); // basico | hid
      const strip = sim.querySelector('.led-strip');
      const btn = sim.querySelector('.btn-arcade');
      const out = sim.querySelector('.keyboard-output');

      // monta os LEDs
      if (strip && strip.children.length === 0) {
        for (let i = 0; i < 20; i++) {
          const led = document.createElement('div');
          led.className = 'led';
          strip.appendChild(led);
        }
      }

      const leds = sim.querySelectorAll('.led');
      let idleInterval = null;
      let pos = 0;

      function idle() {
        if (idleInterval) clearInterval(idleInterval);
        idleInterval = setInterval(() => {
          leds.forEach((l, i) => {
            l.classList.toggle('on', i === pos % leds.length || i === (pos + 10) % leds.length);
          });
          pos++;
        }, 130);
      }
      function impacto() {
        if (idleInterval) clearInterval(idleInterval);
        leds.forEach(l => { l.classList.remove('on'); l.classList.add('impact'); });
        setTimeout(() => {
          leds.forEach(l => l.classList.remove('impact'));
          idle();
        }, 500);
      }
      function aciona() {
        impacto();
        if (out) {
          const tecla = tipo === 'hid' ? 'ESPAÇO' : 'CLIQUE';
          out.innerHTML = '<strong>PC recebeu:</strong> <span class="key">' + tecla + '</span>';
          setTimeout(() => {
            if (out) out.innerHTML = '<span style="color:var(--text-mute)">Aguardando próximo apertão…</span>';
          }, 1600);
        }
      }

      if (btn) {
        btn.addEventListener('pointerdown', () => { btn.classList.add('pressed'); aciona(); });
        btn.addEventListener('pointerup',   () => btn.classList.remove('pressed'));
        btn.addEventListener('pointerleave',() => btn.classList.remove('pressed'));
        btn.setAttribute('tabindex', '0');
        btn.addEventListener('keydown', (e) => {
          if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); btn.classList.add('pressed'); aciona(); }
        });
        btn.addEventListener('keyup', () => btn.classList.remove('pressed'));
      }

      if (out) out.innerHTML = '<span style="color:var(--text-mute)">Aguardando o primeiro apertão…</span>';
      idle();
    });
  }

  /* ---------- TOC ativo ---------- */
  function setupTOC() {
    const toc = document.querySelector('.toc');
    if (!toc) return;
    const links = toc.querySelectorAll('a');
    const map = new Map();
    links.forEach(a => {
      const id = a.getAttribute('href').replace('#', '');
      const target = document.getElementById(id);
      if (target) map.set(target, a);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          links.forEach(l => l.classList.remove('active'));
          const a = map.get(en.target);
          if (a) a.classList.add('active');
        }
      });
    }, { rootMargin: '-100px 0px -60% 0px', threshold: 0 });
    map.forEach((_a, el) => io.observe(el));
  }

  /* ---------- Realce simples ---------- */
  const KW = new Set([
    'void','int','char','bool','float','double','long','short','unsigned','signed',
    'if','else','for','while','do','switch','case','break','continue','return','true','false',
    'const','static','public','private','class','struct','#include','define','HIGH','LOW','INPUT','OUTPUT','INPUT_PULLUP'
  ]);

  function escapeHTML(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Passada ÚNICA: cada trecho do código é consumido uma vez só, então o
  // realce nunca re-processa o HTML que ele mesmo injetou (evita a cascata
  // que sujava URLs como https://...). URLs são preservadas intactas.
  const TOKEN = /(https?:\/\/[^\s"'<>]+)|(\/\/[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(#\w+)|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)\b/g;

  function highlight(code) {
    const esc = escapeHTML(code);
    return esc.replace(TOKEN, function (m, url, comment, str, pre, num, word, offset, full) {
      if (url)     return url; // URL fica intocada — nunca colorir nem cortar
      if (comment) return '<span class="tk-comment">' + comment + '</span>';
      if (str)     return '<span class="tk-str">' + str + '</span>';
      if (pre)     return '<span class="tk-pre">' + pre + '</span>';
      if (num)     return '<span class="tk-num">' + num + '</span>';
      if (word) {
        if (KW.has(word)) return '<span class="tk-kw">' + word + '</span>';
        const after = full.slice(offset + word.length);
        if (/^\s*\(/.test(after)) return '<span class="tk-fn">' + word + '</span>';
        return word;
      }
      return m;
    });
  }

  function setupHighlight() {
    document.querySelectorAll('.code-block pre code, .code-block pre').forEach(el => {
      if (el.dataset.hl === '1') return;
      // blocos marcados com data-nohl (ex.: URLs puras) não são realçados
      if (el.closest('[data-nohl]')) { el.dataset.hl = '1'; return; }
      // se tem <code> dentro, usa ele
      const target = el.querySelector('code') || el;
      const txt = target.textContent;
      target.innerHTML = highlight(txt);
      el.dataset.hl = '1';
    });
  }

  /* ---------- Checklists interativos ---------- */
  function setupChecklists() {
    const PAGE_KEY = 'esp32_checks_v1_' + location.pathname;
    let saved = {};
    try {
      const raw = localStorage.getItem(PAGE_KEY);
      saved = raw ? JSON.parse(raw) : {};
    } catch (e) {}

    function saveChecks() {
      try { localStorage.setItem(PAGE_KEY, JSON.stringify(saved)); } catch (e) {}
    }

    document.querySelectorAll('.checklist li').forEach(function (li, i) {
      // Envolve o conteúdo em span para o strikethrough funcionar no texto
      if (!li.querySelector('.checklist-text')) {
        const span = document.createElement('span');
        span.className = 'checklist-text';
        span.innerHTML = li.innerHTML;
        li.innerHTML = '';
        li.appendChild(span);
      }

      // Restaura estado salvo
      if (saved[i]) li.classList.add('checked');

      // Clique alterna marcação
      li.addEventListener('click', function () {
        li.classList.toggle('checked');
        saved[i] = li.classList.contains('checked');
        saveChecks();
      });

      // Acessibilidade via teclado
      li.setAttribute('role', 'checkbox');
      li.setAttribute('tabindex', '0');
      li.setAttribute('aria-checked', saved[i] ? 'true' : 'false');
      li.addEventListener('keydown', function (e) {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          li.click();
          li.setAttribute('aria-checked', li.classList.contains('checked') ? 'true' : 'false');
        }
      });
    });
  }

  /* ---------- Tabelas checklist ---------- */
  function setupChecklistTables() {
    const PAGE_KEY = 'esp32_checktable_v1_' + location.pathname;
    let saved = {};
    try {
      const raw = localStorage.getItem(PAGE_KEY);
      saved = raw ? JSON.parse(raw) : {};
    } catch (e) {}

    function saveChecks() {
      try { localStorage.setItem(PAGE_KEY, JSON.stringify(saved)); } catch (e) {}
    }

    document.querySelectorAll('.checklist-table').forEach(function (table, ti) {
      // Insere coluna de cabeçalho do checkbox
      const theadRow = table.querySelector('thead tr');
      if (theadRow && !theadRow.querySelector('.check-th')) {
        const th = document.createElement('th');
        th.className = 'check-th';
        theadRow.insertBefore(th, theadRow.firstChild);
      }

      // Processa cada linha do corpo
      table.querySelectorAll('tbody tr').forEach(function (tr, ri) {
        const KEY = ti + '_' + ri;

        // Insere célula de checkbox
        if (!tr.querySelector('.check-cell')) {
          const td = document.createElement('td');
          td.className = 'check-cell';
          tr.insertBefore(td, tr.firstChild);
        }

        // Restaura estado salvo
        if (saved[KEY]) tr.classList.add('checked');

        // Clique alterna marcação
        tr.addEventListener('click', function () {
          tr.classList.toggle('checked');
          saved[KEY] = tr.classList.contains('checked');
          saveChecks();
        });

        // Acessibilidade via teclado
        tr.setAttribute('tabindex', '0');
        tr.setAttribute('role', 'checkbox');
        tr.setAttribute('aria-checked', saved[KEY] ? 'true' : 'false');
        tr.addEventListener('keydown', function (e) {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            tr.click();
            tr.setAttribute('aria-checked', tr.classList.contains('checked') ? 'true' : 'false');
          }
        });
      });
    });
  }

  /* ---------- Bind checkpoint button ---------- */
  function setupCheckpointButtons() {
    document.querySelectorAll('[data-checkpoint-mod] button').forEach(btn => {
      btn.addEventListener('click', () => {
        const wrap = btn.closest('[data-checkpoint-mod]');
        const mod = wrap.getAttribute('data-checkpoint-mod');
        const p = lerProgresso();
        if (p[mod]) desmarcar(mod); else marcarConcluido(mod);
        // scroll suave para topo do banner para o usuário ver atualização
      });
    });
    const reset = document.querySelector('[data-reset]');
    if (reset) reset.addEventListener('click', limparTudo);
  }

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    setupCopyButtons();
    setupQuiz();
    setupSimulator();
    setupTOC();
    setupHighlight();
    setupCheckpointButtons();
    setupChecklists();
    setupChecklistTables();
    renderProgresso();
    renderCheckpoints();
  });
})();
