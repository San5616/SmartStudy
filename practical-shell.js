/**
 * Smart Physics Portal — Reusable Bilingual Virtual Practical Shell (practical-shell.js)
 * Mano Baijnath +2 High School, Kulharia
 *
 * Usage inside any Class 12 practical page (e.g., c12-prac1-ohms-law.html):
 *   <div id="practical-root"></div>
 *   <script src="practical-shell.js"></script>
 *   <script>
 *     SmartPracticalShell.init({
 *       id: 'c12-prac1-ohms-law',
 *       titleHi: 'ओम का नियम तथा तार का प्रतिरोध',
 *       titleEn: "Ohm's Law & Resistivity of a Wire",
 *       aimHi: 'दिए गए तार के लिए V और I के बीच ग्राफ खींचकर प्रतिरोध ज्ञात करना।',
 *       aimEn: 'To determine the resistance of a wire by plotting a graph between V and I.',
 *       apparatus: ['Battery / Cell (2V)', 'Rheostat', 'Ammeter (0–1A)', 'Voltmeter (0–3V)', 'Resistance Wire'],
 *       columns: ['S.No.', 'Voltmeter V (V)', 'Ammeter I (A)', 'R = V/I (Ω)'],
 *       viva: [
 *         {
 *           qHi: 'ओम का नियम किस शर्त पर लागू होता है?',
 *           qEn: 'Under what condition does Ohm’s law hold?',
 *           options: ['Constant Temperature (नियत ताप)', 'High Current', 'Zero Resistance', 'Changing Length'],
 *           answer: 0
 *         }
 *       ]
 *     });
 *   </script>
 */

