
(function () {
  const DEFAULT_PIN = "5616";
  const DEFAULT_CLOUD_URL = "https://script.google.com/macros/s/AKfycbxA29O-JqDxGSZkQp6xJlAQ2AUPY3wXKeqLmQPQ4pmXZuoKP1WjiebX9kF2qOqzHKPjcw/exec";
  const PAGE_ID = (typeof STORAGE_KEY !== 'undefined') ? STORAGE_KEY : 'sc_home';
  const IS_CHAPTER = document.querySelectorAll('.slide').length > 0;

  // ====== CHAPTER NAME AUTO-DETECTION ======
  function detectChapterName() {
    const map = {
      'class9_motion_locks_v3': 'Class 9 - Motion (गति)',
      'class9_force_locks_v3': 'Class 9 - Force & Laws (बल व नियम)',
      'class9_grav_locks_v3': 'Class 9 - Gravitation (गुरुत्वाकर्षण)',
      'class9_work_locks_v3': 'Class 9 - Work, Power & Energy (कार्य, ऊर्जा, शक्ति)',
      'class9_sound_locks_v3': 'Class 9 - Sound (ध्वनि)'
    };
    return map[PAGE_ID] || document.title.split('|')[0].trim() || PAGE_ID;
  }

  // ====== 0. SmartDB — OFFLINE-FIRST + GOOGLE SHEETS SYNC ENGINE ======
  const DEFAULT_SCHOOL_CONFIG = {
    sessions: ['2026-27', '2027-28'],
    activeSession: '2026-27',
    sections: {
      '9': ['A', 'B', 'C'],
      '10': ['A', 'B', 'C'],
      '11-Sci': ['A', 'B'],
      '12-Sci': ['A', 'B']
    }
  };

  function safeParse(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch (e) { return fallback; }
  }

  const SmartDB = {
    getUrl: () => (localStorage.getItem('sc_cloud_url') || DEFAULT_CLOUD_URL).trim(),
    setUrl: (u) => localStorage.setItem('sc_cloud_url', (u || '').trim()),

    getConfig: () => {
      const c = safeParse('sc_school_config', null);
      if (!c || !c.sections) return JSON.parse(JSON.stringify(DEFAULT_SCHOOL_CONFIG));
      return c;
    },
    saveConfig: (cfg, queueSync = true) => {
      localStorage.setItem('sc_school_config', JSON.stringify(cfg));
      if (queueSync) SmartDB.enqueue({ action: 'saveConfig', config: cfg });
    },

    getStudents: () => safeParse('sc_students', []),
    saveStudents: (arr) => localStorage.setItem('sc_students', JSON.stringify(arr)),

    getAttendance: () => safeParse('sc_attendance', []),
    saveAttendanceList: (arr) => localStorage.setItem('sc_attendance', JSON.stringify(arr)),

    getStars: () => safeParse('sc_stars', []),
    saveStars: (arr) => localStorage.setItem('sc_stars', JSON.stringify(arr)),

    getNotes: () => safeParse('sc_notes', []),
    saveNotes: (arr) => localStorage.setItem('sc_notes', JSON.stringify(arr)),

    getQueue: () => safeParse('sc_sync_queue', []),
    setQueue: (q) => {
      localStorage.setItem('sc_sync_queue', JSON.stringify(q));
      SmartDB.updateSyncBadge();
    },

    enqueue: (payload) => {
      const q = SmartDB.getQueue();
      q.push(payload);
      SmartDB.setQueue(q);
      if (SmartDB.getUrl() && navigator.onLine) {
        SmartDB.pushQueue(true);
      }
    },

    upsertStudentsLocal: (list, queueSync = true) => {
      const all = SmartDB.getStudents();
      const map = new Map();
      all.forEach(s => map.set([s.Session, s.Class, s.Section, String(s.Roll_No).trim()].join('|'), s));
      list.forEach(s => {
        const clean = {
          Session: String(s.Session || SmartDB.getConfig().activeSession),
          Class: String(s.Class || '9'),
          Section: String(s.Section || 'A'),
          Roll_No: String(s.Roll_No || '').trim(),
          Name: String(s.Name || '').trim(),
          Father_Name: String(s.Father_Name || '').trim(),
          Mother_Name: String(s.Mother_Name || '').trim(),
          Category: String(s.Category || '').trim(),
          Gender: String(s.Gender || '').trim(),
          Phone: String(s.Phone || '').trim()
        };
        if (clean.Roll_No && clean.Name) {
          map.set([clean.Session, clean.Class, clean.Section, clean.Roll_No].join('|'), clean);
        }
      });
      const merged = Array.from(map.values()).sort((a, b) => {
        const na = parseInt(a.Roll_No, 10), nb = parseInt(b.Roll_No, 10);
        if (!isNaN(na) && !isNaN(nb)) return na - nb;
        return String(a.Roll_No).localeCompare(String(b.Roll_No));
      });
      SmartDB.saveStudents(merged);
      if (queueSync) SmartDB.enqueue({ action: 'upsertStudents', students: list });
      return merged;
    },

    replaceSectionStudentsLocal: (sess, cls, sec, sectionList, queueSync = true) => {
      const others = SmartDB.getStudents().filter(s =>
        !(s.Session === sess && String(s.Class) === String(cls) && String(s.Section) === String(sec))
      );
      const cleaned = sectionList.map(s => ({
        Session: String(sess),
        Class: String(cls),
        Section: String(sec),
        Roll_No: String(s.Roll_No || '').trim(),
        Name: String(s.Name || '').trim(),
        Father_Name: String(s.Father_Name || '').trim(),
        Mother_Name: String(s.Mother_Name || '').trim(),
        Category: String(s.Category || '').trim(),
        Gender: String(s.Gender || '').trim(),
        Phone: String(s.Phone || '').trim()
      })).filter(s => s.Roll_No && s.Name);
      const merged = others.concat(cleaned).sort((a, b) => {
        const na = parseInt(a.Roll_No, 10), nb = parseInt(b.Roll_No, 10);
        if (!isNaN(na) && !isNaN(nb)) return na - nb;
        return String(a.Roll_No).localeCompare(String(b.Roll_No));
      });
      SmartDB.saveStudents(merged);
      if (queueSync) SmartDB.enqueue({ action: 'replaceSectionStudents', Session: sess, Class: cls, Section: sec, students: cleaned });
      return merged;
    },

    deleteStudentLocal: (sess, cls, sec, roll) => {
      const all = SmartDB.getStudents().filter(s =>
        !(s.Session === sess && s.Class === cls && s.Section === sec && String(s.Roll_No).trim() === String(roll).trim())
      );
      SmartDB.saveStudents(all);
      SmartDB.enqueue({ action: 'deleteStudent', Session: sess, Class: cls, Section: sec, Roll_No: roll });
    },

    saveAttendanceRecord: (rec) => {
      const all = SmartDB.getAttendance();
      const idx = all.findIndex(r => r.Date === rec.Date && r.Session === rec.Session && r.Class === rec.Class && r.Section === rec.Section);
      if (idx >= 0) all[idx] = rec; else all.push(rec);
      SmartDB.saveAttendanceList(all);
      SmartDB.enqueue({ action: 'saveAttendance', record: rec });
    },

    addStarRecord: (star) => {
      const all = SmartDB.getStars();
      all.push(star);
      SmartDB.saveStars(all);
      SmartDB.enqueue({ action: 'addStar', star: star });
    },

    addNoteRecord: (note) => {
      const all = SmartDB.getNotes();
      all.unshift(note);
      SmartDB.saveNotes(all);
      SmartDB.enqueue({ action: 'addNote', note: note });
    },

    deleteNoteRecord: (id) => {
      const all = SmartDB.getNotes().filter(n => String(n.ID) !== String(id));
      SmartDB.saveNotes(all);
      SmartDB.enqueue({ action: 'deleteNote', ID: id });
    },

    updateSyncBadge: () => {
      const pill = document.getElementById('syncStatusPill');
      if (!pill) return;
      const url = SmartDB.getUrl();
      const qLen = SmartDB.getQueue().length;
      if (!url) {
        pill.className = 'sync-pill offline';
        pill.textContent = '📱 Local Only';
      } else if (qLen > 0) {
        pill.className = 'sync-pill pending';
        pill.textContent = `⏳ Sync (${qLen})`;
      } else {
        pill.className = 'sync-pill';
        pill.textContent = '☁️ Synced';
      }
    },

    pushQueue: async (silent = false) => {
      const url = SmartDB.getUrl();
      const q = SmartDB.getQueue();
      if (!url) { if (!silent) alert('पहले Admin Panel में Google Apps Script URL सेव करें।'); return false; }
      if (q.length === 0) { if (!silent) alert('✅ सारा डेटा पहले से Google Sheets में Sync है!'); return true; }
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'syncBatch', items: q })
        });
        const data = await res.json();
        if (data && data.ok) {
          SmartDB.setQueue([]);
          if (!silent) alert(`✅ ${q.length} अपडेट्स Google Sheets में सेव हो गए!`);
          return true;
        }
        throw new Error(data.error || 'Sync failed');
      } catch (err) {
        SmartDB.updateSyncBadge();
        if (!silent) alert('⚠️ अभी Sync नहीं हो सका (डेटा फोन में सुरक्षित है): ' + err.message);
        return false;
      }
    },

    pullFromCloud: async (silent = false) => {
      const url = SmartDB.getUrl();
      if (!url) { if (!silent) alert('पहले Admin Panel में Google Apps Script Web App URL सेव करें।'); return false; }
      try {
        // Push pending offline writes first so nothing gets overwritten
        if (SmartDB.getQueue().length > 0) await SmartDB.pushQueue(true);
        const res = await fetch(url + '?action=getAll&t=' + Date.now());
        const data = await res.json();
        if (!data || !data.ok) throw new Error((data && data.error) || 'Invalid sheet response');
        if (data.config && data.config.sections) localStorage.setItem('sc_school_config', JSON.stringify(data.config));
        if (Array.isArray(data.students)) SmartDB.saveStudents(data.students);
        if (Array.isArray(data.attendance)) SmartDB.saveAttendanceList(data.attendance);
        if (Array.isArray(data.stars)) SmartDB.saveStars(data.stars);
        if (Array.isArray(data.notes)) SmartDB.saveNotes(data.notes);
        SmartDB.updateSyncBadge();
        if (typeof window.onCloudPulled === 'function') window.onCloudPulled();
        if (IS_CHAPTER) {
          const dr = document.getElementById('starDrawer');
          if (dr && dr.classList.contains('open')) { initDrawerDropdowns(); renderStarDrawer(); }
        }
        if (!silent) alert(`✅ Google Sheets से ताज़ा डेटा आ गया!\n👨‍🎓 Students: ${(data.students||[]).length}\n⭐ Stars: ${(data.stars||[]).length}`);
        return true;
      } catch (err) {
        if (!silent) alert('❌ Google Sheet से कनेक्ट नहीं हो सका: ' + err.message);
        return false;
      }
    }
  };
  window.SmartDB = SmartDB;

  window.addEventListener('online', () => {
    if (SmartDB.getUrl() && SmartDB.getQueue().length > 0) SmartDB.pushQueue(true);
  });

  // ====== GLOBAL PERSISTENT AUTH ======
  function getPin() { return localStorage.getItem('sc_admin_pin') || DEFAULT_PIN; }
  function isAdminLogged() { return localStorage.getItem('sc_admin_logged') === '1'; }
  function setAdminLogged(val) { localStorage.setItem('sc_admin_logged', val ? '1' : '0'); }
  window.isAdminLogged = isAdminLogged;

  // ====== 1. THEME (DAY / NIGHT) ======
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sc_theme', theme);
    const btn = document.getElementById('themeBtn');
    if (btn) btn.textContent = theme === 'light' ? '🌙 Night' : '☀️ Day';
  }
  window.toggleTheme = function () {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  };
  applyTheme(localStorage.getItem('sc_theme') || 'dark');

  // ====== 2. FONT SIZE PERCENTAGE SCALER ======
  let fontPct = parseInt(localStorage.getItem('sc_font_pct') || '100', 10);
  function applyFontPct(pct) {
    fontPct = Math.max(70, Math.min(160, pct));
    document.documentElement.style.fontSize = (16 * fontPct / 100) + 'px';
    localStorage.setItem('sc_font_pct', String(fontPct));
    const el = document.getElementById('fontPctLbl');
    if (el) el.textContent = fontPct + '%';
  }
  window.changeFontPct = function (delta) { applyFontPct(fontPct + delta); };
  window.resetFontPct = function () { applyFontPct(100); };
  applyFontPct(fontPct);

  // ====== 3. INJECT SHARED MODALS, SHABASH BANNER & LIVE STAR DRAWER ======
  function injectSharedUI() {
    if (!document.getElementById('laserCanvas')) {
      const lc = document.createElement('canvas');
      lc.id = 'laserCanvas';
      document.body.prepend(lc);
    }
    const shell = document.createElement('div');
    shell.innerHTML = `
      <!-- 2-SECOND GOLDEN SHABASH TV BANNER -->
      <div class="shabash-banner" id="shabashBanner">⭐ शाबाश!</div>

      <!-- ADMIN LOGIN MODAL (ZERO PIN HINTS) -->
      <div class="modal-bg" id="pinModal">
        <div class="modal" style="text-align:center;">
          <h3>🔐 Admin Login</h3>
          <p class="sub">एडमिन मोड खोलने के लिए अपना PIN दर्ज करें</p>
          <input type="password" id="pinInput" class="m-input" style="text-align:center;font-size:1.3rem;letter-spacing:6px;" maxlength="8" placeholder="••••">
          <div id="pinErr" style="color:var(--coral);font-size:0.86rem;margin-bottom:10px;min-height:18px;"></div>
          <div class="btn-row" style="justify-content:center;">
            <button class="sbtn primary" onclick="checkPin()">Login</button>
            <button class="sbtn" onclick="closePinModal()">Cancel</button>
          </div>
        </div>
      </div>

      <!-- ADMIN CONTROL PANEL MODAL -->
      <div class="modal-bg" id="adminPanelModal">
        <div class="modal">
          <h3>👑 Admin Control Panel</h3>
          <p class="sub">क्लाउड सिंक, अटेंडेंस, लॉक, एडिट मोड और PIN नियंत्रण</p>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
            <a href="attendance.html" class="sbtn primary" style="text-align:center;text-decoration:none;">📋 Attendance, Students &amp; Stars Manager खोलें</a>
            ${IS_CHAPTER ? `
            <button class="sbtn success" onclick="unlockAllSlides();closeModal('adminPanelModal')">🔓 इस चैप्टर की सभी स्लाइड अनलॉक करें</button>
            <button class="sbtn amber" onclick="toggleInlineEdit();closeModal('adminPanelModal')">✏️ टेक्स्ट एडिट मोड चालू/बंद करें</button>
            <button class="sbtn" onclick="resetPageEdits()">↺ इस पेज के टेक्स्ट एडिट रीसेट करें</button>
            ` : ''}
            <button class="sbtn" onclick="exportAllBackup()">💾 पूरा डेटा बैकअप डाउनलोड करें (.json)</button>
            <label class="sbtn" style="text-align:center;cursor:pointer;">
              📂 बैकअप फाइल रीस्टोर करें (.json)
              <input type="file" accept=".json" style="display:none" onchange="importAllBackup(this)">
            </label>
          </div>

          <div style="border-top:1px solid var(--border);padding-top:10px;margin-bottom:12px;">
            <div class="m-label"><span>☁️ Google Sheets Apps Script URL</span></div>
            <input type="url" id="cloudUrlInp" class="m-input" placeholder="https://script.google.com/macros/s/.../exec">
            <div class="btn-row">
              <button class="sbtn success" style="flex:1" onclick="saveCloudUrlFromAdmin()">💾 Save URL</button>
              <button class="sbtn primary" style="flex:1" onclick="SmartDB.pullFromCloud(false)">🔄 Pull Sheet</button>
              <button class="sbtn amber" style="flex:1" onclick="SmartDB.pushQueue(false)">☁️ Sync Now</button>
            </div>
          </div>

          <div style="border-top:1px solid var(--border);padding-top:10px;margin-bottom:12px;">
            <div class="m-label"><span>🔑 Admin PIN बदलें (Change PIN)</span></div>
            <input type="password" id="oldPinInp" class="m-input" placeholder="वर्तमान PIN (Current PIN)">
            <input type="password" id="newPinInp" class="m-input" placeholder="नया PIN (कम से कम 4 अंक)">
            <div id="pinChangeMsg" style="font-size:0.84rem;min-height:18px;margin-bottom:6px;"></div>
            <button class="sbtn primary" style="width:100%" onclick="changeAdminPin()">PIN अपडेट करें</button>
          </div>
          <div class="btn-row" style="justify-content:space-between;">
            <button class="sbtn danger" onclick="logoutAdmin()">🚪 Logout Admin</button>
            <button class="sbtn" onclick="closeModal('adminPanelModal')">बंद करें</button>
          </div>
        </div>
      </div>

      <!-- CARD FULLSCREEN SPOTLIGHT MODAL -->
      <div class="modal-bg" id="spotlightModal">
        <div class="spotlight-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap;border-bottom:1px solid var(--border);padding-bottom:8px;">
            <strong style="color:var(--yellow);font-size:1rem;">📺 TV Focus View</strong>
            <div class="btn-row">
              <button class="sbtn" onclick="changeFontPct(-10)">A-</button>
              <button class="sbtn" onclick="changeFontPct(10)">A+</button>
              <button class="sbtn amber" onclick="togglePen()">✏️ Pen / ✨ Laser</button>
              <button class="sbtn danger" onclick="closeModal('spotlightModal')">✖ Close</button>
            </div>
          </div>
          <div class="spotlight-body" id="spotlightBody"></div>
        </div>
      </div>

      <!-- TV PRIZE PODIUM MODAL -->
      <div class="modal-bg" id="podiumModal">
        <div class="spotlight-box" style="text-align:center;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;border-bottom:1px solid var(--border);padding-bottom:8px;">
            <strong id="podiumTitle" style="color:var(--yellow);font-size:1.15rem;">🏆 Top Star Winners</strong>
            <button class="sbtn danger" onclick="closeModal('podiumModal')">✖ Close</button>
          </div>
          <div id="podiumContent"></div>
        </div>
      </div>

      <!-- IMAGE / ANIMATION FULLSCREEN LIGHTBOX -->
      <div class="modal-bg" id="lightboxModal" style="padding:8px;">
        <div class="lightbox-wrap">
          <div class="lb-bar">
            <strong id="lbTitle" style="color:var(--yellow);font-size:0.95rem;">🖼️ Visual Note</strong>
            <div class="btn-row">
              <button class="sbtn" id="lbZoomOut" onclick="lbZoom(-0.2)">➖ Zoom</button>
              <button class="sbtn" id="lbZoomIn" onclick="lbZoom(0.2)">➕ Zoom</button>
              <button class="sbtn amber" onclick="togglePen()">✏️ Pen / ✨ Laser</button>
              <button class="sbtn primary" onclick="toggleFS()">⛶ Fullscreen</button>
              <button class="sbtn danger" onclick="closeLightbox()">✖ Close</button>
            </div>
          </div>
          <div class="lb-stage" id="lbStage"></div>
        </div>
      </div>

      <!-- ADD CUSTOM QUESTION & SOLUTION MODAL -->
      <div class="modal-bg" id="addQaModal">
        <div class="modal wide">
          <h3>➕ नया प्रश्न व हल जोड़ें (Add Question &amp; Solution)</h3>
          <p class="sub">हिंदी और अंग्रेजी दोनों में प्रश्न व उत्तर जोड़ें (या Auto-Translate बटन दबाएं)</p>
          <input type="hidden" id="qaTargetId">
          <input type="hidden" id="qaIsNum">
          <div class="m-label"><span>टैग / श्रेणी (Tag)</span></div>
          <input type="text" id="qaTagInp" class="m-input" placeholder="उदा: Extra Board Q / NCERT">
          <div class="m-label"><span>प्रश्न — हिंदी में *</span></div>
          <textarea id="qaQHi" class="m-textarea" placeholder="यहाँ हिंदी में प्रश्न लिखें..."></textarea>
          <div class="m-label"><span>Question — English</span><button type="button" class="en-pill-btn" onclick="autoTranslateField('qaQHi','qaQEn')">🌐 Auto-Translate Hi→En</button></div>
          <textarea id="qaQEn" class="m-textarea" placeholder="English question..."></textarea>
          <div class="m-label"><span>हल / उत्तर — हिंदी में *</span></div>
          <textarea id="qaSHi" class="m-textarea" placeholder="यहाँ हिंदी में पूरा हल लिखें..."></textarea>
          <div class="m-label"><span>Solution — English</span><button type="button" class="en-pill-btn" onclick="autoTranslateField('qaSHi','qaSEn')">🌐 Auto-Translate Hi→En</button></div>
          <textarea id="qaSEn" class="m-textarea" placeholder="English solution..."></textarea>
          <div class="btn-row" style="justify-content:flex-end;margin-top:6px;">
            <button class="sbtn" onclick="closeModal('addQaModal')">Cancel</button>
            <button class="sbtn success" onclick="saveNewQa()">💾 प्रश्न सेव करें</button>
          </div>
        </div>
      </div>

      <!-- ADD ANIMATION MODAL -->
      <div class="modal-bg" id="addAnimModal">
        <div class="modal">
          <h3>🎬 Animation / Simulation जोड़ें</h3>
          <p class="sub">PhET Simulation, GIF इमेज या HTML एनीमेशन का लिंक पेस्ट करें</p>
          <input type="hidden" id="animSlideIdx">
          <div class="m-label"><span>शीर्षक (Title)</span></div>
          <input type="text" id="animTitleInp" class="m-input" placeholder="उदा: PhET Energy Skate Park">
          <div class="m-label"><span>लिंक / URL</span></div>
          <input type="url" id="animUrlInp" class="m-input" placeholder="https://phet.colorado.edu/...">
          <div class="btn-row" style="justify-content:flex-end;">
            <button class="sbtn" onclick="closeModal('addAnimModal')">Cancel</button>
            <button class="sbtn primary" onclick="saveNewAnim()">💾 जोड़ें</button>
          </div>
        </div>
      </div>

      <!-- FLOATING PiP IMAGE OVERLAY -->
      <div class="pip-box" id="pipBox">
        <div class="pip-head">
          <span>📌 Pinned Visual Note</span>
          <div style="display:flex;gap:4px;">
            <button class="en-pill-btn" onclick="openPipFull()">⛶</button>
            <button class="en-pill-btn" style="border-color:var(--coral);color:var(--coral);" onclick="closePip()">✖</button>
          </div>
        </div>
        <img id="pipImg" src="" alt="Pinned note">
      </div>
    `;
    document.body.appendChild(shell);

    // Inject Live Class Star Drawer ONLY on Chapter Pages
    if (IS_CHAPTER) {
      const sdWrap = document.createElement('div');
      sdWrap.innerHTML = `
        <button class="star-fab" onclick="toggleStarDrawer(true)" title="Live Class Stars & Random Picker">⭐ Stars</button>
        <div class="star-drawer-backdrop" id="sdBackdrop" onclick="toggleStarDrawer(false)"></div>
        <aside class="star-drawer" id="starDrawer">
          <div class="sd-head">
            <h3>⭐ Live Class Stars</h3>
            <div style="display:flex;gap:5px;align-items:center;">
              <button class="tbtn" id="sdMuteBtn" onclick="toggleStarSound()" title="Mute/Unmute Chime">🔊</button>
              <button class="tbtn" onclick="SmartDB.pullFromCloud(false)" title="Refresh from Google Sheet">🔄</button>
              <button class="tbtn" onclick="toggleStarDrawer(false)">✖</button>
            </div>
          </div>
          <div class="sd-filters">
            <div class="sd-sel-row">
              <select class="sd-sel" id="sdSession" onchange="renderStarDrawer()"></select>
              <select class="sd-sel" id="sdClass" onchange="populateDrawerSections();renderStarDrawer()"></select>
              <select class="sd-sel" id="sdSection" onchange="renderStarDrawer()"></select>
            </div>
            <div class="btn-row" style="justify-content:space-between;">
              <button class="sbtn primary" style="flex:1" onclick="pickRandomStudent()">🎲 Random Pick</button>
              <button class="sbtn amber" style="flex:1" onclick="openDrawerPodium()">🏆 TV Podium</button>
            </div>
            <input type="text" id="sdSearch" class="m-input" style="margin-bottom:0;padding:6px 10px;font-size:0.84rem;" placeholder="🔍 नाम या रोल नंबर खोजें..." oninput="renderStarDrawer()">
          </div>
          <div class="sd-tabs">
            <button class="sd-tab active" id="sdTabGive" onclick="setDrawerTab('give')">⭐ Star दें (Live)</button>
            <button class="sd-tab" id="sdTabBoard" onclick="setDrawerTab('board')">🏆 Toppers</button>
          </div>
          <div class="sd-list" id="sdList"></div>
        </aside>
      `;
      document.body.appendChild(sdWrap);
    }

    // Upgrade Pen Bar
    const penBar = document.getElementById('penBar');
    if (penBar) {
      penBar.innerHTML = `
        <button class="tbtn active" id="modePenBtn" onclick="setDrawMode('pen')">✏️ Pen</button>
        <button class="tbtn" id="modeLaserBtn" onclick="setDrawMode('laser')">✨ Laser</button>
        <div class="color-dot selected" style="background:#facc15" onclick="setPenColor('#facc15', this)"></div>
        <div class="color-dot" style="background:#38bdf8" onclick="setPenColor('#38bdf8', this)"></div>
        <div class="color-dot" style="background:#fb7185" onclick="setPenColor('#fb7185', this)"></div>
        <div class="color-dot" style="background:#34d399" onclick="setPenColor('#34d399', this)"></div>
        <button class="tbtn" onclick="clearDrawing()">🧹</button>
        <button class="tbtn" onclick="togglePen()">✖</button>
      `;
    }

    document.getElementById('pinInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') checkPin();
    });
  }

  // ====== 3B. LIVE CLASS STAR DRAWER LOGIC ======
  let sdTab = 'give';
  let sdMute = localStorage.getItem('sc_star_mute') === '1';
  let sdBoardMode = 'chapter'; // 'chapter' or 'session'
  let lastPickedRoll = null;

  window.playCelebrateChime = function () {
    if (sdMute) return;
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'triangle'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.14, ac.currentTime + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + i * 0.08 + 0.25);
        o.connect(g); g.connect(ac.destination);
        o.start(ac.currentTime + i * 0.08);
        o.stop(ac.currentTime + i * 0.08 + 0.26);
      });
    } catch (e) {}
  };

  let shabashTimer = null;
  window.showShabashBanner = function (title, sub) {
    const el = document.getElementById('shabashBanner');
    if (!el) return;
    el.innerHTML = `${title}${sub ? `<small>${sub}</small>` : ''}`;
    el.classList.add('show');
    clearTimeout(shabashTimer);
    shabashTimer = setTimeout(() => el.classList.remove('show'), 2200);
  };

  window.toggleStarSound = function () {
    sdMute = !sdMute;
    localStorage.setItem('sc_star_mute', sdMute ? '1' : '0');
    const b = document.getElementById('sdMuteBtn');
    if (b) b.textContent = sdMute ? '🔇' : '🔊';
  };

  function initDrawerDropdowns() {
    if (!IS_CHAPTER) return;
    const cfg = SmartDB.getConfig();
    const sSel = document.getElementById('sdSession');
    const cSel = document.getElementById('sdClass');
    if (!sSel || !cSel) return;
    sSel.innerHTML = (cfg.sessions || ['2026-27']).map(s => `<option value="${s}">${s}</option>`).join('');
    sSel.value = localStorage.getItem('sc_last_sess') || cfg.activeSession || '2026-27';

    const classes = Object.keys(cfg.sections || { '9': ['A', 'B', 'C'] });
    cSel.innerHTML = classes.map(c => `<option value="${c}">Class ${c}</option>`).join('');
    cSel.value = localStorage.getItem('sc_last_cls') || '9';
    populateDrawerSections();
    const mb = document.getElementById('sdMuteBtn');
    if (mb) mb.textContent = sdMute ? '🔇' : '🔊';
  }

  window.populateDrawerSections = function () {
    const cfg = SmartDB.getConfig();
    const cls = document.getElementById('sdClass').value;
    const secs = (cfg.sections && cfg.sections[cls]) ? cfg.sections[cls] : ['A'];
    const secSel = document.getElementById('sdSection');
    secSel.innerHTML = secs.map(s => `<option value="${s}">Sec ${s}</option>`).join('');
    const savedSec = localStorage.getItem('sc_last_sec');
    if (savedSec && secs.includes(savedSec)) secSel.value = savedSec;
  };

  window.toggleStarDrawer = function (open) {
    const dr = document.getElementById('starDrawer');
    const bd = document.getElementById('sdBackdrop');
    if (!dr || !bd) return;
    if (open) {
      initDrawerDropdowns();
      renderStarDrawer();
      dr.classList.add('open');
      bd.classList.add('show');
    } else {
      dr.classList.remove('open');
      bd.classList.remove('show');
    }
  };

  window.setDrawerTab = function (tab) {
    sdTab = tab;
    document.getElementById('sdTabGive').classList.toggle('active', tab === 'give');
    document.getElementById('sdTabBoard').classList.toggle('active', tab === 'board');
    renderStarDrawer();
  };

  function getDrawerStarTotals(sess, cls, sec, chapter) {
    const chMap = {}, sessMap = {};
    SmartDB.getStars().forEach(st => {
      if (st.Session === sess && String(st.Class) === String(cls) && String(st.Section) === String(sec)) {
        const r = String(st.Roll_No).trim();
        const pts = Number(st.Stars) || 1;
        sessMap[r] = (sessMap[r] || 0) + pts;
        if (st.Chapter === chapter) chMap[r] = (chMap[r] || 0) + pts;
      }
    });
    return { chMap, sessMap };
  }

  window.renderStarDrawer = function () {
    const listEl = document.getElementById('sdList');
    if (!listEl) return;
    const sess = document.getElementById('sdSession').value;
    const cls = document.getElementById('sdClass').value;
    const sec = document.getElementById('sdSection').value;
    localStorage.setItem('sc_last_sess', sess);
    localStorage.setItem('sc_last_cls', cls);
    localStorage.setItem('sc_last_sec', sec);

    const chapter = detectChapterName();
    const q = (document.getElementById('sdSearch').value || '').toLowerCase().trim();
    const students = SmartDB.getStudents().filter(s =>
      s.Session === sess && String(s.Class) === String(cls) && String(s.Section) === String(sec)
    );
    const { chMap, sessMap } = getDrawerStarTotals(sess, cls, sec, chapter);

    if (students.length === 0) {
      listEl.innerHTML = `<div style="text-align:center;padding:24px 10px;color:var(--muted);font-size:0.9rem;">
        <strong>Class ${cls}-${sec} (${sess})</strong> में अभी कोई छात्र नहीं जुड़ा है।<br><br>
        <a href="attendance.html" class="sbtn primary" style="text-decoration:none;display:inline-block;">➕ Students जोड़ें</a>
      </div>`;
      return;
    }

    if (sdTab === 'give') {
      const filtered = students.filter(s =>
        !q || s.Name.toLowerCase().includes(q) || String(s.Roll_No).toLowerCase().includes(q)
      );
      listEl.innerHTML = filtered.map(s => {
        const r = String(s.Roll_No).trim();
        const cPts = chMap[r] || 0, sPts = sessMap[r] || 0;
        const glow = (lastPickedRoll === r) ? ' picked-glow' : '';
        return `<div class="sd-student-row${glow}">
          <div class="sd-st-info">
            <div class="sd-st-name">Roll ${r}. ${s.Name}</div>
            <div class="sd-st-meta">📘 चैप्टर: <strong style="color:var(--yellow)">${cPts}⭐</strong> &nbsp;|&nbsp; 🏆 सेशन: <strong style="color:var(--cyan)">${sPts}⭐</strong></div>
          </div>
          <div class="sd-st-btns">
            <button class="star-add-btn" onclick="giveLiveStar('${r}', '${s.Name.replace(/'/g, "\\'")}', 1)">+1⭐</button>
            <button class="star-add-btn two" onclick="giveLiveStar('${r}', '${s.Name.replace(/'/g, "\\'")}', 2)">+2⭐</button>
          </div>
        </div>`;
      }).join('');
    } else {
      // Toppers Leaderboard (Chapter vs Session toggle)
      const ranked = students.map(s => {
        const r = String(s.Roll_No).trim();
        return { roll: r, name: s.Name, ch: chMap[r] || 0, sess: sessMap[r] || 0 };
      }).sort((a, b) => (sdBoardMode === 'chapter' ? (b.ch - a.ch) : (b.sess - a.sess)));

      listEl.innerHTML = `
        <div class="btn-row" style="margin-bottom:6px;">
          <button class="sbtn ${sdBoardMode==='chapter'?'primary':''}" style="flex:1" onclick="sdBoardMode='chapter';renderStarDrawer()">📘 इस चैप्टर के टॉपर</button>
          <button class="sbtn ${sdBoardMode==='session'?'primary':''}" style="flex:1" onclick="sdBoardMode='session';renderStarDrawer()">🏆 पूरे सेशन के टॉपर</button>
        </div>
        ${ranked.map((st, idx) => {
          const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${idx + 1}`));
          const pts = sdBoardMode === 'chapter' ? st.ch : st.sess;
          return `<div class="sd-student-row">
            <div class="sd-st-info">
              <div class="sd-st-name">${medal} ${st.name} <small style="color:var(--muted)">(Roll ${st.roll})</small></div>
              <div class="sd-st-meta">चैप्टर: ${st.ch}⭐ | कुल सेशन: ${st.sess}⭐</div>
            </div>
            <strong style="color:var(--yellow);font-size:1.1rem;">${pts} ⭐</strong>
          </div>`;
        }).join('')}
      `;
    }
  };

  window.giveLiveStar = function (roll, name, pts) {
    const sess = document.getElementById('sdSession').value;
    const cls = document.getElementById('sdClass').value;
    const sec = document.getElementById('sdSection').value;
    const chapter = detectChapterName();
    const today = new Date().toISOString().slice(0, 10);
    SmartDB.addStarRecord({
      ID: 'ST' + Date.now() + Math.floor(Math.random() * 99),
      Timestamp: new Date().toLocaleString('en-IN'),
      Date: today,
      Session: sess, Class: cls, Section: sec,
      Roll_No: roll, Student_Name: name,
      Chapter: chapter, Stars: pts, Reason: 'Live Class Answer'
    });
    playCelebrateChime();
    showShabashBanner(`⭐ शाबाश! ${name} (Roll ${roll}) +${pts} Star!`, `${chapter} • Class ${cls}-${sec}`);
    renderStarDrawer();
  };

  window.pickRandomStudent = function () {
    const sess = document.getElementById('sdSession').value;
    const cls = document.getElementById('sdClass').value;
    const sec = document.getElementById('sdSection').value;
    let pool = SmartDB.getStudents().filter(s =>
      s.Session === sess && String(s.Class) === String(cls) && String(s.Section) === String(sec)
    );
    if (pool.length === 0) return alert('इस सेक्शन में कोई छात्र नहीं जुड़ा है।');

    // Filter out today's Absent students if attendance is already marked
    const today = new Date().toISOString().slice(0, 10);
    const att = SmartDB.getAttendance().find(a =>
      a.Date === today && a.Session === sess && String(a.Class) === String(cls) && String(a.Section) === String(sec)
    );
    let presentOnlyNote = 'पूरी क्लास से चुना गया';
    if (att) {
      const absSet = new Set(String(att.Absent_Rolls || '').split(',').map(x => x.trim()).filter(Boolean));
      const presentPool = pool.filter(s => !absSet.has(String(s.Roll_No).trim()));
      if (presentPool.length > 0) {
        pool = presentPool;
        presentOnlyNote = 'आज Present छात्रों में से चुना गया';
      }
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    lastPickedRoll = String(chosen.Roll_No).trim();
    playCelebrateChime();
    showShabashBanner(`🎲 अगला सवाल: ${chosen.Name} (Roll ${chosen.Roll_No})!`, presentOnlyNote);
    setDrawerTab('give');
  };

  window.openDrawerPodium = function () {
    const sess = document.getElementById('sdSession').value;
    const cls = document.getElementById('sdClass').value;
    const sec = document.getElementById('sdSection').value;
    const chapter = detectChapterName();
    const students = SmartDB.getStudents().filter(s =>
      s.Session === sess && String(s.Class) === String(cls) && String(s.Section) === String(sec)
    );
    const { chMap, sessMap } = getDrawerStarTotals(sess, cls, sec, chapter);
    const chTop = students.map(s => ({ roll: s.Roll_No, name: s.Name, pts: chMap[String(s.Roll_No).trim()] || 0 })).sort((a, b) => b.pts - a.pts).slice(0, 3);
    const sTop = students.map(s => ({ roll: s.Roll_No, name: s.Name, pts: sessMap[String(s.Roll_No).trim()] || 0 })).sort((a, b) => b.pts - a.pts).slice(0, 3);

    const renderCards = (arr) => arr.map((st, i) => `
      <div class="podium-card rank-${i + 1}">
        <div class="podium-medal">${i === 0 ? '🥇' : (i === 1 ? '🥈' : '🥉')}</div>
        <div class="podium-name">${st.name}</div>
        <div style="color:var(--muted);font-size:0.86rem;">Roll ${st.roll}</div>
        <div class="podium-score">${st.pts} ⭐</div>
      </div>`).join('');

    document.getElementById('podiumTitle').textContent = `🏆 Prize Winners — Class ${cls}-${sec} (${sess})`;
    document.getElementById('podiumContent').innerHTML = `
      <h4 style="color:var(--cyan);margin-bottom:6px;">📘 इस चैप्टर के टॉपर्स (${chapter})</h4>
      <div class="podium-grid">${renderCards(chTop)}</div>
      <h4 style="color:var(--green);margin:18px 0 6px;">🌟 पूरे सेशन के ओवरऑल टॉपर्स (${sess})</h4>
      <div class="podium-grid">${renderCards(sTop)}</div>
    `;
    toggleStarDrawer(false);
    document.getElementById('podiumModal').classList.add('show');
    playCelebrateChime();
  };

  window.closeModal = function (id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('show');
  };

  window.saveCloudUrlFromAdmin = function () {
    const u = document.getElementById('cloudUrlInp').value.trim();
    SmartDB.setUrl(u);
    SmartDB.updateSyncBadge();
    alert(u ? '✅ Cloud URL सेव हो गया! अब "🔄 Pull Sheet" दबाकर टेस्ट करें।' : 'Cloud URL हटाया गया (Local Only mode)।');
  };

  // ====== 4. ADMIN AUTH & HEADER SYNC ======
  function updateAdminUI() {
    const logged = isAdminLogged();
    document.body.classList.toggle('admin-mode', logged);
    const tb = document.getElementById('teacherBtn');
    if (tb) {
      tb.classList.toggle('teacher-on', logged);
      tb.textContent = logged ? '⚙️ Admin' : '🔐 Admin';
    }
    const eb = document.getElementById('inlineEditBtn');
    if (eb) eb.style.display = logged ? 'inline-block' : 'none';
    if (!logged && editModeActive) toggleInlineEdit(false);
    if (IS_CHAPTER) renderSlides();
    SmartDB.updateSyncBadge();
    if (typeof window.onAdminStateChange === 'function') window.onAdminStateChange(logged);
  }

  window.openTeacherModal = function () {
    if (isAdminLogged()) {
      document.getElementById('pinChangeMsg').textContent = '';
      document.getElementById('oldPinInp').value = '';
      document.getElementById('newPinInp').value = '';
      const cu = document.getElementById('cloudUrlInp');
      if (cu) cu.value = SmartDB.getUrl();
      document.getElementById('adminPanelModal').classList.add('show');
      return;
    }
    document.getElementById('pinInput').value = '';
    document.getElementById('pinErr').textContent = '';
    document.getElementById('pinModal').classList.add('show');
    setTimeout(() => document.getElementById('pinInput').focus(), 100);
  };
  window.closePinModal = function () { closeModal('pinModal'); };

  window.checkPin = function () {
    const val = document.getElementById('pinInput').value.trim();
    if (val === getPin()) {
      setAdminLogged(true);
      closePinModal();
      updateAdminUI();
    } else {
      document.getElementById('pinErr').textContent = '❌ गलत PIN! कृपया सही एडमिन PIN डालें।';
    }
  };

  window.logoutAdmin = function () {
    setAdminLogged(false);
    closeModal('adminPanelModal');
    updateAdminUI();
  };

  window.changeAdminPin = function () {
    const oldP = document.getElementById('oldPinInp').value.trim();
    const newP = document.getElementById('newPinInp').value.trim();
    const msg = document.getElementById('pinChangeMsg');
    if (oldP !== getPin()) { msg.style.color = 'var(--coral)'; msg.textContent = '❌ वर्तमान PIN गलत है।'; return; }
    if (newP.length < 4) { msg.style.color = 'var(--coral)'; msg.textContent = '❌ नया PIN कम से कम 4 अंकों का होना चाहिए।'; return; }
    localStorage.setItem('sc_admin_pin', newP);
    msg.style.color = 'var(--green)';
    msg.textContent = '✅ Admin PIN सफलतापूर्वक बदल दिया गया!';
    document.getElementById('oldPinInp').value = '';
    document.getElementById('newPinInp').value = '';
  };

  // ====== 5. FULLSCREEN ======
  window.toggleFS = function () {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen().catch(() => {});
  };

  // ====== 6. BOARD PEN + VANISHING LASER HIGHLIGHTER ======
  let penActive = false, drawMode = 'pen', isDrawing = false, penColor = '#facc15';
  let laserSegments = [];

  function initDrawingCanvases() {
    const dc = document.getElementById('drawCanvas');
    const lc = document.getElementById('laserCanvas');
    if (!dc || !lc) return;
    const dctx = dc.getContext('2d');
    const lctx = lc.getContext('2d');
    function resize() { dc.width = lc.width = window.innerWidth; dc.height = lc.height = window.innerHeight; }
    resize();
    window.addEventListener('resize', resize);

    let lastX = 0, lastY = 0;
    dc.addEventListener('pointerdown', (e) => {
      if (!penActive) return;
      isDrawing = true; lastX = e.clientX; lastY = e.clientY;
      if (drawMode === 'pen') { dctx.beginPath(); dctx.moveTo(lastX, lastY); }
    });
    dc.addEventListener('pointermove', (e) => {
      if (!penActive || !isDrawing) return;
      if (drawMode === 'pen') {
        dctx.strokeStyle = penColor; dctx.lineWidth = 4; dctx.lineCap = 'round'; dctx.lineJoin = 'round';
        dctx.lineTo(e.clientX, e.clientY); dctx.stroke();
      } else {
        laserSegments.push({ x1: lastX, y1: lastY, x2: e.clientX, y2: e.clientY, color: penColor, born: performance.now() });
      }
      lastX = e.clientX; lastY = e.clientY;
    });
    window.addEventListener('pointerup', () => { isDrawing = false; });

    function tickLaser(now) {
      if (laserSegments.length > 0) {
        lctx.clearRect(0, 0, lc.width, lc.height);
        const LIFE = 1700;
        laserSegments = laserSegments.filter(s => (now - s.born) < LIFE);
        laserSegments.forEach(s => {
          const alpha = Math.max(0, 1 - (now - s.born) / LIFE);
          lctx.save();
          lctx.globalAlpha = alpha * 0.85;
          lctx.strokeStyle = s.color; lctx.shadowColor = s.color; lctx.shadowBlur = 12;
          lctx.lineWidth = 10; lctx.lineCap = 'round';
          lctx.beginPath(); lctx.moveTo(s.x1, s.y1); lctx.lineTo(s.x2, s.y2); lctx.stroke();
          lctx.restore();
        });
      }
      requestAnimationFrame(tickLaser);
    }
    requestAnimationFrame(tickLaser);
    window.clearDrawing = function () { dctx.clearRect(0, 0, dc.width, dc.height); lctx.clearRect(0, 0, lc.width, lc.height); laserSegments = []; };
  }

  window.togglePen = function () {
    penActive = !penActive;
    const pb = document.getElementById('penBtn'); if (pb) pb.classList.toggle('active', penActive);
    const bar = document.getElementById('penBar'); if (bar) bar.classList.toggle('show', penActive);
    const dc = document.getElementById('drawCanvas'); if (dc) dc.classList.toggle('drawing', penActive);
  };
  window.setDrawMode = function (m) {
    drawMode = m;
    document.getElementById('modePenBtn').classList.toggle('active', m === 'pen');
    document.getElementById('modeLaserBtn').classList.toggle('active', m === 'laser');
  };
  window.setPenColor = function (c, el) {
    penColor = c;
    document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('selected'));
    if (el) el.classList.add('selected');
  };

  // ====== 7. INLINE ADMIN TEXT EDITING ======
  let editModeActive = false;
  function initEditableBlocks() {
    if (!IS_CHAPTER) return;
    const saved = safeParse('sc_edits_' + PAGE_ID, {});
    document.querySelectorAll('.box, .copy-box, .hw-box, .qa-q, .qa-sol').forEach((el, idx) => {
      const id = 'ed_' + idx;
      el.setAttribute('data-edit-id', id);
      if (saved[id]) el.innerHTML = saved[id];
    });
  }
  window.toggleInlineEdit = function (force) {
    if (!isAdminLogged() && force !== false) return;
    editModeActive = (typeof force === 'boolean') ? force : !editModeActive;
    document.body.classList.toggle('editing-active', editModeActive);
    const eb = document.getElementById('inlineEditBtn');
    if (eb) { eb.classList.toggle('edit-on', editModeActive); eb.textContent = editModeActive ? '💾 Save Edits' : '✏️ Edit Text'; }
    const targets = document.querySelectorAll('[data-edit-id]');
    if (editModeActive) targets.forEach(el => el.setAttribute('contenteditable', 'true'));
    else {
      const saved = safeParse('sc_edits_' + PAGE_ID, {});
      targets.forEach(el => { el.removeAttribute('contenteditable'); saved[el.getAttribute('data-edit-id')] = el.innerHTML; });
      localStorage.setItem('sc_edits_' + PAGE_ID, JSON.stringify(saved));
    }
  };
  window.resetPageEdits = function () {
    if (!confirm('क्या इस चैप्टर के सभी टेक्स्ट एडिट्स रीसेट करने हैं?')) return;
    localStorage.removeItem('sc_edits_' + PAGE_ID);
    location.reload();
  };

  // ====== 8. CARD SPOTLIGHT ZOOM ======
  function attachZoomButtons() {
    document.querySelectorAll('.box, .copy-box, .hw-box, .qa-card').forEach(card => {
      if (card.querySelector('.card-zoom-btn')) return;
      const btn = document.createElement('button');
      btn.className = 'card-zoom-btn'; btn.title = 'Fullscreen TV Zoom'; btn.textContent = '⛶';
      btn.onclick = (e) => {
        e.stopPropagation();
        const clone = card.cloneNode(true);
        const sol = clone.querySelector('.qa-sol'); if (sol) sol.classList.add('open');
        const zb = clone.querySelector('.card-zoom-btn'); if (zb) zb.remove();
        document.getElementById('spotlightBody').innerHTML = '';
        document.getElementById('spotlightBody').appendChild(clone);
        document.getElementById('spotlightModal').classList.add('show');
      };
      card.appendChild(btn);
    });
  }

  // ====== 9. VISUAL NOTES & ANIMATIONS GALLERY ======
  function getMediaStore() { return safeParse('sc_media_' + PAGE_ID, {}); }
  function saveMediaStore(data) {
    try { localStorage.setItem('sc_media_' + PAGE_ID, JSON.stringify(data)); return true; }
    catch (e) { alert('⚠️ ब्राउज़र स्टोरेज भर गया है।'); return false; }
  }
  function injectMediaStrips() {
    if (!IS_CHAPTER) return;
    document.querySelectorAll('.slide').forEach((slide, idx) => {
      const body = slide.querySelector('.slide-body');
      if (!body || body.querySelector('.media-strip')) return;
      const strip = document.createElement('div');
      strip.className = 'media-strip'; strip.id = 'mediaStrip_' + idx;
      strip.innerHTML = `
        <div class="media-head">
          <strong>🖼️ Visual Notes &amp; Animations (Tap to Fullscreen)</strong>
          <div class="btn-row">
            <label class="sbtn primary admin-only" style="cursor:pointer;">+ 📷 Image<input type="file" accept="image/*" multiple style="display:none" onchange="handleSlideImgUpload(${idx}, this)"></label>
            <button class="sbtn amber admin-only" onclick="openAddAnim(${idx})">+ 🎬 Animation</button>
          </div>
        </div>
        <div class="thumb-row" id="thumbRow_${idx}"></div>`;
      body.appendChild(strip);
      renderSlideMedia(idx);
    });
  }
  function renderSlideMedia(idx) {
    const store = getMediaStore(), list = store[idx] || [];
    const strip = document.getElementById('mediaStrip_' + idx), row = document.getElementById('thumbRow_' + idx);
    if (!strip || !row) return;
    strip.classList.toggle('empty-for-student', list.length === 0);
    row.innerHTML = '';
    if (list.length === 0) { row.innerHTML = '<span style="font-size:0.82rem;color:var(--muted);">अभी कोई विज़ुअल नोट इमेज नहीं जुड़ी है।</span>'; return; }
    list.forEach((item, mi) => {
      const card = document.createElement('div'); card.className = 'thumb-item';
      if (item.type === 'img') {
        card.innerHTML = `<img src="${item.src}" alt="${item.title || 'Note'}"><button class="thumb-del" onclick="event.stopPropagation();deleteMedia(${idx},${mi})">✕</button><button class="thumb-pip" onclick="event.stopPropagation();pinPip(${idx},${mi})">📌 PiP</button>`;
      } else {
        card.innerHTML = `<div class="anim-tile">🎬<br>${item.title || 'Animation'}</div><button class="thumb-del" onclick="event.stopPropagation();deleteMedia(${idx},${mi})">✕</button>`;
      }
      card.onclick = () => openLightbox(item);
      row.appendChild(card);
    });
  }
  window.handleSlideImgUpload = function (idx, input) {
    Array.from(input.files || []).forEach(file => {
      const r = new FileReader();
      r.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const maxW = 1280; let w = img.width, h = img.height;
          if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
          const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          const store = getMediaStore(); if (!store[idx]) store[idx] = [];
          store[idx].push({ type: 'img', src: cv.toDataURL('image/jpeg', 0.78), title: file.name });
          if (saveMediaStore(store)) renderSlideMedia(idx);
        };
        img.src = ev.target.result;
      };
      r.readAsDataURL(file);
    });
    input.value = '';
  };
  window.openAddAnim = function (idx) {
    document.getElementById('animSlideIdx').value = idx;
    document.getElementById('animTitleInp').value = '';
    document.getElementById('animUrlInp').value = '';
    document.getElementById('addAnimModal').classList.add('show');
  };
  window.saveNewAnim = function () {
    const idx = +document.getElementById('animSlideIdx').value;
    const title = document.getElementById('animTitleInp').value.trim() || 'Live Animation';
    const url = document.getElementById('animUrlInp').value.trim();
    if (!url) return alert('कृपया सही लिंक डालें।');
    const isImg = /\.(gif|png|jpg|jpeg|webp)(\?|$)/i.test(url);
    const store = getMediaStore(); if (!store[idx]) store[idx] = [];
    store[idx].push({ type: isImg ? 'img' : 'iframe', src: url, title });
    if (saveMediaStore(store)) { renderSlideMedia(idx); closeModal('addAnimModal'); }
  };
  window.deleteMedia = function (idx, mi) {
    if (!confirm('क्या इस विज़ुअल नोट को हटाना है?')) return;
    const store = getMediaStore(); if (store[idx]) store[idx].splice(mi, 1);
    saveMediaStore(store); renderSlideMedia(idx);
  };
  let curLbZoom = 1, curPipItem = null;
  function openLightbox(item) {
    curLbZoom = 1;
    document.getElementById('lbTitle').textContent = (item.type === 'img' ? '🖼️ ' : '🎬 ') + (item.title || 'Visual Note');
    const st = document.getElementById('lbStage'), zi = document.getElementById('lbZoomIn'), zo = document.getElementById('lbZoomOut');
    if (item.type === 'img') { st.innerHTML = `<img id="lbImg" src="${item.src}" alt="Note">`; zi.style.display = zo.style.display = 'inline-block'; }
    else { st.innerHTML = `<iframe src="${item.src}" allowfullscreen></iframe>`; zi.style.display = zo.style.display = 'none'; }
    document.getElementById('lightboxModal').classList.add('show');
  }
  window.lbZoom = function (d) { curLbZoom = Math.max(0.6, Math.min(2.8, curLbZoom + d)); const i = document.getElementById('lbImg'); if (i) i.style.transform = `scale(${curLbZoom})`; };
  window.closeLightbox = function () { document.getElementById('lbStage').innerHTML = ''; closeModal('lightboxModal'); };
  window.pinPip = function (idx, mi) { const s = getMediaStore(), it = s[idx] && s[idx][mi]; if (!it || it.type !== 'img') return; curPipItem = it; document.getElementById('pipImg').src = it.src; document.getElementById('pipBox').classList.add('show'); };
  window.openPipFull = function () { if (curPipItem) openLightbox(curPipItem); };
  window.closePip = function () { document.getElementById('pipBox').classList.remove('show'); };

  // ====== 10. BILINGUAL EN TOGGLE + CUSTOM Q&A ======
  window.toggleAllEnglish = function () {
    const on = document.body.classList.toggle('show-all-en');
    document.querySelectorAll('.global-en-btn').forEach(b => { b.textContent = on ? '🇮🇳 English छिपाएं' : '🌐 हिंदी + English'; b.classList.toggle('active', on); });
  };
  window.toggleCardEnglish = function (btn) {
    const host = btn.closest('.qa-card, .hw-box'); if (!host) return;
    btn.textContent = host.classList.toggle('show-en') ? 'EN ✓' : '🌐 EN';
  };
  window.toggleSol = function (btn) {
    const sol = btn.closest('.qa-card').querySelector('.qa-sol');
    btn.textContent = sol.classList.toggle('open') ? '🙈 हल छिपाएं' : '👁️ हल देखें';
  };
  window.toggleAllSols = function (id, show) {
    const wrap = document.getElementById(id); if (!wrap) return;
    wrap.querySelectorAll('.qa-card').forEach(c => {
      const sol = c.querySelector('.qa-sol'), b = c.querySelector('.sol-btn');
      if (sol) sol.classList.toggle('open', show);
      if (b) b.textContent = show ? '🙈 हल छिपाएं' : '👁️ हल देखें';
    });
  };
  window.openAddQaModal = function (targetId, isNum) {
    document.getElementById('qaTargetId').value = targetId;
    document.getElementById('qaIsNum').value = isNum ? '1' : '0';
    document.getElementById('qaTagInp').value = isNum ? 'Extra Numerical' : 'Extra NCERT Q&A';
    ['qaQHi', 'qaQEn', 'qaSHi', 'qaSEn'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('addQaModal').classList.add('show');
  };
  window.autoTranslateField = async function (srcId, dstId) {
    const src = document.getElementById(srcId).value.trim(), dst = document.getElementById(dstId);
    if (!src) return alert('पहले हिंदी टेक्स्ट लिखें।');
    dst.value = 'Translating...';
    try {
      const res = await fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(src) + '&langpair=hi|en');
      const data = await res.json();
      dst.value = (data && data.responseData && data.responseData.translatedText) || src;
    } catch (e) { dst.value = ''; alert('इंटरनेट उपलब्ध नहीं है।'); }
  };
  function getCustomQa() { return safeParse('sc_custom_qa_' + PAGE_ID, {}); }
  function renderCustomQa() {
    const store = getCustomQa();
    Object.keys(store).forEach(targetId => {
      const wrap = document.getElementById(targetId); if (!wrap) return;
      wrap.querySelectorAll('.custom-qa-item').forEach(n => n.remove());
      const baseCount = wrap.querySelectorAll('.qa-card').length;
      (store[targetId] || []).forEach((item, ci) => {
        const card = document.createElement('div');
        card.className = 'qa-card custom-qa-item' + (item.isNum ? ' num-type' : '');
        card.innerHTML = `<div class="qa-top"><div class="qa-q"><span class="qa-tag">${item.tag}</span><button class="en-pill-btn" onclick="toggleCardEnglish(this)">🌐 EN</button><button class="en-pill-btn admin-only" style="border-color:var(--coral);color:var(--coral);margin-left:4px;" onclick="deleteCustomQa('${targetId}',${ci})">🗑️</button><br><strong>Q${baseCount + ci + 1}.</strong> ${item.qHi}${item.qEn ? `<div class="en-block"><strong>EN:</strong> ${item.qEn}</div>` : ''}</div><button class="sbtn primary sol-btn" onclick="toggleSol(this)">👁️ हल देखें</button></div><div class="qa-sol">${item.sHi.replace(/\n/g, '<br>')}${item.sEn ? `<div class="en-block"><strong>English Solution:</strong><br>${item.sEn.replace(/\n/g, '<br>')}</div>` : ''}</div>`;
        wrap.appendChild(card);
      });
    });
    attachZoomButtons();
  }
  window.saveNewQa = function () {
    const targetId = document.getElementById('qaTargetId').value, isNum = document.getElementById('qaIsNum').value === '1';
    const tag = document.getElementById('qaTagInp').value.trim() || 'Custom Q';
    const qHi = document.getElementById('qaQHi').value.trim(), qEn = document.getElementById('qaQEn').value.trim();
    const sHi = document.getElementById('qaSHi').value.trim(), sEn = document.getElementById('qaSEn').value.trim();
    if (!qHi || !sHi) return alert('कृपया कम से कम हिंदी प्रश्न और हल दोनों भरें।');
    const store = getCustomQa(); if (!store[targetId]) store[targetId] = [];
    store[targetId].push({ tag, qHi, qEn, sHi, sEn, isNum });
    localStorage.setItem('sc_custom_qa_' + PAGE_ID, JSON.stringify(store));
    renderCustomQa(); closeModal('addQaModal');
  };
  window.deleteCustomQa = function (targetId, ci) {
    if (!confirm('क्या यह जोड़ा गया प्रश्न हटाना है?')) return;
    const store = getCustomQa(); if (store[targetId]) store[targetId].splice(ci, 1);
    localStorage.setItem('sc_custom_qa_' + PAGE_ID, JSON.stringify(store));
    renderCustomQa();
  };

  // ====== 11. BACKUP / RESTORE ======
  window.exportAllBackup = function () {
    const dump = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('sc_') || k.startsWith('class9_'))) dump[k] = localStorage.getItem(k);
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dump)], { type: 'application/json' }));
    a.download = 'SmartClass_Full_Backup.json'; a.click();
  };
  window.importAllBackup = function (input) {
    const file = input.files && input.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = (e) => {
      try {
        const dump = JSON.parse(e.target.result);
        Object.keys(dump).forEach(k => localStorage.setItem(k, dump[k]));
        alert('✅ बैकअप सफलतापूर्वक रीस्टोर हो गया!'); location.reload();
      } catch (err) { alert('❌ अमान्य बैकअप फाइल।'); }
    };
    r.readAsText(file);
  };

  // ====== 12. SLIDE ENGINE & DAY-LOCK ======
  if (IS_CHAPTER) {
    const TOTAL_SLIDES = document.querySelectorAll('.slide').length;
    window.currentSlide = 0;
    let unlockedMap = safeParse(PAGE_ID, null);
    if (!unlockedMap || unlockedMap.length !== TOTAL_SLIDES) {
      unlockedMap = Array.from({ length: TOTAL_SLIDES }, (_, i) => i < 2);
      localStorage.setItem(PAGE_ID, JSON.stringify(unlockedMap));
    }
    function buildPills() {
      const wrap = document.getElementById('slidePills'); if (!wrap) return;
      wrap.innerHTML = '';
      const slides = document.querySelectorAll('.slide'), adm = isAdminLogged();
      for (let i = 0; i < TOTAL_SLIDES; i++) {
        const btn = document.createElement('button'), locked = !unlockedMap[i];
        const lbl = slides[i].dataset.label || (i + 1);
        btn.className = 'sp' + (i === window.currentSlide ? ' active' : '') + (locked && !adm ? ' locked-pill' : '');
        btn.textContent = (locked && !adm ? '🔒 ' : '') + lbl;
        btn.onclick = () => goSlide(i);
        wrap.appendChild(btn);
      }
      const ap = wrap.querySelector('.sp.active');
      if (ap) ap.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    window.renderSlides = function () {
      const slides = document.querySelectorAll('.slide'), adm = isAdminLogged();
      slides.forEach((s, idx) => {
        s.classList.toggle('active', idx === window.currentSlide);
        const bodyEl = s.querySelector('.slide-body'), lockEl = s.querySelector('.locked-card'), tb = s.querySelector('.lock-toggle');
        const unlocked = unlockedMap[idx];
        if (tb) {
          tb.className = 'lock-toggle ' + (unlocked ? 'is-unlocked' : 'is-locked');
          tb.textContent = unlocked ? '🔓 Students Open (Lock)' : '🔒 Locked (Open)';
        }
        if (!adm && !unlocked) { if (bodyEl) bodyEl.style.display = 'none'; if (lockEl) lockEl.style.display = 'block'; }
        else { if (bodyEl) bodyEl.style.display = 'block'; if (lockEl) lockEl.style.display = 'none'; }
      });
      const prevB = document.getElementById('prevBtn'), nextB = document.getElementById('nextBtn');
      if (prevB) prevB.disabled = window.currentSlide === 0;
      if (nextB) nextB.disabled = window.currentSlide === TOTAL_SLIDES - 1;
      buildPills();
      if (typeof window.onSlideChange === 'function') window.onSlideChange(window.currentSlide);
    };
    window.goSlide = function (idx) {
      if (idx < 0 || idx >= TOTAL_SLIDES) return;
      window.currentSlide = idx;
      if (typeof window.clearDrawing === 'function') window.clearDrawing();
      renderSlides();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.toggleSlideLock = function (idx) { unlockedMap[idx] = !unlockedMap[idx]; localStorage.setItem(PAGE_ID, JSON.stringify(unlockedMap)); renderSlides(); };
    window.unlockAllSlides = function () { unlockedMap = unlockedMap.map(() => true); localStorage.setItem(PAGE_ID, JSON.stringify(unlockedMap)); renderSlides(); };
    document.addEventListener('keydown', (e) => {
      if (document.querySelector('.modal-bg.show') || editModeActive) return;
      if (e.key === 'ArrowRight') goSlide(window.currentSlide + 1);
      if (e.key === 'ArrowLeft') goSlide(window.currentSlide - 1);
    });
  }

  // ====== 13. QUIZ BUILDER ======
  window.buildQuiz = function (containerId, questions) {
    const wrap = document.getElementById(containerId); if (!wrap) return;
    let score = 0;
    wrap.innerHTML = `<div class="score-bar"><span>🎯 NCERT / Bihar Board Quiz</span><span id="${containerId}-score" style="color:var(--yellow)">Score: 0 / ${questions.length}</span></div>`;
    questions.forEach((q, qi) => {
      const card = document.createElement('div'); card.className = 'q-card';
      card.innerHTML = `<div class="q-text">Q${qi + 1}. ${q.q}</div><div class="opts"></div><div class="q-exp"></div>`;
      const optsEl = card.querySelector('.opts'), expEl = card.querySelector('.q-exp');
      let done = false;
      q.opts.forEach((opt, oi) => {
        const b = document.createElement('button'); b.className = 'opt-btn'; b.textContent = opt;
        b.onclick = () => {
          if (done) return; done = true;
          if (oi === q.ans) { b.classList.add('correct'); score++; }
          else { b.classList.add('wrong'); optsEl.children[q.ans].classList.add('correct'); }
          expEl.style.display = 'block'; expEl.textContent = '💡 ' + q.exp;
          document.getElementById(`${containerId}-score`).textContent = `Score: ${score} / ${questions.length}`;
        };
        optsEl.appendChild(b);
      });
      wrap.appendChild(card);
    });
  };

  // ====== BOOT ======
  injectSharedUI();
  initDrawingCanvases();
  initEditableBlocks();
  injectMediaStrips();
  renderCustomQa();
  attachZoomButtons();
  updateAdminUI();
  if (SmartDB.getUrl() && navigator.onLine) {
    SmartDB.pullFromCloud(true);
  }
})();