(function () {
  const STYLE_ID = 'sp-practical-shell-css';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .sp-shell { max-width: 1120px; margin: 0 auto; padding: 14px; font-family: 'Plus Jakarta Sans', 'Noto Sans Devanagari', sans-serif; }
      .sp-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; background: var(--panel, #0f172a); border: 1px solid var(--border, #334155); border-radius: 16px; padding: 14px 18px; margin-bottom: 14px; }
      .sp-header h1 { margin: 0; font-size: clamp(1.1rem, 2.4vw, 1.55rem); color: var(--cyan, #38bdf8); }
      .sp-header p { margin: 4px 0 0; font-size: 0.9rem; color: var(--muted, #94a3b8); }
      .sp-controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .sp-btn { padding: 7px 12px; border-radius: 999px; border: 1px solid var(--border, #334155); background: var(--card, #1e293b); color: var(--text, #f8fafc); font-weight: 700; font-size: 0.82rem; cursor: pointer; text-decoration: none; }
      .sp-btn.primary { background: linear-gradient(135deg, #0ea5e9, #2563eb); border-color: transparent; color: #fff; }
      .sp-btn.success { background: linear-gradient(135deg, #10b981, #059669); border-color: transparent; color: #fff; }
      .sp-badge { padding: 5px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 800; }
      .sp-badge.online { background: rgba(16, 185, 129, 0.16); color: #34d399; border: 1px solid #10b981; }
      .sp-badge.offline { background: rgba(245, 158, 11, 0.16); color: #fbbf24; border: 1px solid #f59e0b; }
      .sp-card { background: var(--panel, #0f172a); border: 1px solid var(--border, #334155); border-radius: 16px; padding: 16px; margin-bottom: 14px; }
      .sp-card h2 { margin: 0 0 10px; font-size: 1.05rem; color: var(--cyan, #38bdf8); }
      .sp-sim-slot { min-height: 260px; border: 1.5px dashed var(--border, #475569); border-radius: 12px; display: grid; place-items: center; padding: 14px; background: var(--card, #1e293b); }
      .sp-table-wrap { overflow-x: auto; }
      .sp-table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
      .sp-table th, .sp-table td { border: 1px solid var(--border, #334155); padding: 8px; text-align: center; }
      .sp-table th { background: rgba(14, 165, 233, 0.14); color: var(--text, #f8fafc); }
      .sp-table input { width: 92%; background: transparent; border: none; color: inherit; text-align: center; font-weight: 600; font-family: inherit; outline: none; }
      .sp-viva-q { padding: 10px 12px; border: 1px solid var(--border, #334155); border-radius: 12px; margin-bottom: 10px; background: var(--card, #1e293b); }
      .sp-viva-opts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
      .sp-viva-opt { padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border, #475569); background: transparent; color: var(--text, #f8fafc); cursor: pointer; font-size: 0.84rem; }
      .sp-viva-opt.correct { background: #059669; border-color: #10b981; color: #fff; }
      .sp-viva-opt.wrong { background: #be123c; border-color: #f43f5e; color: #fff; }
      .sp-lang-hi .only-en { display: none; }
      .sp-lang-en .only-hi { display: none; }
      @media print {
        .no-print { display: none !important; }
        body, .sp-card, .sp-header { background: #fff !important; color: #000 !important; border-color: #999 !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function init(config) {
    injectStyles();
    const root = document.getElementById(config.mountId || 'practical-root');
    if (!root) return;

    const storageKey = `sp_obs_${config.id}`;
    const cols = config.columns || ['S.No.', 'Reading 1', 'Reading 2', 'Result'];
    let rows = [];
    try {
      rows = JSON.parse(localStorage.getItem(storageKey) || '[]');
    } catch (e) {
      rows = [];
    }
    if (!rows.length) {
      rows = Array.from({ length: 5 }, (_, i) => [String(i + 1), ...cols.slice(1).map(() => '')]);
    }

    let langMode = 'both'; // 'both' | 'hi' | 'en'

    root.innerHTML = `
      <div class="sp-shell" id="spShellWrap">
        <div class="sp-header">
          <div>
            <h1>
              <span class="only-hi">${config.titleHi || ''}</span>
              <span class="only-en">${config.titleEn || ''}</span>
            </h1>
            <p>Mano Baijnath +2 High School, Kulharia • Class 12 Virtual Practical</p>
          </div>
          <div class="sp-controls no-print">
            <span id="spNetBadge" class="sp-badge online">🟢 Online</span>
            <button class="sp-btn" id="spLangBtn">🌐 दोनों (Hi + En)</button>
            <button class="sp-btn success" id="spPrintBtn">🖨️ Print / PDF</button>
            <a class="sp-btn primary" href="index.html">🏠 Portal Home</a>
          </div>
        </div>

        <div class="sp-card">
          <h2>🎯 <span class="only-hi">उद्देश्य</span> <span class="only-en">Aim</span></h2>
          <p class="only-hi" style="margin:0 0 6px;">${config.aimHi || ''}</p>
          <p class="only-en" style="margin:0;color:var(--muted,#94a3b8);">${config.aimEn || ''}</p>
          ${
            config.apparatus && config.apparatus.length
              ? `<div style="margin-top:10px;font-size:0.86rem;"><strong>Apparatus / उपकरण:</strong> ${config.apparatus.join(' • ')}</div>`
              : ''
          }
        </div>

        <div class="sp-card">
          <h2>🔬 <span class="only-hi">इंटरैक्टिव प्रयोगशाला</span> <span class="only-en">Interactive Simulation</span></h2>
          <div id="sp-sim-container" class="sp-sim-slot">
            <span style="color:var(--muted,#94a3b8);">Simulation canvas mounts inside <code>#sp-sim-container</code></span>
          </div>
        </div>

        <div class="sp-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
            <h2 style="margin:0;">📋 <span class="only-hi">प्रेक्षण सारणी</span> <span class="only-en">Observation Table</span></h2>
            <div class="sp-controls no-print">
              <button class="sp-btn" id="spAddRowBtn">+ Add Reading</button>
              <button class="sp-btn" id="spClearRowsBtn">Reset</button>
            </div>
          </div>
          <div class="sp-table-wrap">
            <table class="sp-table">
              <thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
              <tbody id="spObsBody"></tbody>
            </table>
          </div>
        </div>

        ${
          config.viva && config.viva.length
            ? `<div class="sp-card no-print">
                <h2>💬 <span class="only-hi">मौखिक परीक्षा प्रश्न</span> <span class="only-en">Viva-Voce Check</span></h2>
                <div id="spVivaBox"></div>
              </div>`
            : ''
        }
      </div>
    `;

    // Online / Offline indicator
    const badge = document.getElementById('spNetBadge');
    function updateNetBadge() {
      if (!badge) return;
      if (navigator.onLine) {
        badge.className = 'sp-badge online';
        badge.textContent = '🟢 Online';
      } else {
        badge.className = 'sp-badge offline';
        badge.textContent = '📴 Offline Ready';
      }
    }
    window.addEventListener('online', updateNetBadge);
    window.addEventListener('offline', updateNetBadge);
    updateNetBadge();

    // Language toggle
    const wrap = document.getElementById('spShellWrap');
    const langBtn = document.getElementById('spLangBtn');
    langBtn.addEventListener('click', () => {
      langMode = langMode === 'both' ? 'hi' : langMode === 'hi' ? 'en' : 'both';
      wrap.classList.remove('sp-lang-hi', 'sp-lang-en');
      if (langMode === 'hi') {
        wrap.classList.add('sp-lang-hi');
        langBtn.textContent = '🌐 केवल हिन्दी';
      } else if (langMode === 'en') {
        wrap.classList.add('sp-lang-en');
        langBtn.textContent = '🌐 English Only';
      } else {
        langBtn.textContent = '🌐 दोनों (Hi + En)';
      }
    });

    // Print / PDF
    document.getElementById('spPrintBtn').addEventListener('click', () => window.print());

    // Observation Table rendering + auto-save
    const tbody = document.getElementById('spObsBody');
    function saveRows() {
      try {
        localStorage.setItem(storageKey, JSON.stringify(rows));
      } catch (e) {}
    }
    function renderRows() {
      tbody.innerHTML = rows
        .map(
          (row, rIdx) => `
          <tr>
            ${row
              .map(
                (val, cIdx) =>
                  `<td><input type="text" data-r="${rIdx}" data-c="${cIdx}" value="${String(val || '').replace(/"/g, '&quot;')}" ${
                    cIdx === 0 ? 'readonly' : ''
                  } /></td>`
              )
              .join('')}
          </tr>`
        )
        .join('');
    }
    tbody.addEventListener('input', (e) => {
      const inp = e.target;
      if (inp.tagName !== 'INPUT') return;
      rows[Number(inp.dataset.r)][Number(inp.dataset.c)] = inp.value;
      saveRows();
    });
    document.getElementById('spAddRowBtn').addEventListener('click', () => {
      rows.push([String(rows.length + 1), ...cols.slice(1).map(() => '')]);
      saveRows();
      renderRows();
    });
    document.getElementById('spClearRowsBtn').addEventListener('click', () => {
      rows = Array.from({ length: 5 }, (_, i) => [String(i + 1), ...cols.slice(1).map(() => '')]);
      saveRows();
      renderRows();
    });
    renderRows();

    // Viva rendering
    if (config.viva && config.viva.length) {
      const vivaBox = document.getElementById('spVivaBox');
      vivaBox.innerHTML = config.viva
        .map(
          (item, qIdx) => `
          <div class="sp-viva-q">
            <div class="only-hi"><strong>Q${qIdx + 1}.</strong> ${item.qHi || ''}</div>
            <div class="only-en" style="color:var(--muted,#94a3b8);font-size:0.86rem;">${item.qEn || ''}</div>
            <div class="sp-viva-opts">
              ${item.options
                .map(
                  (opt, oIdx) =>
                    `<button class="sp-viva-opt" data-q="${qIdx}" data-o="${oIdx}">${opt}</button>`
                )
                .join('')}
            </div>
          </div>`
        )
        .join('');

      vivaBox.addEventListener('click', (e) => {
        const btn = e.target.closest('.sp-viva-opt');
        if (!btn) return;
        const qIdx = Number(btn.dataset.q);
        const oIdx = Number(btn.dataset.o);
        const isCorrect = oIdx === config.viva[qIdx].answer;
        btn.parentElement.querySelectorAll('.sp-viva-opt').forEach((b) => {
          b.classList.remove('correct', 'wrong');
        });
        btn.classList.add(isCorrect ? 'correct' : 'wrong');
      });
    }

    // Helper method so any simulation script can push a live reading straight into the table
    return {
      pushReading(values) {
        const emptyIdx = rows.findIndex((r) => r.slice(1).every((v) => !String(v).trim()));
        if (emptyIdx !== -1) {
          rows[emptyIdx] = [String(emptyIdx + 1), ...values];
        } else {
          rows.push([String(rows.length + 1), ...values]);
        }
        saveRows();
        renderRows();
      }
    };
  }

  window.SmartPracticalShell = { init };
})();
