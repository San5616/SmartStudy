// ====== 00. SMART BOARD BROWSER COMPATIBILITY POLYFILLS (Chrome < 99 / Android IFP) ======
(function () {
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radii) {
      if (w < 0) { x += w; w = -w; }
      if (h < 0) { y += h; h = -h; }
      var r = [0, 0, 0, 0];
      if (typeof radii === 'number') {
        r = [radii, radii, radii, radii];
      } else if (Array.isArray(radii)) {
        if (radii.length === 1) r = [radii[0], radii[0], radii[0], radii[0]];
        else if (radii.length === 2) r = [radii[0], radii[1], radii[0], radii[1]];
        else if (radii.length === 3) r = [radii[0], radii[1], radii[2], radii[1]];
        else if (radii.length >= 4) r = [radii[0], radii[1], radii[2], radii[3]];
      }
      var maxR = Math.min(w / 2, h / 2);
      var tl = Math.max(0, Math.min(Number(r[0]) || 0, maxR));
      var tr = Math.max(0, Math.min(Number(r[1]) || 0, maxR));
      var br = Math.max(0, Math.min(Number(r[2]) || 0, maxR));
      var bl = Math.max(0, Math.min(Number(r[3]) || 0, maxR));
      this.moveTo(x + tl, y);
      this.lineTo(x + w - tr, y);
      if (tr) this.quadraticCurveTo(x + w, y, x + w, y + tr);
      this.lineTo(x + w, y + h - br);
      if (br) this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
      this.lineTo(x + bl, y + h);
      if (bl) this.quadraticCurveTo(x, y + h, x, y + h - bl);
      this.lineTo(x, y + tl);
      if (tl) this.quadraticCurveTo(x, y, x + tl, y);
      this.closePath();
      return this;
    };
  }
  if (!String.prototype.replaceAll) {
    String.prototype.replaceAll = function (search, replacement) {
      if (search instanceof RegExp) return this.replace(search, replacement);
      return this.split(String(search)).join(String(replacement));
    };
  }
  if (!Array.prototype.at) {
    Array.prototype.at = function (n) {
      n = Math.trunc(n) || 0;
      if (n < 0) n += this.length;
      if (n < 0 || n >= this.length) return undefined;
      return this[n];
    };
  }
  if (!Object.hasOwn) {
    Object.hasOwn = function (obj, prop) { return Object.prototype.hasOwnProperty.call(obj, prop); };
  }
})();

// ====== 00B. GLOBAL MOBILE LAYOUT & CANVAS DPR-EXPLOSION GUARD (ALL 38 CHAPTERS) ======
(function () {
  function injectLayoutGuardCSS() {
    if (document.getElementById('scGlobalLayoutGuard')) return;
    const st = document.createElement('style');
    st.id = 'scGlobalLayoutGuard';
    st.textContent = `
      html, body { max-width: 100vw !important; overflow-x: clip !important; }
      main, .slide, .slide-body, .tv-grid, .notes-col, .sim-card, .box, .qa-card {
        min-width: 0 !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }
      .subtopic-bar {
        display: flex !important;
        flex-wrap: wrap !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }
      .box { overflow-x: auto; }
      .canvas-wrap, .sim-stage {
        width: 100% !important;
        max-width: 100% !important;
        overflow: hidden !important;
        border-radius: 12px;
        position: relative;
        box-sizing: border-box !important;
      }
      .canvas-wrap canvas, .sim-stage canvas, .sim-card canvas,
      canvas.sim-cv, canvas.sim-canvas {
        display: block !important;
        width: 100% !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }
    `;
    (document.head || document.documentElement).appendChild(st);
  }

  function lockAllSimCanvases() {
    injectLayoutGuardCSS();
    const skip = { drawCanvas: 1, laserCanvas: 1, fwbCanvas: 1 };
    document.querySelectorAll('.canvas-wrap canvas, .sim-stage canvas, .sim-card canvas, canvas.sim-cv, canvas.sim-canvas').forEach(c => {
      if (skip[c.id]) return;
      if (c.hasAttribute('width') && !c.classList.contains('sim-canvas') && !c.classList.contains('sim-cv')) {
        c.style.width = '100%';
        c.style.maxWidth = '100%';
        c.style.height = 'auto';
        c.style.display = 'block';
        return;
      }
      const attrH = parseInt(c.getAttribute('height'), 10);
      const styleH = parseInt(c.style.height, 10);
      const safeH = (styleH >= 120 && styleH <= 600) ? styleH
        : ((attrH >= 120 && attrH <= 600) ? attrH : 255);
      c.style.width = '100%';
      c.style.maxWidth = '100%';
      c.style.height = safeH + 'px';
      c.style.display = 'block';
    });
  }

  lockAllSimCanvases();
  document.addEventListener('DOMContentLoaded', lockAllSimCanvases);
})();

(function () {
  const DEFAULT_CLOUD_URL = "https://script.google.com/macros/s/AKfycbxA29O-JqDxGSZkQp6xJlAQ2AUPY3wXKeqLmQPQ4pmXZuoKP1WjiebX9kF2qOqzHKPjcw/exec";
  const PAGE_ID = (typeof STORAGE_KEY !== 'undefined') ? STORAGE_KEY : 'sc_home';
  const IS_CHAPTER = document.querySelectorAll('.slide').length > 0;

  function detectChapterName() {
    const map = {
      'class9_motion_locks_v3': 'Class 9 - Motion (गति)',
      'class9_force_locks_v3': 'Class 9 - Force & Laws (बल व नियम)',
      'class9_grav_locks_v3': 'Class 9 - Gravitation (गुरुत्वाकर्षण)',
      'class9_work_locks_v3': 'Class 9 - Work, Power & Energy (कार्य, ऊर्जा, शक्ति)',
      'class9_sound_locks_v3': 'Class 9 - Sound (ध्वनि)',
      'class10_ch1_light_v1': 'Class 10 - Light: Reflection & Refraction (प्रकाश)',
      'class10_ch2_eye_v1': 'Class 10 - Human Eye & Colourful World (मानव नेत्र)',
      'class10_ch3_electricity_v1': 'Class 10 - Electricity (विद्युत)',
      'class10_ch4_magnetic_v1': 'Class 10 - Magnetic Effects of Current (चुंबकीय प्रभाव)',
      'class10_ch5_energy_v1': 'Class 10 - Sources of Energy (ऊर्जा के स्रोत)',
      'class11_ch1_units_v1': 'Class 11 - Units & Measurements (मात्रक और मापन)',
      'class11_ch2_motion1d_v1': 'Class 11 - Motion in a Straight Line (सरल रेखा में गति)',
      'class11_ch3_motion2d_v1': 'Class 11 - Motion in a Plane (समतल में गति)',
      'class11_ch4_laws_v1': 'Class 11 - Laws of Motion (गति के नियम)',
      'class11_ch5_wep_v1': 'Class 11 - Work, Energy & Power (कार्य, ऊर्जा और शक्ति)',
      'class11_ch6_rotational_v1': 'Class 11 - Rotational Motion (घूर्णी गति)',
      'class11_ch7_gravitation_v1': 'Class 11 - Gravitation (गुरुत्वाकर्षण)',
      'class11_ch8_solids_v1': 'Class 11 - Mechanical Properties of Solids',
      'class11_ch9_fluids_v1': 'Class 11 - Mechanical Properties of Fluids',
      'class11_ch10_thermal_v1': 'Class 11 - Thermal Properties of Matter',
      'class11_ch11_thermo_v1': 'Class 11 - Thermodynamics (ऊष्मागतिकी)',
      'class11_ch12_ktg_v1': 'Class 11 - Kinetic Theory (अणुगति सिद्धांत)',
      'class11_ch13_oscillations_v1': 'Class 11 - Oscillations (दोलन)',
      'class11_ch14_waves_v1': 'Class 11 - Waves (तरंगें)',
      'class12_ch1_charges_v1': 'Class 12 - Electric Charges & Fields (वैद्युत आवेश तथा क्षेत्र)',
      'class12_ch2_potential_v1': 'Class 12 - Electrostatic Potential & Capacitance (विभव तथा धारिता)',
      'class12_ch3_current_v1': 'Class 12 - Current Electricity (विद्युत धारा)',
      'class12_ch4_magnetism_v1': 'Class 12 - Moving Charges & Magnetism (गतिमान आवेश और चुंबकत्व)',
      'class12_ch5_matter_v1': 'Class 12 - Magnetism & Matter (चुंबकत्व एवं द्रव्य)',
      'class12_ch6_emi_v1': 'Class 12 - Electromagnetic Induction (विद्युत चुंबकीय प्रेरण)',
      'class12_ch7_ac_v1': 'Class 12 - Alternating Current (प्रत्यावर्ती धारा)',
      'class12_ch8_emwaves_v1': 'Class 12 - Electromagnetic Waves (विद्युत चुंबकीय तरंगें)',
      'class12_ch9_rayoptics_v1': 'Class 12 - Ray Optics & Optical Instruments (किरण प्रकाशिकी)',
      'class12_ch10_waveoptics_v1': 'Class 12 - Wave Optics (तरंग प्रकाशिकी)',
      'class12_ch11_dualnature_v1': 'Class 12 - Dual Nature of Radiation & Matter (द्वैत प्रकृति)',
      'class12_ch12_atoms_v1': 'Class 12 - Atoms (परमाणु)',
      'class12_ch13_nuclei_v1': 'Class 12 - Nuclei (नाभिक)',
      'class12_ch14_semiconductors_v1': 'Class 12 - Semiconductor Electronics (अर्धचालक इलेक्ट्रॉनिकी)'
    };
    return map[PAGE_ID] || document.title.split('|')[0].trim() || PAGE_ID;
  }
  window.detectChapterName = detectChapterName;

  const DEFAULT_SCHOOL_CONFIG = {
    schoolName: 'मानो बैजनाथ +2 उच्च विद्यालय, कुल्हड़िया',
    teacherName: 'संजीत कुमार (Sanjeet Kumar)',
    teacherId: '24162279',
    subject: 'Physics (भौतिकी)',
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
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }

  // ====== 0. UNDO / REDO STACK ENGINE ======
  const SmartUndo = {
    undoStack: [],
    redoStack: [],
    push: (entry) => {
      // entry: { label, undo: fn, redo: fn }
      SmartUndo.undoStack.push(entry);
      if (SmartUndo.undoStack.length > 30) SmartUndo.undoStack.shift();
      SmartUndo.redoStack = [];
      SmartUndo.updateButtons();
    },
    undo: () => {
      const item = SmartUndo.undoStack.pop();
      if (!item) return;
      try { item.undo(); } catch (e) {}
      SmartUndo.redoStack.push(item);
      SmartUndo.updateButtons();
      showShabashBanner('↩️ वापस लिया गया (Undo): ' + (item.label || 'Action Reversed'), '');
    },
    redo: () => {
      const item = SmartUndo.redoStack.pop();
      if (!item) return;
      try { item.redo(); } catch (e) {}
      SmartUndo.undoStack.push(item);
      SmartUndo.updateButtons();
      showShabashBanner('↪️ Redo: ' + (item.label || 'Action Re-applied'), '');
    },
    updateButtons: () => {
      const ub = document.getElementById('undoBtn');
      const rb = document.getElementById('redoBtn');
      if (ub) ub.disabled = SmartUndo.undoStack.length === 0;
      if (rb) rb.disabled = SmartUndo.redoStack.length === 0;
    }
  };
  window.SmartUndo = SmartUndo;

  // ====== 1. SmartDB — SERVER-AUTH + OFFLINE-FIRST + CLOUD CONTENT SYNC ======
  const SmartDB = {
    getUrl: () => (localStorage.getItem('sc_cloud_url') || DEFAULT_CLOUD_URL).trim(),
    setUrl: (u) => localStorage.setItem('sc_cloud_url', (u || '').trim()),

    getToken: () => (localStorage.getItem('sc_admin_token') || '').trim(),
    setToken: (t) => {
      if (t) localStorage.setItem('sc_admin_token', String(t).trim());
      else {
        localStorage.removeItem('sc_admin_token');
        localStorage.removeItem('sc_admin_role');
        localStorage.removeItem('sc_admin_tid');
        localStorage.removeItem('sc_admin_meta');
        localStorage.removeItem('sc_impersonate_obj');
      }
    },

    getRole: () => {
      if (!SmartDB.getToken()) return '';
      return (localStorage.getItem('sc_admin_role') || 'superadmin').trim();
    },
    getTeacherId: () => (localStorage.getItem('sc_admin_tid') || 'TCH01').trim().toUpperCase(),
    getAuthMeta: () => safeParse('sc_admin_meta', { teacherId: 'TCH01', teacherName: DEFAULT_SCHOOL_CONFIG.teacherName, schoolName: DEFAULT_SCHOOL_CONFIG.schoolName, loginId: 'ADMIN' }),
    setAuthMeta: (meta) => {
      if (meta && meta.role) localStorage.setItem('sc_admin_role', String(meta.role));
      if (meta && meta.teacherId) localStorage.setItem('sc_admin_tid', String(meta.teacherId).toUpperCase());
      if (meta) localStorage.setItem('sc_admin_meta', JSON.stringify(meta));
    },

    isAdmin: () => Boolean(SmartDB.getToken()),
    isSuperAdmin: () => SmartDB.isAdmin() && SmartDB.getRole() === 'superadmin',

    getImpersonate: () => {
      if (!SmartDB.isSuperAdmin()) return null;
      const obj = safeParse('sc_impersonate_obj', null);
      return (obj && obj.tid) ? obj : null;
    },
    startImpersonate: (tid, name, school) => {
      if (!SmartDB.isSuperAdmin()) return;
      const cleanTid = String(tid || '').toUpperCase();
      localStorage.setItem('sc_impersonate_obj', JSON.stringify({ tid: cleanTid, name: name || cleanTid, school: school || '' }));
      SmartDB.ensureTenantCache(cleanTid);
    },
    stopImpersonate: (redirectToSuper = true) => {
      localStorage.removeItem('sc_impersonate_obj');
      SmartDB.ensureTenantCache('TCH01');
      if (redirectToSuper) window.location.href = 'super-admin.html';
      else window.location.reload();
    },

    getPortalTeacherId: () => {
      const imp = SmartDB.getImpersonate();
      if (imp && imp.tid) return imp.tid;
      if (SmartDB.isAdmin()) return SmartDB.getTeacherId();
      try {
        const up = new URLSearchParams(window.location.search).get('t');
        if (up && /^[A-Za-z0-9_-]{2,20}$/.test(up.trim())) {
          const clean = up.trim().toUpperCase();
          localStorage.setItem('sc_portal_tid', clean);
          return clean;
        }
      } catch (e) {}
      return (localStorage.getItem('sc_portal_tid') || 'TCH01').trim().toUpperCase();
    },

    clearAllTenantCache: () => {
      const exact = ['sc_students', 'sc_attendance', 'sc_stars', 'sc_notes', 'sc_weekly_tests', 'sc_syllabus', 'sc_recycle_bin', 'sc_test_marks', 'sc_lab_records', 'sc_sync_queue', 'sc_bihar_diary_v1', 'sc_activity_log_v1', 'sc_school_config', 'sc_master_links', 'sc_section_last_map', 'sc_revision_pins'];
      exact.forEach(k => localStorage.removeItem(k));
      const prefixes = ['sc_edits_', 'sc_boxes_', 'sc_custom_qa_', 'sc_quiz_', 'sc_media_', 'sc_subtopics_', 'sc_acts_', 'sc_tcorner_', 'class9_', 'class10_', 'class11_', 'class12_'];
      const toDel = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && prefixes.some(p => k.startsWith(p))) toDel.push(k);
      }
      toDel.forEach(k => localStorage.removeItem(k));
    },

    ensureTenantCache: (targetTid) => {
      const clean = String(targetTid || 'TCH01').toUpperCase();
      const prev = (localStorage.getItem('sc_cache_tid') || '').toUpperCase();
      if (prev && prev !== clean) {
        SmartDB.clearAllTenantCache();
      }
      localStorage.setItem('sc_cache_tid', clean);
    },

    clearPrivateCache: () => {
      ['sc_students', 'sc_attendance', 'sc_notes', 'sc_weekly_tests', 'sc_syllabus', 'sc_recycle_bin', 'sc_test_marks', 'sc_lab_records', 'sc_sync_queue', 'sc_bihar_diary_v1', 'sc_activity_log_v1'].forEach(k => localStorage.removeItem(k));
    },

    getConfig: () => {
      const c = safeParse('sc_school_config', null);
      if (!c || !c.sections) return JSON.parse(JSON.stringify(DEFAULT_SCHOOL_CONFIG));
      return Object.assign(JSON.parse(JSON.stringify(DEFAULT_SCHOOL_CONFIG)), c);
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

    getWeeklyTests: () => safeParse('sc_weekly_tests', []),
    saveWeeklyTests: (arr) => localStorage.setItem('sc_weekly_tests', JSON.stringify(arr)),

    getSyllabus: () => safeParse('sc_syllabus', []),
    saveSyllabusList: (arr) => localStorage.setItem('sc_syllabus', JSON.stringify(arr)),

    getRecycleBin: () => safeParse('sc_recycle_bin', []),
    saveRecycleBin: (arr) => localStorage.setItem('sc_recycle_bin', JSON.stringify(arr)),

    getTestMarks: () => safeParse('sc_test_marks', []),
    saveTestMarksList: (arr) => localStorage.setItem('sc_test_marks', JSON.stringify(arr)),
    saveTestMarksRecord: (rec) => {
      if (!rec.ID) rec.ID = 'TM_' + Date.now();
      const all = SmartDB.getTestMarks();
      const idx = all.findIndex(x => String(x.ID) === String(rec.ID));
      if (idx >= 0) all[idx] = rec; else all.unshift(rec);
      SmartDB.saveTestMarksList(all);
      SmartDB.enqueue({ action: 'saveTestMarks', record: rec });
      SmartDB.logActivity('Marks', `📝 ${rec.Exam_Type} Marks — Class ${rec.Class}-${rec.Section}`, `${rec.Chapter || ''} (Full: ${rec.Full_Marks})`, 'mk_' + rec.ID);
      return rec;
    },
    deleteTestMarksRecord: (id) => {
      const found = SmartDB.getTestMarks().find(x => String(x.ID) === String(id));
      if (found) SmartDB.addToBinLocal('Test_Marks', `Marks: ${found.Exam_Type} (${found.Date}) Class ${found.Class}-${found.Section}`, found);
      SmartDB.saveTestMarksList(SmartDB.getTestMarks().filter(x => String(x.ID) !== String(id)));
      SmartDB.enqueue({ action: 'deleteTestMarks', ID: id });
    },

    getLabRecords: () => safeParse('sc_lab_records', []),
    saveLabRecordsList: (arr) => localStorage.setItem('sc_lab_records', JSON.stringify(arr)),
    saveLabRecord: (rec) => {
      if (!rec.ID) rec.ID = 'LAB_' + Date.now();
      const all = SmartDB.getLabRecords();
      const idx = all.findIndex(x => String(x.ID) === String(rec.ID));
      if (idx >= 0) all[idx] = rec; else all.unshift(rec);
      SmartDB.saveLabRecordsList(all);
      SmartDB.enqueue({ action: 'saveLabRecord', record: rec });
      SmartDB.logActivity('Lab', `🔬 Physics Lab: ${rec.Exp_No} — Class ${rec.Class}-${rec.Section}`, rec.Experiment_Name || '', 'lb_' + rec.ID);
      return rec;
    },
    deleteLabRecord: (id) => {
      const found = SmartDB.getLabRecords().find(x => String(x.ID) === String(id));
      if (found) SmartDB.addToBinLocal('Lab_Record', `Lab: ${found.Experiment_Name} (${found.Date}) Class ${found.Class}-${found.Section}`, found);
      SmartDB.saveLabRecordsList(SmartDB.getLabRecords().filter(x => String(x.ID) !== String(id)));
      SmartDB.enqueue({ action: 'deleteLabRecord', ID: id });
    },

    getMasterLinks: () => safeParse('sc_master_links', null),
    saveMasterLinks: (arr) => {
      localStorage.setItem('sc_master_links', JSON.stringify(arr));
      SmartDB.syncContent('sc_global', 'master_links', arr);
    },

    getActivityLog: () => safeParse('sc_activity_log_v1', []),
    logActivity: (category, title, detail = '', refId = '') => {
      if (!SmartDB.isAdmin()) return;
      try {
        const now = new Date();
        const entry = {
          id: 'ACT_' + Date.now() + '_' + Math.floor(Math.random() * 99),
          refId: refId || '',
          date: now.toISOString().slice(0, 10),
          time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          category: category || 'General',
          title: String(title || '').slice(0, 140),
          detail: String(detail || '').slice(0, 220)
        };
        const arr = SmartDB.getActivityLog();
        arr.unshift(entry);
        const trimmed = arr.slice(0, 300);
        localStorage.setItem('sc_activity_log_v1', JSON.stringify(trimmed));
        SmartDB.syncContent('sc_global', 'activity_log', trimmed);
        SmartDB.enqueue({ action: 'logGlobalActivity', entry: entry });
      } catch (e) {}
    },

    getQueue: () => safeParse('sc_sync_queue', []),
    setQueue: (q) => {
      localStorage.setItem('sc_sync_queue', JSON.stringify(q));
      SmartDB.updateSyncBadge();
    },

    enqueue: (payload) => {
      if (!SmartDB.isAdmin()) return;
      const q = SmartDB.getQueue();
      q.push(payload);
      SmartDB.setQueue(q);
      if (SmartDB.getUrl() && navigator.onLine) SmartDB.pushQueue(true);
    },

    // Cloud Content Sync Helper (locks, edits, custom_boxes, custom_qa, custom_quiz, media)
    syncContent: (pageKey, dataType, payloadObj) => {
      if (!SmartDB.isAdmin()) return;
      SmartDB.enqueue({
        action: 'saveContentSync',
        Page_Key: pageKey,
        Data_Type: dataType,
        JSON_Payload: JSON.stringify(payloadObj)
      });
    },

    // Local + Cloud Recycle Bin push
    addToBinLocal: (category, label, payloadObj) => {
      const bin = SmartDB.getRecycleBin();
      const item = {
        Bin_ID: 'BIN_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        Deleted_At: new Date().toLocaleString('en-IN'),
        Category: category,
        Label: label,
        Payload_JSON: JSON.stringify(payloadObj)
      };
      bin.unshift(item);
      SmartDB.saveRecycleBin(bin);
      SmartDB.enqueue({ action: 'addToBin', Category: category, Label: label, Payload: payloadObj });
      return item;
    },

    removeBinItemLocal: (binId) => {
      SmartDB.saveRecycleBin(SmartDB.getRecycleBin().filter(b => String(b.Bin_ID) !== String(binId)));
      SmartDB.enqueue({ action: 'removeBinItem', Bin_ID: binId });
    },

    emptyBinLocal: () => {
      SmartDB.saveRecycleBin([]);
      SmartDB.enqueue({ action: 'emptyRecycleBin' });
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
          Phone: String(s.Phone || '').trim(),
          Photo: String(s.Photo || '').trim(),
          Talents: String(s.Talents || '').trim()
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
        Session: String(sess), Class: String(cls), Section: String(sec),
        Roll_No: String(s.Roll_No || '').trim(), Name: String(s.Name || '').trim(),
        Father_Name: String(s.Father_Name || '').trim(), Mother_Name: String(s.Mother_Name || '').trim(),
        Category: String(s.Category || '').trim(), Gender: String(s.Gender || '').trim(),
        Phone: String(s.Phone || '').trim(), Photo: String(s.Photo || '').trim(),
        Talents: String(s.Talents || '').trim()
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

    deleteStudentLocal: (sess, cls, sec, roll, skipBin = false) => {
      const target = SmartDB.getStudents().find(s =>
        s.Session === sess && String(s.Class) === String(cls) && String(s.Section) === String(sec) && String(s.Roll_No).trim() === String(roll).trim()
      );
      if (target && !skipBin) {
        const bin = SmartDB.getRecycleBin();
        bin.unshift({
          Bin_ID: 'BIN_' + Date.now(), Deleted_At: new Date().toLocaleString('en-IN'),
          Category: 'Student', Label: `Student: ${target.Name} (Class ${cls}-${sec}, Roll ${roll})`,
          Payload_JSON: JSON.stringify(target)
        });
        SmartDB.saveRecycleBin(bin);
      }
      const all = SmartDB.getStudents().filter(s =>
        !(s.Session === sess && String(s.Class) === String(cls) && String(s.Section) === String(sec) && String(s.Roll_No).trim() === String(roll).trim())
      );
      SmartDB.saveStudents(all);
      SmartDB.enqueue({ action: 'deleteStudent', Session: sess, Class: cls, Section: sec, Roll_No: roll, skipBin });
      return target;
    },

    saveAttendanceRecord: (rec) => {
      if (!rec.Log_ID) rec.Log_ID = 'ATT_' + Date.now() + '_' + Math.floor(Math.random() * 99);
      const all = SmartDB.getAttendance();
      const idx = all.findIndex(r => String(r.Log_ID) === String(rec.Log_ID));
      if (idx >= 0) all[idx] = rec; else all.push(rec);
      SmartDB.saveAttendanceList(all);
      SmartDB.enqueue({ action: 'saveAttendance', record: rec });
      SmartDB.logActivity('Attendance', `Class ${rec.Class}-${rec.Sections} (${rec.Period}) • ${rec.Present_Count}/${rec.Total_Count} Present`, `${rec.Chapter || ''} | ${rec.Topic_Taught || ''}`, 'att_' + rec.Log_ID);
      return rec;
    },

    deleteAttendanceLocal: (logId, skipBin = false) => {
      const found = SmartDB.getAttendance().find(r => String(r.Log_ID) === String(logId));
      if (found && !skipBin) {
        const bin = SmartDB.getRecycleBin();
        bin.unshift({
          Bin_ID: 'BIN_' + Date.now(), Deleted_At: new Date().toLocaleString('en-IN'),
          Category: 'Attendance', Label: `Class Log: ${found.Date} (${found.Period}) Class ${found.Class}-${found.Sections}`,
          Payload_JSON: JSON.stringify(found)
        });
        SmartDB.saveRecycleBin(bin);
      }
      SmartDB.saveAttendanceList(SmartDB.getAttendance().filter(r => String(r.Log_ID) !== String(logId)));
      SmartDB.enqueue({ action: 'deleteAttendance', Log_ID: logId, skipBin });
      return found;
    },

    addStarRecord: (star) => {
      const all = SmartDB.getStars(); all.push(star); SmartDB.saveStars(all);
      SmartDB.enqueue({ action: 'addStar', star: star });
      SmartDB.logActivity('Stars', `⭐ +${star.Stars} Star → ${star.Student_Name} (${star.Class}-${star.Section}, Roll ${star.Roll_No})`, `${star.Chapter || ''} (${star.Reason || ''})`, 'st_' + star.ID);
    },

    deleteStarRecord: (id) => {
      SmartDB.saveStars(SmartDB.getStars().filter(s => String(s.ID) !== String(id)));
      SmartDB.enqueue({ action: 'deleteStar', ID: id });
    },

    addNoteRecord: (note) => {
      const all = SmartDB.getNotes(); all.unshift(note); SmartDB.saveNotes(all);
      SmartDB.enqueue({ action: 'addNote', note: note });
    },

    deleteNoteRecord: (id, skipBin = false) => {
      const found = SmartDB.getNotes().find(n => String(n.ID) === String(id));
      if (found && !skipBin) {
        const bin = SmartDB.getRecycleBin();
        bin.unshift({
          Bin_ID: 'BIN_' + Date.now(), Deleted_At: new Date().toLocaleString('en-IN'),
          Category: 'Student_Note', Label: `Note (${found.Type}): ${found.Student_Name}`,
          Payload_JSON: JSON.stringify(found)
        });
        SmartDB.saveRecycleBin(bin);
      }
      SmartDB.saveNotes(SmartDB.getNotes().filter(n => String(n.ID) !== String(id)));
      SmartDB.enqueue({ action: 'deleteNote', ID: id, skipBin });
      return found;
    },

    saveWeeklyTestRecord: (t) => {
      if (!t.ID) t.ID = 'WT_' + Date.now();
      const all = SmartDB.getWeeklyTests();
      const idx = all.findIndex(x => String(x.ID) === String(t.ID));
      if (idx >= 0) all[idx] = t; else all.unshift(t);
      SmartDB.saveWeeklyTests(all);
      SmartDB.enqueue({ action: 'saveWeeklyTest', test: t });
      SmartDB.logActivity('Diary', `📝 Weekly Test Saved — Class ${t.Class}-${t.Sections}`, `${t.Chapter || ''} (Top 3: ${t.Top3_Summary || '-'})`);
      return t;
    },

    deleteWeeklyTestRecord: (id) => {
      const found = SmartDB.getWeeklyTests().find(x => String(x.ID) === String(id));
      if (found) {
        const bin = SmartDB.getRecycleBin();
        bin.unshift({
          Bin_ID: 'BIN_' + Date.now(), Deleted_At: new Date().toLocaleString('en-IN'),
          Category: 'Weekly_Test', Label: `Weekly Test: ${found.Date} Class ${found.Class}-${found.Sections}`,
          Payload_JSON: JSON.stringify(found)
        });
        SmartDB.saveRecycleBin(bin);
      }
      SmartDB.saveWeeklyTests(SmartDB.getWeeklyTests().filter(x => String(x.ID) !== String(id)));
      SmartDB.enqueue({ action: 'deleteWeeklyTest', ID: id });
    },

    saveSyllabusItem: (item) => {
      const key = [item.Session, item.Class, item.Chapter].join('|');
      item.Key = key;
      const all = SmartDB.getSyllabus();
      const idx = all.findIndex(x => String(x.Key) === key);
      if (idx >= 0) all[idx] = item; else all.push(item);
      SmartDB.saveSyllabusList(all);
      SmartDB.enqueue({ action: 'saveSyllabusStatus', item });
    },

    updateSyncBadge: () => {
      const pill = document.getElementById('syncStatusPill');
      if (!pill) return;
      const url = SmartDB.getUrl(), qLen = SmartDB.getQueue().length;
      if (!url) { pill.className = 'sync-pill offline'; pill.textContent = '📱 Local Only'; }
      else if (qLen > 0) { pill.className = 'sync-pill pending'; pill.textContent = `⏳ Sync (${qLen})`; }
      else { pill.className = 'sync-pill'; pill.textContent = '☁️ Synced'; }
    },

    postAuthorized: async (payload) => {
      const url = SmartDB.getUrl();
      if (!url) throw new Error('Cloud URL missing');
      const imp = SmartDB.getImpersonate();
      const extra = { token: SmartDB.getToken() };
      if (imp && imp.tid && !String(payload.action || '').startsWith('super')) extra.viewTeacherId = imp.tid;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({}, payload, extra))
      });
      const data = await res.json();
      if (data && data.authRequired) {
        SmartDB.setToken('');
        SmartDB.clearPrivateCache();
        updateAdminUI();
        throw new Error('Admin session expired. Please login again.');
      }
      return data;
    },

    pushQueue: async (silent = false) => {
      const url = SmartDB.getUrl(), q = SmartDB.getQueue();
      if (!url || !SmartDB.isAdmin()) return false;
      if (q.length === 0) { if (!silent) alert('✅ सारा डेटा Google Sheets में Sync है!'); return true; }
      try {
        const data = await SmartDB.postAuthorized({ action: 'syncBatch', items: q });
        if (data && data.ok) {
          SmartDB.setQueue([]);
          if (!silent) alert(`✅ ${q.length} अपडेट्स Google Sheets में सेव हो गए!`);
          return true;
        }
        throw new Error((data && data.error) || 'Sync failed');
      } catch (err) {
        SmartDB.updateSyncBadge();
        if (!silent) alert('⚠️ Sync error: ' + err.message);
        return false;
      }
    },

    applyContentSyncRows: (rows) => {
      if (!Array.isArray(rows)) return;
      rows.forEach(r => {
        const pk = String(r.Page_Key || ''), dt = String(r.Data_Type || ''), raw = r.JSON_Payload;
        if (!pk || !dt || !raw) return;
        const mapPrefix = {
          'locks': pk,
          'edits': 'sc_edits_' + pk,
          'custom_boxes': 'sc_boxes_' + pk,
          'custom_qa': 'sc_custom_qa_' + pk,
          'custom_quiz': 'sc_quiz_' + pk,
          'media': 'sc_media_' + pk,
          'subtopic_progress': 'sc_subtopics_' + pk,
          'custom_activities': 'sc_acts_' + pk,
          'teacher_corner': 'sc_tcorner_' + pk,
          'master_links': 'sc_master_links',
          'bihar_diary': 'sc_bihar_diary_v1',
          'activity_log': 'sc_activity_log_v1'
        };
        const lsKey = mapPrefix[dt];
        if (lsKey) localStorage.setItem(lsKey, typeof raw === 'string' ? raw : JSON.stringify(raw));
      });
      if (IS_CHAPTER) {
        reloadLocksFromStorage();
        initEditableBlocks();
        renderCustomBoxes();
        attachZoomButtons();
        renderCustomQa();
        window.rerenderRegisteredQuizzes();
        upgradePlainQaCards();
        if (typeof initSubtopicTracker === 'function') initSubtopicTracker();
        if (typeof window.renderSubtopicUI === 'function') window.renderSubtopicUI();
        for (let i = 0; i < document.querySelectorAll('.slide').length; i++) renderSlideMedia(i);
        renderSlides();
        if (typeof window.formatPhysicsMath === 'function') window.formatPhysicsMath(document.querySelector('main'));
      }
    },

    pullFromCloud: async (silent = false) => {
      const url = SmartDB.getUrl();
      if (!url) { if (!silent) alert('Google Apps Script URL सेट नहीं है।'); return false; }
      try {
        const activeTid = SmartDB.getPortalTeacherId();
        SmartDB.ensureTenantCache(activeTid);
        const tok = SmartDB.getToken();
        if (tok && SmartDB.getQueue().length > 0) await SmartDB.pushQueue(true);
        const action = tok ? 'getAll' : 'getPublic';
        const imp = SmartDB.getImpersonate();
        const impParam = (imp && imp.tid) ? `&viewTeacherId=${encodeURIComponent(imp.tid)}` : '';
        const res = await fetch(`${url}?action=${action}&token=${encodeURIComponent(tok)}&tid=${encodeURIComponent(activeTid)}${impParam}&t=${Date.now()}`);
        const data = await res.json();
        if (!data || !data.ok) throw new Error((data && data.error) || 'Invalid server response');

        if (tok && data.adminValid === false) {
          // Token was remotely revoked via Logout All Devices!
          SmartDB.setToken('');
          SmartDB.clearPrivateCache();
          updateAdminUI();
          if (!silent) alert('🔒 आपका Admin सेशन समाप्त हो गया है। कृपया पुनः लॉगिन करें।');
          return false;
        }

        if (data.config && data.config.sections) localStorage.setItem('sc_school_config', JSON.stringify(data.config));
        if (Array.isArray(data.contentSync)) SmartDB.applyContentSyncRows(data.contentSync);

        if (data.adminValid) {
          if (data.role) localStorage.setItem('sc_admin_role', String(data.role));
          if (data.teacherId && !data.isImpersonating) localStorage.setItem('sc_admin_tid', String(data.teacherId).toUpperCase());
          if (Array.isArray(data.students)) SmartDB.saveStudents(data.students);
          if (Array.isArray(data.attendance)) SmartDB.saveAttendanceList(data.attendance);
          if (Array.isArray(data.stars)) SmartDB.saveStars(data.stars);
          if (Array.isArray(data.notes)) SmartDB.saveNotes(data.notes);
          if (Array.isArray(data.weeklyTests)) SmartDB.saveWeeklyTests(data.weeklyTests);
          if (Array.isArray(data.syllabus)) SmartDB.saveSyllabusList(data.syllabus);
          if (Array.isArray(data.recycleBin)) SmartDB.saveRecycleBin(data.recycleBin);
          if (Array.isArray(data.testMarks)) SmartDB.saveTestMarksList(data.testMarks);
          if (Array.isArray(data.labRecords)) SmartDB.saveLabRecordsList(data.labRecords);
        }
        SmartDB.updateSyncBadge();
        applyDynamicSchoolBranding();
        if (typeof window.onCloudPulled === 'function') window.onCloudPulled();
        if (IS_CHAPTER) {
          const dr = document.getElementById('starDrawer');
          if (dr && dr.classList.contains('open')) { initDrawerDropdowns(); renderStarDrawer(); }
        }
        if (IS_CHAPTER && typeof window.formatPhysicsMath === 'function') window.formatPhysicsMath(document.querySelector('main'));
        if (!silent) alert(`✅ Google Sheets से ताज़ा डेटा लोड हो गया!`);
        return true;
      } catch (err) {
        if (!silent) alert('❌ Cloud Pull विफल: ' + err.message);
        return false;
      }
    }
  };
  window.SmartDB = SmartDB;
  window.isAdminLogged = SmartDB.isAdmin;

  window.addEventListener('online', () => {
    if (SmartDB.isAdmin() && SmartDB.getQueue().length > 0) SmartDB.pushQueue(true);
  });

  // ====== 2. THEME & FONT SCALER ======
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sc_theme', theme);
    const btn = document.getElementById('themeBtn');
    if (btn) btn.textContent = theme === 'light' ? '🌙 Night' : '☀️ Day';
  }
  window.toggleTheme = function () {
    applyTheme((document.documentElement.getAttribute('data-theme') || 'dark') === 'dark' ? 'light' : 'dark');
  };
  applyTheme(localStorage.getItem('sc_theme') || 'dark');

  function isLandView() { return window.innerWidth > window.innerHeight && window.innerWidth >= 560; }
  function getOrientFontKey() { return isLandView() ? 'sc_font_pct_land' : 'sc_font_pct_port'; }
  function getDefaultFontForOrient() { return isLandView() ? 115 : 100; }
  let fontPct = parseInt(localStorage.getItem(getOrientFontKey()) || localStorage.getItem('sc_font_pct') || String(getDefaultFontForOrient()), 10);
  function applyFontPct(pct, save = true) {
    fontPct = Math.max(70, Math.min(160, pct));
    document.documentElement.style.fontSize = (16 * fontPct / 100) + 'px';
    if (save) {
      localStorage.setItem(getOrientFontKey(), String(fontPct));
      localStorage.setItem('sc_font_pct', String(fontPct));
    }
    const el = document.getElementById('fontPctLbl');
    if (el) el.textContent = fontPct + '%';
  }
  window.changeFontPct = (d) => applyFontPct(fontPct + d, true);
  window.resetFontPct = () => applyFontPct(getDefaultFontForOrient(), true);
  applyFontPct(fontPct, false);
  // Compact A-/A+ topbar buttons to − / + (half width!)
  document.querySelectorAll('.font-ctrl button').forEach(b => {
    if (b.textContent.trim() === 'A-') b.textContent = '−';
    if (b.textContent.trim() === 'A+') b.textContent = '+';
  });
  let lastOrientLand = isLandView();
  window.addEventListener('resize', () => {
    const nowLand = isLandView();
    if (nowLand !== lastOrientLand) {
      lastOrientLand = nowLand;
      const saved = parseInt(localStorage.getItem(getOrientFontKey()) || String(getDefaultFontForOrient()), 10);
      applyFontPct(saved, false);
    }
  });

  // ====== 3. INJECT UNDO/REDO, RECYCLE BIN, MODALS & STAR DRAWER ======
  function injectTopbarUndoAndBin() {
    const actions = document.querySelector('.top-actions');
    if (!actions || document.getElementById('undoBtn')) return;
    const cluster = document.createElement('div');
    cluster.className = 'undo-cluster';
    cluster.innerHTML = `
      <button class="undo-btn" id="undoBtn" onclick="SmartUndo.undo()" disabled title="Undo">↩️</button>
      <button class="undo-btn" id="redoBtn" onclick="SmartUndo.redo()" disabled title="Redo">↪️</button>
      <a href="attendance.html#bin" class="undo-btn" style="text-decoration:none;" title="Recycle Bin">🗑️</a>
    `;
    const teacherBtn = document.getElementById('teacherBtn');
    if (teacherBtn) actions.insertBefore(cluster, teacherBtn);
    else actions.appendChild(cluster);
  }

  function injectSharedUI() {
    injectTopbarUndoAndBin();
    if (!document.getElementById('laserCanvas')) {
      const lc = document.createElement('canvas'); lc.id = 'laserCanvas';
      document.body.prepend(lc);
    }
    const shell = document.createElement('div');
    shell.innerHTML = `
      <div class="shabash-banner" id="shabashBanner">⭐ शाबाश!</div>

      <style>
        .super-admin-only { display: none !important; }
        body.super-admin-mode .super-admin-only { display: inline-flex !important; }
        body.super-admin-mode .super-admin-block { display: block !important; }
        .super-admin-block { display: none !important; }
        .imp-banner {
          display: none; position: sticky; top: 0; z-index: 9999;
          background: linear-gradient(90deg, #b45309, #dc2626); color: #fff;
          padding: 7px 14px; font-size: 0.84rem; font-weight: 800;
          justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
          box-shadow: 0 4px 16px rgba(0,0,0,0.4);
        }
        .imp-banner.show { display: flex; }
        .imp-banner a, .imp-banner button {
          padding: 4px 10px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.55);
          background: rgba(0,0,0,0.28); color: #fff; font-weight: 800; font-size: 0.76rem;
          text-decoration: none; cursor: pointer; font-family: inherit;
        }
      </style>
      <div class="imp-banner" id="impersonateBanner"></div>

      <!-- SERVER-VERIFIED MULTI-TEACHER LOGIN MODAL -->
      <div class="modal-bg" id="pinModal">
        <div class="modal" style="text-align:center;">
          <h3>🔐 Secure Teacher / Admin Login</h3>
          <p class="sub">Super Admin (Owner): Login ID खाली छोड़ें • अन्य शिक्षक अपना Login ID व PIN दर्ज करें</p>
          <input type="text" id="loginIdInput" class="m-input" style="text-align:center;font-weight:800;margin-bottom:8px;" maxlength="32" placeholder="Login ID (Owner खाली छोड़ें / e.g. ravi_phy)">
          <input type="password" id="pinInput" class="m-input" style="text-align:center;font-size:1.3rem;letter-spacing:6px;" maxlength="16" placeholder="••••">
          <div id="pinErr" style="color:var(--coral);font-size:0.86rem;margin-bottom:10px;min-height:18px;"></div>
          <div class="btn-row" style="justify-content:center;">
            <button class="sbtn primary" id="pinLoginBtn" onclick="checkPin()">Login</button>
            <button class="sbtn" onclick="closePinModal()">Cancel</button>
          </div>
        </div>
      </div>

      <!-- MY SCHOOL STUDENT QR & LINK MODAL -->
      <div class="modal-bg" id="mySchoolQrModal">
        <div class="modal" style="text-align:center;">
          <h3 style="color:var(--yellow);">📱 मेरे विद्यालय का छात्र लिंक व QR कोड</h3>
          <div id="mySchoolQrBody"></div>
          <div style="margin-top:12px;"><button class="sbtn danger" onclick="closeModal('mySchoolQrModal')">✖ Close</button></div>
        </div>
      </div>

      <!-- SUGGEST TO MASTER ADMIN MODAL -->
      <div class="modal-bg" id="suggestMasterModal">
        <div class="modal">
          <h3>📩 Master Admin को सुझाव / प्रश्न भेजें</h3>
          <p class="sub">यदि आप कोई अच्छा प्रश्न, नोट्स या सुधार मुख्य पोर्टल में जुड़वाना चाहते हैं, तो यहाँ भेजें।</p>
          <div class="m-label"><span>शीर्षक (Title) *</span></div>
          <input type="text" id="sugTitleInp" class="m-input" placeholder="उदा: Class 12 Ch 9 महत्वपूर्ण प्रश्न">
          <div class="m-label"><span>विवरण / प्रश्न / उत्तर *</span></div>
          <textarea id="sugBodyInp" class="m-textarea" style="min-height:110px;" placeholder="यहाँ पूरा विवरण लिखें..."></textarea>
          <div class="btn-row" style="justify-content:flex-end;">
            <button class="sbtn" onclick="closeModal('suggestMasterModal')">Cancel</button>
            <button class="sbtn success" onclick="submitMasterSuggestion()">📩 भेजें (Send)</button>
          </div>
        </div>
      </div>

      <!-- ADMIN CONTROL PANEL -->
      <div class="modal-bg" id="adminPanelModal">
        <div class="modal">
          <h3 id="adminPanelTitle">👑 Admin Control Panel (Secure)</h3>
          <p class="sub" id="adminPanelSub">Attendance, Teacher's Diary, Recycle Bin, Cloud Sync &amp; PIN</p>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
            <a href="super-admin.html" class="sbtn amber super-admin-block" style="text-align:center;text-decoration:none;background:linear-gradient(135deg,#f59e0b,#dc2626);color:#fff;">👑 Super Admin Control Center (Multi-Teacher &amp; Global Audit)</a>
            <button class="sbtn" style="border-color:var(--cyan);color:var(--cyan);" onclick="closeModal('adminPanelModal');openMySchoolQrModal()">📱 My School Student Link &amp; QR (?t=...)</button>
            <button class="sbtn" style="border-color:var(--purple);color:var(--purple);" onclick="closeModal('adminPanelModal');openSuggestMasterModal()">📩 Suggest Question / Note to Master Admin</button>
            <a href="teacher-diary.html" class="sbtn amber" style="text-align:center;text-decoration:none;">📘 बिहार सरकार शिक्षक डायरी (Section A–E &amp; Activity Log)</a>
            <a href="attendance.html" class="sbtn primary" style="text-align:center;text-decoration:none;">📋 Attendance, Marks, Lab &amp; Students Manager</a>
            <a href="attendance.html#bin" class="sbtn" style="text-align:center;text-decoration:none;border-color:var(--coral);color:var(--coral);">🗑️ Recycle Bin खोलें (Restore Deleted)</a>
            ${IS_CHAPTER ? `
            <button class="sbtn success" onclick="unlockAllSlides();closeModal('adminPanelModal')">🔓 इस चैप्टर की सभी स्लाइड अनलॉक करें</button>
            <button class="sbtn amber" onclick="toggleInlineEdit();closeModal('adminPanelModal')">✏️ टेक्स्ट एडिट मोड चालू/बंद करें</button>
            <button class="sbtn" onclick="resetPageEdits()">↺ इस पेज के टेक्स्ट एडिट रीसेट करें</button>
            ` : ''}
            <button class="sbtn" onclick="exportAllBackup()">💾 पूरा डेटा बैकअप डाउनलोड करें (.json)</button>
            <label class="sbtn" style="text-align:center;cursor:pointer;">📂 बैकअप रीस्टोर करें (.json)<input type="file" accept=".json" style="display:none" onchange="importAllBackup(this)"></label>
          </div>

          <div style="border-top:1px solid var(--border);padding-top:10px;margin-bottom:12px;">
            <div class="m-label"><span>☁️ Google Sheets Cloud Sync</span></div>
            <input type="url" id="cloudUrlInp" class="m-input" placeholder="https://script.google.com/macros/s/.../exec">
            <div class="btn-row">
              <button class="sbtn success" style="flex:1" onclick="saveCloudUrlFromAdmin()">💾 Save</button>
              <button class="sbtn primary" style="flex:1" onclick="SmartDB.pullFromCloud(false)">🔄 Pull</button>
              <button class="sbtn amber" style="flex:1" onclick="SmartDB.pushQueue(false)">☁️ Sync</button>
            </div>
          </div>

          <div style="border-top:1px solid var(--border);padding-top:10px;margin-bottom:12px;">
            <div class="m-label"><span>🔑 Server Admin PIN बदलें (Private in Google)</span></div>
            <input type="password" id="oldPinInp" class="m-input" placeholder="वर्तमान PIN">
            <input type="password" id="newPinInp" class="m-input" placeholder="नया PIN (कम से कम 4 अंक)">
            <div id="pinChangeMsg" style="font-size:0.84rem;min-height:18px;margin-bottom:6px;"></div>
            <button class="sbtn primary" style="width:100%" onclick="changeAdminPin()">PIN अपडेट करें</button>
          </div>

          <div class="btn-row" style="justify-content:space-between;flex-wrap:wrap;gap:6px;">
            <button class="sbtn danger" onclick="logoutAdmin()">🚪 Logout</button>
            <button class="sbtn danger" style="background:#991b1b;" onclick="logoutAllDevices()">🔒 Logout All Devices</button>
            <button class="sbtn" onclick="closeModal('adminPanelModal')">बंद करें</button>
          </div>
        </div>
      </div>

      <!-- CARD SPOTLIGHT MODAL -->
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

      <!-- FULLSCREEN IMAGE / VIDEO / HTML ANIMATION LIGHTBOX -->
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

      <!-- ADD CUSTOM NOTES BOX MODAL (STEP 2B) -->
      <div class="modal-bg" id="addBoxModal">
        <div class="modal wide">
          <h3>➕ नया नोट्स बॉक्स जोड़ें (Add Notes Section)</h3>
          <p class="sub">किसी भी टीचिंग स्लाइड में नया Definition, Formula, Example या Exam Alert जोड़ें (Cloud Sync के साथ)</p>
          <input type="hidden" id="boxSlideIdx">
          <div style="display:grid;grid-template-columns:1fr 1.5fr;gap:8px;">
            <div>
              <div class="m-label"><span>बॉक्स का प्रकार (Type)</span></div>
              <select id="boxTypeInp" class="sd-sel" style="padding:10px;">
                <option value="def">📘 परिभाषा / नोट (Cyan)</option>
                <option value="formula">📐 सूत्र / Formula (Yellow)</option>
                <option value="example">🌍 उदाहरण / Example (Green)</option>
                <option value="alert">⚠️ Exam Alert / Trick (Coral)</option>
              </select>
            </div>
            <div>
              <div class="m-label"><span>हेडिंग / टैग (Title)</span></div>
              <input type="text" id="boxTitleInp" class="m-input" placeholder="उदा: महत्वपूर्ण नोट / Extra Trick">
            </div>
          </div>
          <div class="m-label"><span>टेक्स्ट — हिंदी में *</span></div>
          <textarea id="boxHiInp" class="m-textarea" placeholder="यहाँ हिंदी में नोट्स या सूत्र लिखें..."></textarea>
          <div class="m-label"><span>English Version (Optional)</span><button type="button" class="en-pill-btn" onclick="autoTranslateField('boxHiInp','boxEnInp')">🌐 Auto-Translate Hi→En</button></div>
          <textarea id="boxEnInp" class="m-textarea" placeholder="English translation (optional)..."></textarea>
          <label class="sec-chip" style="margin-bottom:8px;display:inline-flex;">
            <input type="checkbox" id="boxHiddenChk" onchange="this.parentElement.classList.toggle('checked',this.checked);document.getElementById('boxRevealWrap').style.display=this.checked?'block':'none'"> 👁️ Hide Box / Answer Behind Eye Button
          </label>
          <div id="boxRevealWrap" style="display:none;margin-bottom:8px;">
            <div class="m-label"><span>छिपा हुआ उत्तर / Hint (Eye बटन दबाने पर दिखेगा)</span></div>
            <textarea id="boxRevealInp" class="m-textarea" style="min-height:64px;" placeholder="यहाँ छिपा हुआ उत्तर या हिंट लिखें..."></textarea>
          </div>
          <div class="phys-live-preview" id="boxLivePreview">Preview...</div>
          <div class="btn-row" style="justify-content:flex-end;margin-top:8px;">
            <button class="sbtn" onclick="closeModal('addBoxModal')">Cancel</button>
            <button class="sbtn success" onclick="saveNewNoteBox()">💾 बॉक्स जोड़ें व Sync करें</button>
          </div>
        </div>
      </div>

      <!-- ADD CUSTOM QUIZ MCQ MODAL (STEP 2B) -->
      <div class="modal-bg" id="addQuizModal">
        <div class="modal wide">
          <h3>➕ नया क्विज़ MCQ जोड़ें (Add Quiz Question)</h3>
          <p class="sub">इस चैप्टर के क्विज़ में नया बहुविकल्पीय प्रश्न (MCQ) जोड़ें</p>
          <input type="hidden" id="quizTargetId">
          <div class="m-label"><span>प्रश्न (Question) *</span></div>
          <textarea id="qzQInp" class="m-textarea" placeholder="प्रश्न यहाँ लिखें..."></textarea>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div><div class="m-label"><span>Option A *</span></div><input id="qzO0" class="m-input" placeholder="विकल्प A"></div>
            <div><div class="m-label"><span>Option B *</span></div><input id="qzO1" class="m-input" placeholder="विकल्प B"></div>
            <div><div class="m-label"><span>Option C *</span></div><input id="qzO2" class="m-input" placeholder="विकल्प C"></div>
            <div><div class="m-label"><span>Option D *</span></div><input id="qzO3" class="m-input" placeholder="विकल्प D"></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 2fr;gap:8px;">
            <div>
              <div class="m-label"><span>सही उत्तर (Correct)</span></div>
              <select id="qzAns" class="sd-sel" style="padding:10px;">
                <option value="0">Option A</option><option value="1">Option B</option>
                <option value="2">Option C</option><option value="3">Option D</option>
              </select>
            </div>
            <div>
              <div class="m-label"><span>व्याख्या (Explanation)</span></div>
              <input id="qzExp" class="m-input" placeholder="सही उत्तर क्यों है (1 लाइन)...">
            </div>
          </div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button class="sbtn" onclick="closeModal('addQuizModal')">Cancel</button>
            <button class="sbtn success" onclick="saveNewQuizMcq()">💾 क्विज़ में जोड़ें</button>
          </div>
        </div>
      </div>

      <!-- ADD CUSTOM Q&A MODAL -->
      <div class="modal-bg" id="addQaModal">
        <div class="modal wide">
          <h3>➕ नया प्रश्न व हल जोड़ें (Add Question &amp; Solution)</h3>
          <p class="sub">हिंदी और अंग्रेजी दोनों में प्रश्न व उत्तर जोड़ें (Cloud Sync के साथ)</p>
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

      <!-- UPGRADED ANIMATION MODAL (DIRECT FILE UPLOAD + URL LINK!) -->
      <div class="modal-bg" id="addAnimModal">
        <div class="modal">
          <h3>🎬 Animation / Simulation जोड़ें</h3>
          <p class="sub">सीधे फाइल अपलोड करें (<strong>GIF, MP4, WebM या Custom .HTML</strong>) या लिंक पेस्ट करें</p>
          <input type="hidden" id="animSlideIdx">
          <div class="m-label"><span>शीर्षक (Title)</span></div>
          <input type="text" id="animTitleInp" class="m-input" placeholder="उदा: Work Energy Animation / PhET">

          <div style="background:var(--sub-bg);border:1.5px dashed var(--cyan);border-radius:11px;padding:10px;margin-bottom:10px;">
            <div class="m-label"><span>📂 विकल्प 1: सीधे फाइल अपलोड करें (Google Drive Cloud)</span></div>
            <input type="file" id="animFileInp" accept=".gif,.webp,.mp4,.webm,.html,.htm,image/*,video/*" class="m-input" style="margin-bottom:4px;">
            <small style="color:var(--muted);font-size:0.76rem;">Max ~8 MB recommended • GIF, MP4 और Custom .html सिमुलेशन सपोर्टेड</small>
          </div>

          <div class="m-label"><span>🔗 विकल्प 2: या URL / PhET लिंक पेस्ट करें</span></div>
          <input type="url" id="animUrlInp" class="m-input" placeholder="https://phet.colorado.edu/...">
          <div id="animUploadStatus" style="font-size:0.84rem;color:var(--yellow);min-height:18px;margin-bottom:6px;"></div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button class="sbtn" onclick="closeModal('addAnimModal')">Cancel</button>
            <button class="sbtn primary" id="animSaveBtn" onclick="saveNewAnim()">💾 अपलोड / जोड़ें</button>
          </div>
        </div>
      </div>

      <!-- MARK TAUGHT (1-TAP DIARY LOG) MODAL -->
      <div class="modal-bg" id="markTaughtModal">
        <div class="modal">
          <h3>✅ Mark Class Taught (Teacher's Diary)</h3>
          <p class="sub">इस क्लास का विवरण सीधे आपकी दैनिक शिक्षक डायरी में सेव होगा</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
            <div><div class="m-label"><span>📅 Date</span></div><input type="date" id="mtDate" class="m-input" style="margin-bottom:0"></div>
            <div><div class="m-label"><span>⏰ Period</span></div>
              <select id="mtPeriod" class="sd-sel" style="padding:10px;">
                <option>1st</option><option>2nd</option><option>3rd</option><option>4th</option>
                <option>5th</option><option>6th</option><option>7th</option><option>8th</option><option>Extra</option>
              </select>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
            <div><div class="m-label"><span>🏫 Class</span></div><select id="mtClass" class="sd-sel" style="padding:10px;" onchange="renderMtSectionChips()"></select></div>
            <div><div class="m-label"><span>📌 Type</span></div>
              <select id="mtType" class="sd-sel" style="padding:10px;">
                <option value="Theory">Theory</option><option value="Practical Lab">Practical Lab</option>
                <option value="Revision">Revision</option><option value="Weekly Test">Weekly Test</option>
              </select>
            </div>
          </div>
          <div class="m-label"><span>🔤 Sections (एक से अधिक चुनकर Merge करें)</span></div>
          <div class="sec-check-row" id="mtSecChips" style="margin-bottom:10px;"></div>
          <div class="m-label"><span>📖 Topic Taught</span></div>
          <input type="text" id="mtTopic" class="m-input">
          <div class="m-label"><span>📚 Homework Given</span></div>
          <textarea id="mtHw" class="m-textarea"></textarea>
          <div class="btn-row" style="justify-content:flex-end;">
            <button class="sbtn" onclick="closeModal('markTaughtModal')">Cancel</button>
            <button class="sbtn success" onclick="saveMarkTaught()">💾 Diary में सेव करें</button>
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

    if (IS_CHAPTER) {
      const sdWrap = document.createElement('div');
      sdWrap.innerHTML = `
        <button class="star-fab" onclick="toggleStarDrawer(true)" title="Live Class Stars & Random Picker">⭐ Stars</button>
        <button class="voice-fab" id="voiceFab" onclick="startVoiceCommand()" title="Voice Command: Roll 12 one star / Roll 14 present">🎙️ Mic</button>
        <div class="star-drawer-backdrop" id="sdBackdrop" onclick="toggleStarDrawer(false)"></div>
        <aside class="star-drawer" id="starDrawer">
          <div class="sd-head">
            <h3>⭐ Live Stars</h3>
            <div style="display:flex;gap:4px;align-items:center;">
              <span class="sd-alpha-mini" title="Drawer Transparency">👁️<input type="range" id="sdAlphaRange" min="35" max="100" step="5" value="94" oninput="setStarDrawerAlpha(this.value)"><span id="sdAlphaLbl">94%</span></span>
              <button class="tbtn" id="sdMuteBtn" onclick="toggleStarSound()" title="Mute/Unmute">🔊</button>
              <button class="tbtn" onclick="SmartDB.pullFromCloud(false)" title="Refresh Sheet">🔄</button>
              <button class="tbtn" onclick="toggleStarDrawer(false)">✖</button>
            </div>
          </div>
          <div class="sd-filters">
            <div class="sd-compact-top">
              <select class="sd-sel" id="sdSession" onchange="renderStarDrawer()"></select>
              <select class="sd-sel" id="sdClass" onchange="populateDrawerSectionChips();renderStarDrawer()"></select>
              <div class="sd-compact-secs" id="sdSecChips"></div>
            </div>
            <div class="sd-compact-actions">
              <button class="sbtn primary" onclick="pickRandomStudent()">🎲 Pick</button>
              <button class="sbtn danger voice-btn-live" id="sdVoiceBtn" onclick="startVoiceCommand()">🎙️ Voice</button>
              <button class="sbtn amber" onclick="openDrawerPodium()">🏆 Podium</button>
            </div>
            <div class="sd-compact-search-row">
              <input type="text" id="sdSearch" class="m-input" placeholder="🔍 नाम / Roll No खोजें..." oninput="renderStarDrawer()">
            </div>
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

    const penBar = document.getElementById('penBar');
    if (penBar) {
      penBar.innerHTML = `
        <button class="tbtn active" id="modePenBtn" onclick="setDrawMode('pen')" title="Pen">✏️</button>
        <button class="tbtn" id="modeHiBtn" onclick="setDrawMode('highlight')" title="Translucent Highlighter">🖍️</button>
        <button class="tbtn" id="modeLaserBtn" onclick="setDrawMode('laser')" title="Vanishing Laser">✨</button>
        <button class="tbtn" id="modeEraserBtn" onclick="setDrawMode('eraser')" title="Eraser">🧽</button>
        <div class="color-dot selected" style="background:#facc15" onclick="setPenColor('#facc15', this)"></div>
        <div class="color-dot" style="background:#38bdf8" onclick="setPenColor('#38bdf8', this)"></div>
        <div class="color-dot" style="background:#fb7185" onclick="setPenColor('#fb7185', this)"></div>
        <div class="color-dot" style="background:#34d399" onclick="setPenColor('#34d399', this)"></div>
        <div class="color-dot" style="background:#0f172a;border-color:#94a3b8" onclick="setPenColor('#0f172a', this)" title="Black Ink (Whiteboard)"></div>
        <button class="tbtn" onclick="undoStroke()" title="Undo Stroke">↩️</button>
        <button class="tbtn" onclick="redoStroke()" title="Redo Stroke">↪️</button>
        <button class="tbtn" id="wbFloatBtn" onclick="toggleFloatingWhiteboard()" title="Resizable &amp; Draggable Side-by-Side Whiteboard">🪟 Split Board</button>
        <button class="tbtn" id="wbCycleBtn" onclick="cycleWhiteboard()" title="Full-Screen Board: Off/Dark/White/Grid">📋 Full</button>
        <button class="tbtn admin-only" onclick="saveDrawingToVisualNotes()" title="Save Drawing to Slide Visual Notes">💾</button>
        <button class="tbtn" onclick="clearDrawing()" title="Clear All">🧹</button>
        <button class="tbtn" onclick="togglePen()" title="Close Pen">✖</button>
      `;
    }

    document.getElementById('pinInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') checkPin(); });
    const lidInp = document.getElementById('loginIdInput');
    if (lidInp) lidInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') document.getElementById('pinInput').focus(); });
  }

  // ====== 4. MERGED-SECTION LIVE STAR DRAWER ======
  let sdTab = 'give', sdMute = localStorage.getItem('sc_star_mute') === '1', sdBoardMode = 'chapter', lastPickedKey = null;

  window.playCelebrateChime = function () {
    if (sdMute) return;
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'triangle'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.14, ac.currentTime + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + i * 0.08 + 0.25);
        o.connect(g); g.connect(ac.destination);
        o.start(ac.currentTime + i * 0.08); o.stop(ac.currentTime + i * 0.08 + 0.26);
      });
    } catch (e) {}
  };

  let shabashTimer = null;
  window.showShabashBanner = function (title, sub, durationMs = 5000) {
    const el = document.getElementById('shabashBanner'); if (!el) return;
    el.innerHTML = `${title}${sub ? `<small>${sub}</small>` : ''}`;
    el.classList.add('show');
    clearTimeout(shabashTimer);
    shabashTimer = setTimeout(() => el.classList.remove('show'), durationMs);
  };

  window.toggleStarSound = function () {
    sdMute = !sdMute; localStorage.setItem('sc_star_mute', sdMute ? '1' : '0');
    const b = document.getElementById('sdMuteBtn'); if (b) b.textContent = sdMute ? '🔇' : '🔊';
  };

  function getDrawerSelectedSections() {
    const checked = Array.from(document.querySelectorAll('#sdSecChips input:checked')).map(i => i.value);
    return checked.length ? checked : ['A'];
  }

  function initDrawerDropdowns() {
    if (!IS_CHAPTER) return;
    const cfg = SmartDB.getConfig();
    const sSel = document.getElementById('sdSession'), cSel = document.getElementById('sdClass');
    if (!sSel || !cSel) return;
    sSel.innerHTML = (cfg.sessions || ['2026-27']).map(s => `<option value="${s}">${s}</option>`).join('');
    sSel.value = localStorage.getItem('sc_last_sess') || cfg.activeSession || '2026-27';
    const classes = Object.keys(cfg.sections || { '9': ['A', 'B', 'C'] });
    cSel.innerHTML = classes.map(c => `<option value="${c}">Class ${c}</option>`).join('');
    cSel.value = PAGE_ID.startsWith('class12_') ? '12-Sci' : (PAGE_ID.startsWith('class11_') ? '11-Sci' : (PAGE_ID.startsWith('class10_') ? '10' : (PAGE_ID.startsWith('class9_') ? '9' : (localStorage.getItem('sc_last_cls') || '9'))));
    populateDrawerSectionChips();
    const mb = document.getElementById('sdMuteBtn'); if (mb) mb.textContent = sdMute ? '🔇' : '🔊';
  }

  window.populateDrawerSectionChips = function () {
    const cfg = SmartDB.getConfig(), cls = document.getElementById('sdClass').value;
    const secs = (cfg.sections && cfg.sections[cls]) ? cfg.sections[cls] : ['A'];
    const saved = safeParse('sc_last_secs_arr', [localStorage.getItem('sc_last_sec') || secs[0]]);
    const wrap = document.getElementById('sdSecChips');
    wrap.innerHTML = secs.map((s, idx) => {
      const on = saved.includes(s) || (saved.every(x => !secs.includes(x)) && idx === 0);
      return `<label class="sec-chip${on ? ' checked' : ''}"><input type="checkbox" value="${s}" ${on ? 'checked' : ''} onchange="this.parentElement.classList.toggle('checked',this.checked);renderStarDrawer()"> ${s}</label>`;
    }).join('');
  };

  window.toggleStarDrawer = function (open) {
    if (open && !SmartDB.isAdmin()) { openTeacherModal(); return; }
    const dr = document.getElementById('starDrawer'), bd = document.getElementById('sdBackdrop');
    if (!dr || !bd) return;
    if (open) {
      initDrawerDropdowns(); renderStarDrawer();
      dr.classList.add('open'); bd.classList.add('show');
      document.body.classList.add('sd-scroll-lock');
    } else {
      dr.classList.remove('open'); bd.classList.remove('show');
      document.body.classList.remove('sd-scroll-lock');
    }
  };
  window.setDrawerBoardMode = function (mode) {
    sdBoardMode = mode;
    renderStarDrawer();
  };

  window.setDrawerTab = function (tab) {
    sdTab = tab;
    document.getElementById('sdTabGive').classList.toggle('active', tab === 'give');
    document.getElementById('sdTabBoard').classList.toggle('active', tab === 'board');
    renderStarDrawer();
  };

  function getDrawerStarTotals(sess, cls, secsArr, chapter) {
    const chMap = {}, sessMap = {};
    const secSet = new Set(secsArr.map(String));
    SmartDB.getStars().forEach(st => {
      if (st.Session === sess && String(st.Class) === String(cls) && secSet.has(String(st.Section))) {
        const key = String(st.Section) + ':' + String(st.Roll_No).trim();
        const pts = Number(st.Stars) || 1;
        sessMap[key] = (sessMap[key] || 0) + pts;
        if (st.Chapter === chapter) chMap[key] = (chMap[key] || 0) + pts;
      }
    });
    return { chMap, sessMap };
  }

  window.renderStarDrawer = function () {
    const listEl = document.getElementById('sdList'); if (!listEl) return;
    const sess = document.getElementById('sdSession').value;
    const cls = document.getElementById('sdClass').value;
    const secs = getDrawerSelectedSections();
    localStorage.setItem('sc_last_sess', sess);
    localStorage.setItem('sc_last_cls', cls);
    localStorage.setItem('sc_last_secs_arr', JSON.stringify(secs));
    const secSet = new Set(secs);
    const isMerged = secs.length > 1;
    const chapter = detectChapterName();
    const q = (document.getElementById('sdSearch').value || '').toLowerCase().trim();

    const students = SmartDB.getStudents().filter(s =>
      s.Session === sess && String(s.Class) === String(cls) && secSet.has(String(s.Section))
    );
    const { chMap, sessMap } = getDrawerStarTotals(sess, cls, secs, chapter);

    if (students.length === 0) {
      listEl.innerHTML = `<div style="text-align:center;padding:24px 10px;color:var(--muted);font-size:0.9rem;">
        <strong>Class ${cls} (${secs.join('+')})</strong> में अभी कोई छात्र नहीं जुड़ा है।<br><br>
        <a href="attendance.html" class="sbtn primary" style="text-decoration:none;display:inline-block;">➕ Students जोड़ें</a></div>`;
      return;
    }

    if (sdTab === 'give') {
      const filtered = students.filter(s => !q || s.Name.toLowerCase().includes(q) || String(s.Roll_No).toLowerCase().includes(q));
      listEl.innerHTML = filtered.map(s => {
        const r = String(s.Roll_No).trim(), sec = String(s.Section), key = sec + ':' + r;
        const cPts = chMap[key] || 0, sPts = sessMap[key] || 0;
        const glow = (lastPickedKey === key) ? ' picked-glow' : '';
        const badge = isMerged ? `<span class="sec-mini-badge">${sec}-${r}</span>` : `Roll ${r}. `;
        const avHtml = s.Photo
          ? `<img class="sd-avatar" src="${s.Photo}" alt="${s.Name}">`
          : `<div class="sd-avatar">${(s.Name || 'S').trim().charAt(0).toUpperCase()}</div>`;
        return `<div class="sd-student-row${glow}">
          <div class="sd-st-wrap">${avHtml}<div class="sd-st-info">
            <div class="sd-st-name">${badge}${s.Name}</div>
            <div class="sd-st-meta">📘 चैप्टर: <strong style="color:var(--yellow)">${cPts}⭐</strong> &nbsp;|&nbsp; 🏆 सेशन: <strong style="color:var(--cyan)">${sPts}⭐</strong></div>
          </div></div>
          <div class="sd-st-btns">
            <button class="star-add-btn" onclick="giveLiveStar('${sec}','${r}','${s.Name.replace(/'/g, "\\'")}',1)">+1⭐</button>
            <button class="star-add-btn two" onclick="giveLiveStar('${sec}','${r}','${s.Name.replace(/'/g, "\\'")}',2)">+2⭐</button>
            <button class="star-add-btn three" onclick="giveLiveStar('${sec}','${r}','${s.Name.replace(/'/g, "\\'")}',3)">+3⭐</button>
          </div>
        </div>`;
      }).join('');
    } else {
      const ranked = students.map(s => {
        const r = String(s.Roll_No).trim(), sec = String(s.Section), key = sec + ':' + r;
        return { sec, roll: r, name: s.Name, photo: s.Photo || '', ch: chMap[key] || 0, sess: sessMap[key] || 0 };
      }).sort((a, b) => (sdBoardMode === 'chapter' ? (b.ch - a.ch) : (b.sess - a.sess)));

      listEl.innerHTML = `
        <div class="btn-row" style="margin-bottom:5px;">
          <button class="sbtn ${sdBoardMode==='chapter'?'primary':''}" style="flex:1;padding:5px 7px;font-size:0.76rem;" onclick="setDrawerBoardMode('chapter')">📘 चैप्टर टॉपर</button>
          <button class="sbtn ${sdBoardMode==='session'?'primary':''}" style="flex:1;padding:5px 7px;font-size:0.76rem;" onclick="setDrawerBoardMode('session')">🏆 सेशन टॉपर</button>
        </div>
        ${ranked.map((st, idx) => {
          const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${idx + 1}`));
          const pts = sdBoardMode === 'chapter' ? st.ch : st.sess;
          const avHtml = st.photo ? `<img class="sd-avatar" src="${st.photo}" alt="${st.name}">` : `<div class="sd-avatar">${(st.name || 'S').charAt(0).toUpperCase()}</div>`;
          return `<div class="sd-student-row">
            <div class="sd-st-wrap">${avHtml}<div class="sd-st-info">
              <div class="sd-st-name">${medal} ${st.name} <small style="color:var(--muted)">(${st.sec}-${st.roll})</small></div>
              <div class="sd-st-meta">चैप्टर: ${st.ch}⭐ | सेशन: ${st.sess}⭐</div>
            </div></div>
            <strong style="color:var(--yellow);font-size:1rem;white-space:nowrap;">${pts} ⭐</strong>
          </div>`;
        }).join('')}`;
    }
  };

  window.giveLiveStar = function (sec, roll, name, pts) {
    const sess = document.getElementById('sdSession').value, cls = document.getElementById('sdClass').value;
    const chapter = detectChapterName(), today = new Date().toISOString().slice(0, 10);
    const starRec = {
      ID: 'ST' + Date.now() + Math.floor(Math.random() * 99),
      Timestamp: new Date().toLocaleString('en-IN'), Date: today,
      Session: sess, Class: cls, Section: sec, Roll_No: roll, Student_Name: name,
      Chapter: chapter, Stars: pts, Reason: 'Live Class Answer'
    };
    SmartDB.addStarRecord(starRec);
    SmartUndo.push({
      label: `हटाया गया (−${pts}⭐) • ${name}`,
      undo: () => { SmartDB.deleteStarRecord(starRec.ID); renderStarDrawer(); },
      redo: () => { SmartDB.addStarRecord(starRec); renderStarDrawer(); }
    });
    playCelebrateChime();
    showShabashBanner(`⭐ शाबाश! ${name} (${sec}-${roll}) +${pts} Star!`, `${chapter} • Class ${cls}-${sec}`);
    renderStarDrawer();
  };

  window.pickRandomStudent = function () {
    const sess = document.getElementById('sdSession').value, cls = document.getElementById('sdClass').value;
    const secs = getDrawerSelectedSections(), secSet = new Set(secs);
    let pool = SmartDB.getStudents().filter(s => s.Session === sess && String(s.Class) === String(cls) && secSet.has(String(s.Section)));
    if (pool.length === 0) return alert('चुने गए सेक्शन में कोई छात्र नहीं है।');

    const today = new Date().toISOString().slice(0, 10);
    const todayLogs = SmartDB.getAttendance().filter(a => a.Date === today && a.Session === sess && String(a.Class) === String(cls));
    let note = 'चुनी हुई क्लास से';
    if (todayLogs.length > 0) {
      const latest = todayLogs[todayLogs.length - 1];
      const absKeys = new Set(String(latest.Absent_Keys || '').split(',').map(x => x.trim()).filter(Boolean));
      const presentPool = pool.filter(s => !absKeys.has(String(s.Section) + ':' + String(s.Roll_No).trim()));
      if (presentPool.length > 0) { pool = presentPool; note = 'आज Present छात्रों में से'; }
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    lastPickedKey = String(chosen.Section) + ':' + String(chosen.Roll_No).trim();
    playCelebrateChime();
    showShabashBanner(`🎲 अगला सवाल: ${chosen.Name} (${chosen.Section}-${chosen.Roll_No})!`, note);
    setDrawerTab('give');
  };

  window.openDrawerPodium = function () {
    const sess = document.getElementById('sdSession').value, cls = document.getElementById('sdClass').value;
    const secs = getDrawerSelectedSections(), secSet = new Set(secs), chapter = detectChapterName();
    const students = SmartDB.getStudents().filter(s => s.Session === sess && String(s.Class) === String(cls) && secSet.has(String(s.Section)));
    const { chMap, sessMap } = getDrawerStarTotals(sess, cls, secs, chapter);
    const chTop = students.map(s => ({ sec: s.Section, roll: s.Roll_No, name: s.Name, photo: s.Photo || '', pts: chMap[s.Section + ':' + String(s.Roll_No).trim()] || 0 })).sort((a, b) => b.pts - a.pts).slice(0, 3);
    const sTop = students.map(s => ({ sec: s.Section, roll: s.Roll_No, name: s.Name, photo: s.Photo || '', pts: sessMap[s.Section + ':' + String(s.Roll_No).trim()] || 0 })).sort((a, b) => b.pts - a.pts).slice(0, 3);

    const renderCards = (arr) => arr.map((st, i) => `
      <div class="podium-card rank-${i + 1}">
        <div class="podium-medal">${i === 0 ? '🥇' : (i === 1 ? '🥈' : '🥉')}</div>
        ${st.photo ? `<img src="${st.photo}" alt="${st.name}" style="width:62px;height:62px;border-radius:50%;object-fit:cover;border:2px solid var(--yellow);margin:4px auto;display:block;">` : ''}
        <div class="podium-name">${st.name}</div>
        <div style="color:var(--muted);font-size:0.86rem;">Sec ${st.sec} • Roll ${st.roll}</div>
        <div class="podium-score">${st.pts} ⭐</div>
      </div>`).join('');

    document.getElementById('podiumTitle').textContent = `🏆 Prize Winners — Class ${cls} (${secs.join('+')}) • ${sess}`;
    document.getElementById('podiumContent').innerHTML = `
      <h4 style="color:var(--cyan);margin-bottom:6px;">📘 इस चैप्टर के टॉपर्स (${chapter})</h4>
      <div class="podium-grid">${renderCards(chTop)}</div>
      <h4 style="color:var(--green);margin:18px 0 6px;">🌟 पूरे सेशन के ओवरऑल टॉपर्स (${sess})</h4>
      <div class="podium-grid">${renderCards(sTop)}</div>`;
    toggleStarDrawer(false);
    document.getElementById('podiumModal').classList.add('show');
    playCelebrateChime();
  };

  window.closeModal = (id) => { const el = document.getElementById(id); if (el) el.classList.remove('show'); };

  window.saveCloudUrlFromAdmin = function () {
    const u = document.getElementById('cloudUrlInp').value.trim();
    SmartDB.setUrl(u); SmartDB.updateSyncBadge();
    alert(u ? '✅ Cloud URL सेव हो गया!' : 'Default Cloud URL सक्रिय है।');
  };

  // ====== 5. SERVER-SIDE ADMIN AUTH (NO CLIENT PIN) ======
  function renderImpersonateBanner() {
    const bar = document.getElementById('impersonateBanner');
    if (!bar) return;
    const imp = SmartDB.getImpersonate();
    if (imp && imp.tid) {
      bar.innerHTML = `
        <span>👁️ Super Admin Viewing: <strong>${imp.name} (${imp.tid})</strong> — ${imp.school || ''}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <a href="index.html">🏠 Portal</a>
          <a href="attendance.html">📋 Attendance</a>
          <a href="teacher-diary.html">📘 Diary</a>
          <button onclick="SmartDB.stopImpersonate(true)">🔙 Return to Super Admin</button>
        </div>`;
      bar.classList.add('show');
    } else {
      bar.classList.remove('show');
    }
  }

  function applyDynamicSchoolBranding() {
    const cfg = SmartDB.getConfig();
    const h1 = document.getElementById('homeSchoolTitle') || document.querySelector('.hero h1');
    if (h1 && cfg && cfg.schoolName) {
      h1.textContent = cfg.schoolName + ' — Smart Class';
    }
    decorateTenantLinks();
  }
  window.applyDynamicSchoolBranding = applyDynamicSchoolBranding;

  function decorateTenantLinks() {
    const tid = SmartDB.getPortalTeacherId();
    if (!tid || tid === 'TCH01' || SmartDB.isSuperAdmin()) return;
    document.querySelectorAll('a[href]').forEach(a => {
      const href = a.getAttribute('href') || '';
      if (!href || href.startsWith('http') || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:') || href.includes('super-admin.html') || href.includes('?t=')) return;
      if (/\.html($|#)/.test(href)) {
        const parts = href.split('#');
        a.setAttribute('href', parts[0] + '?t=' + encodeURIComponent(tid) + (parts[1] ? '#' + parts[1] : ''));
      }
    });
  }

  window.openMySchoolQrModal = function () {
    const tid = SmartDB.getPortalTeacherId();
    const cfg = SmartDB.getConfig();
    const base = window.location.href.split('?')[0].split('#')[0].replace(/[^/]+\.html$/i, 'index.html');
    const url = tid === 'TCH01' ? base : (base + '?t=' + encodeURIComponent(tid));
    const qrSrc = 'https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=' + encodeURIComponent(url);
    const waMsg = `🏫 *${cfg.schoolName} — Smart Physics Portal*
👨‍🏫 ${cfg.teacherName}

🔗 सभी छात्र इस लिंक से 3D नोट्स, सिमुलेशन व क्विज़ पढ़ें:
${url}`;
    document.getElementById('mySchoolQrBody').innerHTML = `
      <div style="font-size:0.9rem;color:var(--cyan);font-weight:800;margin-bottom:8px;">🏫 ${cfg.schoolName} (${tid})</div>
      <img src="${qrSrc}" alt="School QR" style="width:220px;height:220px;border-radius:14px;background:#fff;padding:8px;border:3px solid var(--amber);display:block;margin:0 auto 10px;">
      <div style="font-size:0.78rem;color:var(--muted);word-break:break-all;margin-bottom:10px;">${url}</div>
      <div class="btn-row" style="justify-content:center;">
        <button class="sbtn primary" onclick="navigator.clipboard&&navigator.clipboard.writeText('${url.replace(/'/g,"\'")}');showShabashBanner('📋 School URL Copied!','')">📋 Copy Link</button>
        <a class="sbtn success" style="text-decoration:none;" target="_blank" href="https://wa.me/?text=${encodeURIComponent(waMsg)}">📲 Share on WhatsApp</a>
      </div>`;
    document.getElementById('mySchoolQrModal').classList.add('show');
  };

  window.openSuggestMasterModal = function () {
    document.getElementById('sugTitleInp').value = '';
    document.getElementById('sugBodyInp').value = '';
    document.getElementById('suggestMasterModal').classList.add('show');
  };
  window.submitMasterSuggestion = async function () {
    const title = document.getElementById('sugTitleInp').value.trim();
    const content = document.getElementById('sugBodyInp').value.trim();
    if (!title || !content) return alert('कृपया शीर्षक और विवरण दोनों भरें।');
    try {
      const res = await SmartDB.postAuthorized({
        action: 'submitSuggestion',
        chapter: detectChapterName(),
        type: 'Teacher Suggestion',
        title, payload: { content }
      });
      if (res && res.ok) {
        closeModal('suggestMasterModal');
        showShabashBanner('✅ सुझाव Master Admin को भेज दिया गया!', title);
      } else alert('❌ ' + ((res && res.error) || 'Failed'));
    } catch (e) { alert('❌ ' + e.message); }
  };

  function updateAdminUI() {
    const logged = SmartDB.isAdmin();
    const isSuper = SmartDB.isSuperAdmin();
    document.body.classList.toggle('admin-mode', logged);
    document.body.classList.toggle('super-admin-mode', isSuper);
    const tb = document.getElementById('teacherBtn');
    if (tb) {
      tb.classList.toggle('teacher-on', logged);
      tb.textContent = logged ? (isSuper ? '👑 Admin' : '👨‍🏫 Teacher') : '🔐 Admin';
    }
    const apt = document.getElementById('adminPanelTitle');
    const aps = document.getElementById('adminPanelSub');
    if (apt && aps && logged) {
      const meta = SmartDB.getAuthMeta();
      const cfg = SmartDB.getConfig();
      apt.textContent = isSuper ? '👑 Super Admin Control Panel' : `👨‍🏫 Teacher Panel (${meta.teacherId || ''})`;
      aps.textContent = `${cfg.teacherName || meta.teacherName || ''} • ${cfg.schoolName || meta.schoolName || ''}`;
    }
    renderImpersonateBanner();
    applyDynamicSchoolBranding();
    const eb = document.getElementById('inlineEditBtn');
    if (eb) eb.style.display = logged ? 'inline-block' : 'none';
    if (!logged && editModeActive) toggleInlineEdit(false);
    if (IS_CHAPTER) renderSlides();
    SmartDB.updateSyncBadge();
    if (typeof window.renderSubtopicUI === 'function') window.renderSubtopicUI();
    if (window._activeExtraTab === 'teachers') renderTeacherCornerTab();
    if (typeof window.onAdminStateChange === 'function') window.onAdminStateChange(logged);
  }
  window.updateAdminUI = updateAdminUI;

  window.openTeacherModal = function () {
    if (SmartDB.isAdmin()) {
      document.getElementById('pinChangeMsg').textContent = '';
      document.getElementById('oldPinInp').value = '';
      document.getElementById('newPinInp').value = '';
      const cu = document.getElementById('cloudUrlInp'); if (cu) cu.value = SmartDB.getUrl();
      document.getElementById('adminPanelModal').classList.add('show');
      return;
    }
    document.getElementById('pinInput').value = '';
    document.getElementById('pinErr').textContent = '';
    document.getElementById('pinModal').classList.add('show');
    setTimeout(() => document.getElementById('pinInput').focus(), 100);
  };
  window.closePinModal = () => closeModal('pinModal');

  window.checkPin = async function () {
    const lidEl = document.getElementById('loginIdInput');
    const loginId = lidEl ? lidEl.value.trim() : '';
    const val = document.getElementById('pinInput').value.trim();
    const errEl = document.getElementById('pinErr');
    const btn = document.getElementById('pinLoginBtn');
    if (!val) { errEl.textContent = 'कृपया PIN दर्ज करें।'; return; }
    btn.disabled = true; btn.textContent = 'Verifying...'; errEl.textContent = '';
    try {
      const res = await fetch(SmartDB.getUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'login', loginId: loginId, pin: val })
      });
      const data = await res.json();
      if (data && data.ok && data.token) {
        const targetTid = String(data.teacherId || 'TCH01').toUpperCase();
        SmartDB.ensureTenantCache(targetTid);
        SmartDB.setToken(data.token);
        SmartDB.setAuthMeta({
          role: data.role || 'superadmin',
          teacherId: targetTid,
          loginId: data.loginId || loginId || 'ADMIN',
          teacherName: data.teacherName || '',
          schoolName: data.schoolName || ''
        });
        closePinModal();
        updateAdminUI();
        await SmartDB.pullFromCloud(true);
        showShabashBanner(
          data.role === 'teacher' ? `👨‍🏫 स्वागत है, ${data.teacherName || targetTid}!` : '👑 Super Admin Login Successful!',
          data.schoolName || 'Secure Server Token Active'
        );
      } else {
        errEl.textContent = '❌ ' + ((data && data.error) || 'गलत Admin PIN!');
      }
    } catch (e) {
      errEl.textContent = '❌ सर्वर से कनेक्ट नहीं हो सका (इंटरनेट व Apps Script Deploy चेक करें)।';
    } finally {
      btn.disabled = false; btn.textContent = 'Login';
    }
  };

  window.logoutAdmin = async function () {
    const tok = SmartDB.getToken();
    try {
      if (tok && navigator.onLine) {
        await fetch(SmartDB.getUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'logout', token: tok }) });
      }
    } catch (e) {}
    SmartDB.setToken('');
    SmartDB.clearPrivateCache();
    closeModal('adminPanelModal');
    updateAdminUI();
    showShabashBanner('🔒 Admin Logged Out', 'सभी प्राइवेट डेटा इस ब्राउज़र से साफ कर दिया गया');
  };

  window.logoutAllDevices = async function () {
    if (!confirm('क्या आप स्मार्ट बोर्ड PC सहित सभी डिवाइस से Admin को लॉगआउट करना चाहते हैं?')) return;
    try { await SmartDB.postAuthorized({ action: 'logoutAll' }); } catch (e) {}
    SmartDB.setToken('');
    SmartDB.clearPrivateCache();
    closeModal('adminPanelModal');
    updateAdminUI();
    alert('🔒 सभी डिवाइस (Smart Board, Mobile, Laptop) से Admin सफलतापूर्वक लॉगआउट हो गया!');
  };

  window.changeAdminPin = async function () {
    const oldPin = document.getElementById('oldPinInp').value.trim();
    const newPin = document.getElementById('newPinInp').value.trim();
    const msg = document.getElementById('pinChangeMsg');
    msg.style.color = 'var(--yellow)'; msg.textContent = 'Updating on server...';
    try {
      const data = await SmartDB.postAuthorized({ action: 'changePin', oldPin, newPin });
      if (data && data.ok) {
        msg.style.color = 'var(--green)'; msg.textContent = '✅ नया PIN Google Server पर सुरक्षित रूप से सेव हो गया!';
        document.getElementById('oldPinInp').value = ''; document.getElementById('newPinInp').value = '';
      } else {
        msg.style.color = 'var(--coral)'; msg.textContent = '❌ ' + ((data && data.error) || 'PIN अपडेट नहीं हो सका');
      }
    } catch (e) {
      msg.style.color = 'var(--coral)'; msg.textContent = '❌ ' + e.message;
    }
  };

  // ====== 6. FULLSCREEN & PEN/LASER ======
  window.toggleFS = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen().catch(() => {}); };
  let penActive = false, drawMode = 'pen', isDrawing = false, penColor = '#facc15', laserSegments = [];
  let strokeHistory = [], strokeRedo = [], wbModeIdx = 0;
  const wbModes = ['', 'wb-dark', 'wb-white', 'wb-grid'];
  const wbLabels = ['📋 Board', '⬛ Dark', '⬜ White', '🟦 Grid'];

  function initDrawingCanvases() {
    const dc = document.getElementById('drawCanvas'), lc = document.getElementById('laserCanvas');
    if (!dc || !lc) return;
    if (!document.getElementById('wbSurface')) {
      const wb = document.createElement('div'); wb.id = 'wbSurface'; wb.className = 'wb-surface';
      document.body.prepend(wb);
    }
    const dctx = dc.getContext('2d'), lctx = lc.getContext('2d');
    function resize() {
      const prev = dc.width > 0 && dc.height > 0 ? dc.toDataURL() : null;
      dc.width = lc.width = window.innerWidth; dc.height = lc.height = window.innerHeight;
      if (prev && strokeHistory.length > 0) {
        const img = new Image(); img.onload = () => dctx.drawImage(img, 0, 0); img.src = prev;
      }
    }
    resize(); window.addEventListener('resize', resize);

    function pushStrokeSnap() {
      try {
        strokeHistory.push(dctx.getImageData(0, 0, dc.width, dc.height));
        if (strokeHistory.length > 25) strokeHistory.shift();
        strokeRedo = [];
      } catch (e) {}
    }
    window.undoStroke = () => {
      if (strokeHistory.length === 0) return;
      try {
        strokeRedo.push(dctx.getImageData(0, 0, dc.width, dc.height));
        const prev = strokeHistory.pop();
        dctx.putImageData(prev, 0, 0);
      } catch (e) {}
    };
    window.redoStroke = () => {
      if (strokeRedo.length === 0) return;
      try {
        strokeHistory.push(dctx.getImageData(0, 0, dc.width, dc.height));
        const nxt = strokeRedo.pop();
        dctx.putImageData(nxt, 0, 0);
      } catch (e) {}
    };

    let lastX = 0, lastY = 0;
    dc.addEventListener('pointerdown', (e) => {
      if (!penActive) return;
      isDrawing = true; lastX = e.clientX; lastY = e.clientY;
      if (drawMode !== 'laser') {
        pushStrokeSnap();
        dctx.save();
        dctx.beginPath(); dctx.moveTo(lastX, lastY);
      }
    });
    dc.addEventListener('pointermove', (e) => {
      if (!penActive || !isDrawing) return;
      if (drawMode === 'pen') {
        dctx.globalCompositeOperation = 'source-over';
        dctx.globalAlpha = 1.0;
        dctx.strokeStyle = penColor; dctx.lineWidth = 4; dctx.lineCap = 'round'; dctx.lineJoin = 'round';
        dctx.lineTo(e.clientX, e.clientY); dctx.stroke();
      } else if (drawMode === 'highlight') {
        dctx.globalCompositeOperation = 'source-over';
        dctx.globalAlpha = 0.09;
        dctx.strokeStyle = penColor; dctx.lineWidth = 22; dctx.lineCap = 'round'; dctx.lineJoin = 'round';
        dctx.lineTo(e.clientX, e.clientY); dctx.stroke();
      } else if (drawMode === 'eraser') {
        dctx.globalCompositeOperation = 'destination-out';
        dctx.globalAlpha = 1.0;
        dctx.lineWidth = 28; dctx.lineCap = 'round'; dctx.lineJoin = 'round';
        dctx.lineTo(e.clientX, e.clientY); dctx.stroke();
      } else {
        laserSegments.push({ x1: lastX, y1: lastY, x2: e.clientX, y2: e.clientY, color: penColor, born: performance.now() });
      }
      lastX = e.clientX; lastY = e.clientY;
    });
    window.addEventListener('pointerup', () => {
      if (isDrawing && drawMode !== 'laser') { try { dctx.restore(); } catch (e) {} }
      isDrawing = false;
    });
    function tickLaser(now) {
      if (laserSegments.length > 0) {
        lctx.clearRect(0, 0, lc.width, lc.height);
        laserSegments = laserSegments.filter(s => (now - s.born) < 1700);
        laserSegments.forEach(s => {
          const a = Math.max(0, 1 - (now - s.born) / 1700);
          lctx.save(); lctx.globalAlpha = a * 0.85; lctx.strokeStyle = s.color; lctx.shadowColor = s.color; lctx.shadowBlur = 12;
          lctx.lineWidth = 10; lctx.lineCap = 'round'; lctx.beginPath(); lctx.moveTo(s.x1, s.y1); lctx.lineTo(s.x2, s.y2); lctx.stroke(); lctx.restore();
        });
      }
      requestAnimationFrame(tickLaser);
    }
    requestAnimationFrame(tickLaser);
    window.clearDrawing = () => {
      pushStrokeSnap();
      dctx.clearRect(0, 0, dc.width, dc.height);
      lctx.clearRect(0, 0, lc.width, lc.height);
      laserSegments = [];
    };
  }
  window.cycleWhiteboard = () => {
    wbModeIdx = (wbModeIdx + 1) % wbModes.length;
    const wb = document.getElementById('wbSurface');
    if (wb) wb.className = 'wb-surface ' + wbModes[wbModeIdx];
    const btn = document.getElementById('wbCycleBtn');
    if (btn) btn.textContent = wbLabels[wbModeIdx];
    if (wbModeIdx === 2 && penColor === '#facc15') setPenColor('#0f172a');
    if (wbModeIdx !== 2 && penColor === '#0f172a') setPenColor('#facc15');
  };
  window.saveDrawingToVisualNotes = async function () {
    if (!SmartDB.isAdmin()) return openTeacherModal();
    if (!IS_CHAPTER) return alert('यह सुविधा किसी चैप्टर स्लाइड पर काम करती है।');
    const dc = document.getElementById('drawCanvas'); if (!dc) return;
    const out = document.createElement('canvas'); out.width = dc.width; out.height = dc.height;
    const octx = out.getContext('2d');
    octx.fillStyle = wbModeIdx === 2 ? '#f8fafc' : '#0b1324';
    octx.fillRect(0, 0, out.width, out.height);
    octx.drawImage(dc, 0, 0);
    const dataUrl = out.toDataURL('image/jpeg', 0.82);
    const idx = typeof window.currentSlide === 'number' ? window.currentSlide : 0;
    const fname = `BoardNote_S${idx + 1}_${new Date().toISOString().slice(11, 19).replace(/:/g, '')}.jpg`;
    showShabashBanner('💾 Board Note सेव हो रहा है...', fname);
    try {
      const up = await SmartDB.postAuthorized({ action: 'uploadMedia', fileName: fname, mimeType: 'image/jpeg', base64Data: dataUrl.split(',')[1] });
      const srcUrl = (up && up.ok && up.url) ? up.url : dataUrl;
      const store = getMediaStore(); if (!store[idx]) store[idx] = [];
      store[idx].push({ type: 'img', src: srcUrl, title: '📋 ' + fname, fileId: (up && up.fileId) || '' });
      saveMediaStore(store); renderSlideMedia(idx);
      showShabashBanner('✅ Board Note Visual Notes में जुड़ गया!', 'Slide ' + (idx + 1));
    } catch (err) {
      const store = getMediaStore(); if (!store[idx]) store[idx] = [];
      store[idx].push({ type: 'img', src: dataUrl, title: '📋 ' + fname });
      saveMediaStore(store); renderSlideMedia(idx);
      showShabashBanner('✅ Board Note लोकल में सेव हो गया!', 'Slide ' + (idx + 1));
    }
  };
  window.togglePen = () => {
    penActive = !penActive;
    const pb = document.getElementById('penBtn'); if (pb) pb.classList.toggle('active', penActive);
    const bar = document.getElementById('penBar'); if (bar) bar.classList.toggle('show', penActive);
    const dc = document.getElementById('drawCanvas'); if (dc) dc.classList.toggle('drawing', penActive);
    if (!penActive && wbModeIdx !== 0) { wbModeIdx = 0; const wb = document.getElementById('wbSurface'); if (wb) wb.className = 'wb-surface'; const b = document.getElementById('wbCycleBtn'); if (b) b.textContent = '📋 Board'; }
  };
  window.setDrawMode = (m) => {
    drawMode = m;
    [['modePenBtn', 'pen'], ['modeHiBtn', 'highlight'], ['modeLaserBtn', 'laser'], ['modeEraserBtn', 'eraser']].forEach(([id, k]) => {
      const el = document.getElementById(id); if (el) el.classList.toggle('active', m === k);
    });
  };
  window.setPenColor = (c, el) => { penColor = c; document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('selected')); if (el) el.classList.add('selected'); };

  // ====== 6B. DRAGGABLE & RESIZABLE SIDE-BY-SIDE FLOATING WHITEBOARD ======
  let fwbInited = false, fwbBgIdx = 0, fwbMode = 'pen', fwbColor = '#facc15', fwbDrawing = false, fwbLastX = 0, fwbLastY = 0;
  let fwbHistory = [], fwbRedo = [];
  const fwbBgs = ['dark', 'white', 'grid'];
  const fwbBgLabels = ['⬛ Dark', '⬜ White', '🟦 Grid'];

  function initFloatingWhiteboard() {
    if (fwbInited || document.getElementById('fwbWindow')) { fwbInited = true; return; }
    fwbInited = true;
    const st = document.createElement('style');
    st.textContent = `
      .fwb-win {
        display: none; position: fixed; top: 68px; right: 16px; width: 48vw; height: 74vh;
        min-width: 280px; min-height: 240px; max-width: 98vw; max-height: 92vh;
        z-index: 9500; border-radius: 16px; overflow: hidden; flex-direction: column;
        border: 2.5px solid var(--amber); box-shadow: 0 20px 55px rgba(0,0,0,0.68);
        background: #0b1324;
      }
      .fwb-win.show { display: flex; }
      .fwb-win.bg-dark { background: #0b1324; }
      .fwb-win.bg-white { background: #ffffff; }
      .fwb-win.bg-grid {
        background-color: #0b1324;
        background-image: linear-gradient(rgba(56,189,248,0.16) 1px, transparent 1px),
                          linear-gradient(90deg, rgba(56,189,248,0.16) 1px, transparent 1px);
        background-size: 28px 28px;
      }
      .fwb-head {
        display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap;
        padding: 7px 10px; background: rgba(15,23,42,0.96); border-bottom: 1.5px solid var(--border);
        cursor: move; touch-action: none; user-select: none; color: #fff;
      }
      .fwb-drag-title { font-weight: 800; font-size: 0.84rem; color: var(--yellow); display: inline-flex; align-items: center; gap: 5px; }
      .fwb-ctrl-row { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
      .fwb-btn {
        padding: 4px 8px; border-radius: 8px; border: 1px solid rgba(148,163,184,0.38);
        background: rgba(30,41,59,0.9); color: #f8fafc; font-size: 0.74rem; font-weight: 800;
        cursor: pointer; font-family: inherit;
      }
      .fwb-btn.active { background: #0ea5e9; border-color: #38bdf8; color: #fff; }
      .fwb-btn.danger { background: #dc2626; border-color: #f87171; color: #fff; }
      .fwb-subbar {
        display: flex; align-items: center; gap: 5px; flex-wrap: wrap;
        padding: 5px 10px; background: rgba(15,23,42,0.88); border-bottom: 1px solid var(--border);
      }
      .fwb-dot {
        width: 20px; height: 20px; border-radius: 50%; border: 2px solid transparent; cursor: pointer;
      }
      .fwb-dot.sel { border-color: #fff; transform: scale(1.16); box-shadow: 0 0 0 2px #0ea5e9; }
      .fwb-stage { position: relative; flex: 1; width: 100%; overflow: hidden; touch-action: none; }
      .fwb-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; cursor: crosshair; }
      .fwb-resize-grip {
        position: absolute; right: 0; bottom: 0; width: 34px; height: 34px; z-index: 10;
        cursor: nwse-resize; touch-action: none; display: grid; place-items: center;
        background: linear-gradient(135deg, transparent 45%, rgba(245,158,11,0.88) 46%);
        color: #0f172a; font-weight: 900; font-size: 0.85rem; user-select: none;
      }
    `;
    document.head.appendChild(st);

    const win = document.createElement('div');
    win.id = 'fwbWindow';
    win.className = 'fwb-win bg-dark';
    win.innerHTML = `
      <div class="fwb-head" id="fwbDragHandle" title="पकड़कर कहीं भी खिसकाएँ (Drag Whiteboard)">
        <span class="fwb-drag-title">⠿ 🪟 Whiteboard (खिसकाएँ)</span>
        <div class="fwb-ctrl-row" onpointerdown="event.stopPropagation()">
          <button class="fwb-btn" onclick="setFwbPreset('S')" title="Small 40%">S</button>
          <button class="fwb-btn" onclick="setFwbPreset('M')" title="Half Split 50%">½ Split</button>
          <button class="fwb-btn" onclick="setFwbPreset('L')" title="Large 72%">L</button>
          <button class="fwb-btn" onclick="setFwbPreset('F')" title="Full Screen">⛶ Full</button>
          <button class="fwb-btn" id="fwbBgBtn" onclick="cycleFwbBg()">⬛ Dark</button>
          <button class="fwb-btn danger" onclick="toggleFloatingWhiteboard(false)">✖</button>
        </div>
      </div>
      <div class="fwb-subbar">
        <button class="fwb-btn active" id="fwbPenBtn" onclick="setFwbMode('pen')">✏️ Pen</button>
        <button class="fwb-btn" id="fwbHiBtn" onclick="setFwbMode('highlight')">🖍️</button>
        <button class="fwb-btn" id="fwbErBtn" onclick="setFwbMode('eraser')">🧽</button>
        <span class="fwb-dot sel" style="background:#facc15" onclick="setFwbColor('#facc15',this)"></span>
        <span class="fwb-dot" style="background:#38bdf8" onclick="setFwbColor('#38bdf8',this)"></span>
        <span class="fwb-dot" style="background:#fb7185" onclick="setFwbColor('#fb7185',this)"></span>
        <span class="fwb-dot" style="background:#34d399" onclick="setFwbColor('#34d399',this)"></span>
        <span class="fwb-dot" style="background:#0f172a;border-color:#94a3b8" onclick="setFwbColor('#0f172a',this)"></span>
        <span class="fwb-dot" style="background:#ffffff;border-color:#94a3b8" onclick="setFwbColor('#ffffff',this)"></span>
        <button class="fwb-btn" onclick="undoFwbStroke()">↩️</button>
        <button class="fwb-btn" onclick="redoFwbStroke()">↪️</button>
        <button class="fwb-btn" onclick="clearFwbCanvas()">🧹 Clear</button>
        <button class="fwb-btn admin-only" onclick="saveFwbToVisualNotes()" title="Save to Slide Visual Notes">💾 Save</button>
      </div>
      <div class="fwb-stage" id="fwbStage">
        <canvas class="fwb-canvas" id="fwbCanvas"></canvas>
        <div class="fwb-resize-grip" id="fwbResizeGrip" title="छोटा/बड़ा करने के लिए खींचें (Drag to Resize)">⤡</div>
      </div>`;
    document.body.appendChild(win);

    const cv = document.getElementById('fwbCanvas');
    const ctx = cv.getContext('2d');

    function syncFwbCanvasSize(preserve = true) {
      const stage = document.getElementById('fwbStage');
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const nw = Math.max(100, Math.round(rect.width)), nh = Math.max(100, Math.round(rect.height));
      if (cv.width === nw && cv.height === nh) return;
      const snap = (preserve && cv.width > 0 && cv.height > 0) ? cv.toDataURL() : null;
      cv.width = nw; cv.height = nh;
      if (snap) {
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0);
        img.src = snap;
      }
    }
    window._syncFwbCanvasSize = syncFwbCanvasSize;

    function pushFwbSnap() {
      try {
        fwbHistory.push(ctx.getImageData(0, 0, cv.width, cv.height));
        if (fwbHistory.length > 25) fwbHistory.shift();
        fwbRedo = [];
      } catch (e) {}
    }
    window.undoFwbStroke = () => {
      if (!fwbHistory.length) return;
      try { fwbRedo.push(ctx.getImageData(0, 0, cv.width, cv.height)); ctx.putImageData(fwbHistory.pop(), 0, 0); } catch (e) {}
    };
    window.redoFwbStroke = () => {
      if (!fwbRedo.length) return;
      try { fwbHistory.push(ctx.getImageData(0, 0, cv.width, cv.height)); ctx.putImageData(fwbRedo.pop(), 0, 0); } catch (e) {}
    };
    window.clearFwbCanvas = () => { pushFwbSnap(); ctx.clearRect(0, 0, cv.width, cv.height); };

    // Drawing events on floating whiteboard canvas
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (cv.setPointerCapture) { try { cv.setPointerCapture(e.pointerId); } catch (ex) {} }
      const r = cv.getBoundingClientRect();
      fwbDrawing = true; fwbLastX = e.clientX - r.left; fwbLastY = e.clientY - r.top;
      pushFwbSnap();
      ctx.save(); ctx.beginPath(); ctx.moveTo(fwbLastX, fwbLastY);
    });
    cv.addEventListener('pointermove', (e) => {
      if (!fwbDrawing) return;
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (fwbMode === 'pen') {
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        ctx.strokeStyle = fwbColor; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      } else if (fwbMode === 'highlight') {
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.14;
        ctx.strokeStyle = fwbColor; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      } else {
        ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = 1;
        ctx.lineWidth = 28; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      }
      ctx.lineTo(x, y); ctx.stroke();
      fwbLastX = x; fwbLastY = y;
    });
    const endFwbDraw = () => { if (fwbDrawing) { try { ctx.restore(); } catch (e) {} fwbDrawing = false; } };
    cv.addEventListener('pointerup', endFwbDraw);
    cv.addEventListener('pointercancel', endFwbDraw);

    // Drag to Move Whiteboard
    const dragH = document.getElementById('fwbDragHandle');
    let dragging = false, dOffX = 0, dOffY = 0;
    dragH.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      const r = win.getBoundingClientRect();
      win.style.left = r.left + 'px'; win.style.top = r.top + 'px'; win.style.right = 'auto';
      dOffX = e.clientX - r.left; dOffY = e.clientY - r.top;
      if (dragH.setPointerCapture) { try { dragH.setPointerCapture(e.pointerId); } catch (ex) {} }
    });
    dragH.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const nx = Math.max(0, Math.min(window.innerWidth - 120, e.clientX - dOffX));
      const ny = Math.max(0, Math.min(window.innerHeight - 60, e.clientY - dOffY));
      win.style.left = nx + 'px'; win.style.top = ny + 'px';
    });
    dragH.addEventListener('pointerup', () => { dragging = false; });
    dragH.addEventListener('pointercancel', () => { dragging = false; });

    // Drag Corner Grip to Resize Whiteboard
    const grip = document.getElementById('fwbResizeGrip');
    let resizing = false, rStartX = 0, rStartY = 0, rStartW = 0, rStartH = 0;
    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      resizing = true;
      const r = win.getBoundingClientRect();
      win.style.left = r.left + 'px'; win.style.top = r.top + 'px'; win.style.right = 'auto';
      rStartX = e.clientX; rStartY = e.clientY; rStartW = r.width; rStartH = r.height;
      if (grip.setPointerCapture) { try { grip.setPointerCapture(e.pointerId); } catch (ex) {} }
    });
    grip.addEventListener('pointermove', (e) => {
      if (!resizing) return;
      const nw = Math.max(280, Math.min(window.innerWidth - 12, rStartW + (e.clientX - rStartX)));
      const nh = Math.max(240, Math.min(window.innerHeight - 20, rStartH + (e.clientY - rStartY)));
      win.style.width = nw + 'px'; win.style.height = nh + 'px';
    });
    const endResize = () => { if (resizing) { resizing = false; syncFwbCanvasSize(true); } };
    grip.addEventListener('pointerup', endResize);
    grip.addEventListener('pointercancel', endResize);
  }

  window.toggleFloatingWhiteboard = function (force) {
    initFloatingWhiteboard();
    const win = document.getElementById('fwbWindow'); if (!win) return;
    const open = typeof force === 'boolean' ? force : !win.classList.contains('show');
    if (open) {
      // Turn off full-screen drawing canvas so notes on the left remain scrollable/clickable!
      if (penActive) togglePen();
      win.classList.add('show');
      setTimeout(() => { if (window._syncFwbCanvasSize) window._syncFwbCanvasSize(true); }, 50);
    } else {
      win.classList.remove('show');
    }
    const fb = document.getElementById('wbFloatBtn');
    if (fb) fb.classList.toggle('active', open);
  };
  window.setFwbPreset = function (sz) {
    const win = document.getElementById('fwbWindow'); if (!win) return;
    if (sz === 'S') { win.style.width = '38vw'; win.style.height = '62vh'; win.style.top = '72px'; win.style.right = '14px'; win.style.left = 'auto'; }
    else if (sz === 'M') { win.style.width = '50vw'; win.style.height = '80vh'; win.style.top = '64px'; win.style.right = '10px'; win.style.left = 'auto'; }
    else if (sz === 'L') { win.style.width = '72vw'; win.style.height = '84vh'; win.style.top = '60px'; win.style.right = '10px'; win.style.left = 'auto'; }
    else if (sz === 'F') { win.style.width = '96vw'; win.style.height = '88vh'; win.style.top = '56px'; win.style.left = '2vw'; win.style.right = 'auto'; }
    setTimeout(() => { if (window._syncFwbCanvasSize) window._syncFwbCanvasSize(true); }, 40);
  };
  window.cycleFwbBg = function () {
    const win = document.getElementById('fwbWindow'); if (!win) return;
    fwbBgIdx = (fwbBgIdx + 1) % fwbBgs.length;
    win.classList.remove('bg-dark', 'bg-white', 'bg-grid');
    win.classList.add('bg-' + fwbBgs[fwbBgIdx]);
    const b = document.getElementById('fwbBgBtn'); if (b) b.textContent = fwbBgLabels[fwbBgIdx];
    if (fwbBgs[fwbBgIdx] === 'white' && fwbColor === '#facc15') setFwbColor('#0f172a');
    if (fwbBgs[fwbBgIdx] !== 'white' && fwbColor === '#0f172a') setFwbColor('#facc15');
  };
  window.setFwbMode = function (m) {
    fwbMode = m;
    [['fwbPenBtn', 'pen'], ['fwbHiBtn', 'highlight'], ['fwbErBtn', 'eraser']].forEach(([id, k]) => {
      const el = document.getElementById(id); if (el) el.classList.toggle('active', m === k);
    });
  };
  window.setFwbColor = function (c, el) {
    fwbColor = c;
    document.querySelectorAll('#fwbWindow .fwb-dot').forEach(d => d.classList.remove('sel'));
    if (el) el.classList.add('sel');
  };
  window.saveFwbToVisualNotes = async function () {
    if (!SmartDB.isAdmin()) return openTeacherModal();
    if (!IS_CHAPTER) return alert('यह सुविधा किसी चैप्टर स्लाइड पर काम करती है।');
    const cv = document.getElementById('fwbCanvas'); if (!cv) return;
    const out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height;
    const octx = out.getContext('2d');
    octx.fillStyle = fwbBgs[fwbBgIdx] === 'white' ? '#ffffff' : '#0b1324';
    octx.fillRect(0, 0, out.width, out.height);
    octx.drawImage(cv, 0, 0);
    const dataUrl = out.toDataURL('image/jpeg', 0.82);
    const idx = typeof window.currentSlide === 'number' ? window.currentSlide : 0;
    const fname = `SplitBoard_S${idx + 1}_${new Date().toISOString().slice(11, 19).replace(/:/g, '')}.jpg`;
    showShabashBanner('💾 Whiteboard Note सेव हो रहा है...', fname);
    try {
      const up = await SmartDB.postAuthorized({ action: 'uploadMedia', fileName: fname, mimeType: 'image/jpeg', base64Data: dataUrl.split(',')[1] });
      const srcUrl = (up && up.ok && up.url) ? up.url : dataUrl;
      const store = getMediaStore(); if (!store[idx]) store[idx] = [];
      store[idx].push({ type: 'img', src: srcUrl, title: '🪟 ' + fname, fileId: (up && up.fileId) || '' });
      saveMediaStore(store); renderSlideMedia(idx);
      showShabashBanner('✅ Whiteboard Note Visual Notes में जुड़ गया!', 'Slide ' + (idx + 1));
    } catch (err) {
      const store = getMediaStore(); if (!store[idx]) store[idx] = [];
      store[idx].push({ type: 'img', src: dataUrl, title: '🪟 ' + fname });
      saveMediaStore(store); renderSlideMedia(idx);
      showShabashBanner('✅ Whiteboard Note लोकल में सेव हो गया!', 'Slide ' + (idx + 1));
    }
  };

  // ====== 7. INLINE TEXT EDITING + CLOUD SYNC + UNDO (ANCHORED & AUTO-HEAL SHIFT GUARD) ======
  let editModeActive = false, preEditSnapshot = null;
  function computeStableEditId(el) {
    const sl = el.closest('.slide');
    const allSlides = Array.from(document.querySelectorAll('.slide'));
    const sIdx = sl ? allSlides.indexOf(sl) : 0;
    const role = el.classList.contains('qa-q') ? 'qaq'
      : (el.classList.contains('qa-sol') ? 'qasol'
      : (el.classList.contains('hw-box') ? 'hw'
      : (el.classList.contains('copy-box') ? 'copy' : 'box')));
    const scope = sl || document;
    const sel = role === 'qaq' ? '.qa-card:not(.custom-qa-item) .qa-q'
      : (role === 'qasol' ? '.qa-card:not(.custom-qa-item) .qa-sol'
      : (role === 'hw' ? '.hw-box'
      : (role === 'copy' ? '.copy-box' : '.box:not(.custom-note-box)')));
    const siblings = Array.from(scope.querySelectorAll(sel));
    const localIdx = Math.max(0, siblings.indexOf(el));
    return `v2_s${sIdx}_${role}_${localIdx}`;
  }
  function isCorruptedShiftedEdit(el, savedHtml, isLegacy) {
    if (!savedHtml || typeof savedHtml !== 'string') return true;
    // Guard 1: Never inject a Question (has qa-tag / Q1. / EN pill) into a .qa-sol answer slot!
    if (el.classList.contains('qa-sol') && (/class=["'][^"']*qa-tag/.test(savedHtml) || /toggleCardEnglish/.test(savedHtml) || /<strong>\s*Q\d+\./i.test(savedHtml))) return true;
    // Guard 2: Never inject a plain Answer (missing qa-tag & Q#) into a .qa-q question slot that originally had qa-tag!
    if (el.classList.contains('qa-q') && el.querySelector('.qa-tag') && !/class=["'][^"']*qa-tag/.test(savedHtml)) return true;
    // Guard 3: Never inject Q&A HTML into a regular .box or .hw-box
    if ((el.classList.contains('box') || el.classList.contains('hw-box')) && /class=["'][^"']*qa-tag/.test(savedHtml)) return true;
    // Guard 4: For legacy sequential ed_* keys, verify tag structure still matches (prevents shifted edits from older page versions)
    if (isLegacy && el.classList.contains('box') && el.querySelector('.box-tag') && !/class=["'][^"']*box-tag/.test(savedHtml)) return true;
    return false;
  }
  function applySavedHtmlSafely(el, savedHtml) {
    const existingSubBar = Array.from(el.children).find(c => c.classList && c.classList.contains('subtopic-bar'));
    const tmp = document.createElement('div');
    tmp.innerHTML = savedHtml;
    tmp.querySelectorAll('.subtopic-bar, .card-zoom-btn').forEach(n => n.remove());
    el.innerHTML = tmp.innerHTML;
    if (existingSubBar) el.insertBefore(existingSubBar, el.firstChild);
  }
  function initEditableBlocks() {
    if (!IS_CHAPTER) return;
    const saved = safeParse('sc_edits_' + PAGE_ID, {});
    const legacyKeys = Object.keys(saved).filter(k => /^ed_\d+$/.test(k));
    const ignoreLegacyDump = legacyKeys.length >= 6;
    document.querySelectorAll('.box:not(.custom-note-box), .copy-box, .hw-box, .qa-card:not(.custom-qa-item) .qa-q, .qa-card:not(.custom-qa-item) .qa-sol').forEach((el, idx) => {
      const stableId = computeStableEditId(el);
      const legacyId = 'ed_' + idx;
      el.setAttribute('data-edit-id', stableId);
      if (saved[stableId] && !isCorruptedShiftedEdit(el, saved[stableId], false)) {
        applySavedHtmlSafely(el, saved[stableId]);
      } else if (!ignoreLegacyDump && saved[legacyId] && !isCorruptedShiftedEdit(el, saved[legacyId], true)) {
        applySavedHtmlSafely(el, saved[legacyId]);
      }
    });
  }
  function flattenFracsForEdit(container) {
    container.querySelectorAll('.m-frac').forEach(fr => {
      const num = (fr.querySelector('.m-num') && fr.querySelector('.m-num').textContent) || '';
      const den = (fr.querySelector('.m-den') && fr.querySelector('.m-den').textContent) || '';
      const txt = document.createTextNode(num + '/' + den);
      fr.parentNode.replaceChild(txt, fr);
    });
  }
  let _editOrigHtmlMap = {};
  window.cancelInlineEdit = function () {
    const targets = document.querySelectorAll('[data-edit-id]');
    targets.forEach(el => {
      if (_editOrigHtmlMap[el.getAttribute('data-edit-id')] !== undefined) {
        el.innerHTML = _editOrigHtmlMap[el.getAttribute('data-edit-id')];
      }
      el.removeAttribute('contenteditable');
    });
    _editOrigHtmlMap = {};
    editModeActive = false;
    document.body.classList.remove('editing-active');
    const eb = document.getElementById('inlineEditBtn');
    if (eb) { eb.classList.remove('edit-on'); eb.textContent = '✏️ Edit Text'; }
    attachZoomButtons();
    if (typeof window.formatPhysicsMath === 'function') window.formatPhysicsMath(document.querySelector('main'));
    showShabashBanner('✖ Edit Cancelled', 'कोई बदलाव सेव नहीं किया गया');
  };
  window.toggleInlineEdit = function (force) {
    if (!SmartDB.isAdmin() && force !== false) return;
    const nextState = (typeof force === 'boolean') ? force : !editModeActive;
    const targets = document.querySelectorAll('[data-edit-id]');
    if (nextState) {
      if (editModeActive) return;
      editModeActive = true;
      document.body.classList.add('editing-active');
      const eb = document.getElementById('inlineEditBtn');
      if (eb) { eb.classList.add('edit-on'); eb.textContent = '💾 Save Edits'; }
      preEditSnapshot = JSON.parse(JSON.stringify(safeParse('sc_edits_' + PAGE_ID, {})));
      _editOrigHtmlMap = {};
      targets.forEach(el => {
        const eid = el.getAttribute('data-edit-id');
        _editOrigHtmlMap[eid] = el.innerHTML;
        flattenFracsForEdit(el);
        el.setAttribute('contenteditable', 'true');
        el.querySelectorAll('.subtopic-bar, .card-zoom-btn').forEach(b => b.setAttribute('contenteditable', 'false'));
      });
    } else {
      if (!editModeActive) return;
      editModeActive = false;
      document.body.classList.remove('editing-active');
      const eb = document.getElementById('inlineEditBtn');
      if (eb) { eb.classList.remove('edit-on'); eb.textContent = '✏️ Edit Text'; }
      const saved = safeParse('sc_edits_' + PAGE_ID, {});
      targets.forEach(el => {
        el.removeAttribute('contenteditable');
        el.querySelectorAll('.subtopic-bar, .card-zoom-btn').forEach(b => b.removeAttribute('contenteditable'));
        const eid = el.getAttribute('data-edit-id');
        const cl = el.cloneNode(true);
        cl.querySelectorAll('.card-zoom-btn, .subtopic-bar').forEach(b => b.remove());
        const origEl = document.createElement('div');
        origEl.innerHTML = _editOrigHtmlMap[eid] || '';
        origEl.querySelectorAll('.card-zoom-btn, .subtopic-bar').forEach(b => b.remove());
        flattenFracsForEdit(origEl);
        if (cl.innerHTML.trim() !== origEl.innerHTML.trim()) {
          saved[eid] = cl.innerHTML;
        }
      });
      _editOrigHtmlMap = {};
      const newSnap = JSON.parse(JSON.stringify(saved));
      const oldSnap = preEditSnapshot || {};
      localStorage.setItem('sc_edits_' + PAGE_ID, JSON.stringify(newSnap));
      SmartDB.syncContent(PAGE_ID, 'edits', newSnap);
      attachZoomButtons();
      if (typeof window.formatPhysicsMath === 'function') window.formatPhysicsMath(document.querySelector('main'));
      if (JSON.stringify(oldSnap) !== JSON.stringify(newSnap)) {
        SmartUndo.push({
          label: 'Text Edit',
          undo: () => { localStorage.setItem('sc_edits_' + PAGE_ID, JSON.stringify(oldSnap)); SmartDB.syncContent(PAGE_ID, 'edits', oldSnap); location.reload(); },
          redo: () => { localStorage.setItem('sc_edits_' + PAGE_ID, JSON.stringify(newSnap)); SmartDB.syncContent(PAGE_ID, 'edits', newSnap); location.reload(); }
        });
      }
    }
  };
  window.resetPageEdits = async function () {
    if (!confirm('क्या इस चैप्टर के सभी टेक्स्ट एडिट्स रीसेट करने हैं? (Google Sheet से भी साफ़ होगा)')) return;
    localStorage.removeItem('sc_edits_' + PAGE_ID);
    showShabashBanner('⏳ Google Sheet से पुराने एडिट्स साफ़ हो रहे हैं...', '');
    try {
      if (SmartDB.getUrl() && SmartDB.isAdmin() && navigator.onLine) {
        await SmartDB.postAuthorized({ action: 'saveContentSync', Page_Key: PAGE_ID, Data_Type: 'edits', JSON_Payload: '{}' });
      } else {
        SmartDB.syncContent(PAGE_ID, 'edits', {});
      }
    } catch (e) {
      SmartDB.syncContent(PAGE_ID, 'edits', {});
    }
    location.reload();
  };

  // ====== 8. STEP 2B: CUSTOM NOTE BOXES ON EVERY TEACHING SLIDE ======
  function getCustomBoxes() { return safeParse('sc_boxes_' + PAGE_ID, {}); }
  function saveCustomBoxes(store) {
    localStorage.setItem('sc_boxes_' + PAGE_ID, JSON.stringify(store));
    SmartDB.syncContent(PAGE_ID, 'custom_boxes', store);
    SmartDB.logActivity('Content', `📦 Custom Note Box Updated (${detectChapterName()})`, PAGE_ID);
  }
  function injectAddBoxButtons() {
    if (!IS_CHAPTER) return;
    document.querySelectorAll('.slide').forEach((slide, idx) => {
      const col = slide.querySelector('.notes-col');
      if (!col || col.querySelector('.add-box-bar')) return;
      const bar = document.createElement('div');
      bar.className = 'add-block-bar add-box-bar';
      bar.innerHTML = `<button class="add-dashed-btn" onclick="openAddBoxModal(${idx})">➕ नया नोट्स बॉक्स जोड़ें (Add Definition / Formula / Example)</button>`;
      col.appendChild(bar);
    });
  }
  function renderCustomBoxes() {
    if (!IS_CHAPTER) return;
    const store = getCustomBoxes();
    document.querySelectorAll('.slide').forEach((slide, idx) => {
      const col = slide.querySelector('.notes-col'); if (!col) return;
      col.querySelectorAll('.custom-note-box').forEach(n => n.remove());
      const bar = col.querySelector('.add-box-bar');
      (store[idx] || []).forEach((b, bi) => {
        const cls = b.type === 'formula' ? ' formula' : (b.type === 'example' ? ' example' : (b.type === 'alert' ? ' alert' : ''));
        const div = document.createElement('div');
        div.className = 'box custom-note-box' + cls;
        const revBtn = b.hiddenBox ? `<button type="button" class="en-pill-btn" style="border-color:var(--green);color:var(--green);" onclick="toggleEyeBoxBody(this)">👁️ देखें</button>` : '';
        const bodyHtml = b.hiddenBox
          ? `<div class="eye-reveal-body"><p>${String(b.hi || '').replace(/\n/g, '<br>')}</p>${b.revealText ? `<p style="color:var(--yellow);margin-top:4px;"><strong>💡 उत्तर:</strong> ${String(b.revealText).replace(/\n/g, '<br>')}</p>` : ''}</div>`
          : `<p>${String(b.hi || '').replace(/\n/g, '<br>')}</p>${b.revealText ? `<button type="button" class="en-pill-btn" style="margin-top:4px;" onclick="toggleEyeBoxBody(this)">👁️ Hint/Ans</button><div class="eye-reveal-body">${String(b.revealText).replace(/\n/g, '<br>')}</div>` : ''}`;
        div.innerHTML = `
          <button class="custom-del-btn" title="Move to Recycle Bin" onclick="deleteCustomBox(${idx},${bi})">🗑️</button>
          <span class="box-tag">${b.title || '📘 Extra Note'} ${revBtn} ${b.en ? '<button class="en-pill-btn" onclick="toggleCardEnglish(this)">🌐 EN</button>' : ''}</span>
          ${bodyHtml}
          ${b.en ? `<div class="en-block">${String(b.en).replace(/\n/g, '<br>')}</div>` : ''}`;
        if (bar) col.insertBefore(div, bar); else col.appendChild(div);
      });
    });
    attachZoomButtons();
    if (typeof window.formatPhysicsMath === 'function') window.formatPhysicsMath(document.querySelector('main'));
  }
  window.toggleEyeBoxBody = function (btn) {
    const card = btn.closest('.box, .qa-card, .hw-box');
    const body = card && card.querySelector('.eye-reveal-body');
    if (!body) return;
    const open = body.classList.toggle('open');
    btn.textContent = open ? '🙈 छिपाएं' : '👁️ देखें';
  };
  window.openAddBoxModal = function (idx) {
    document.getElementById('boxSlideIdx').value = idx;
    document.getElementById('boxTypeInp').value = 'def';
    document.getElementById('boxTitleInp').value = '';
    document.getElementById('boxHiInp').value = '';
    document.getElementById('boxEnInp').value = '';
    const hc = document.getElementById('boxHiddenChk');
    if (hc) { hc.checked = false; hc.parentElement.classList.remove('checked'); }
    const rw = document.getElementById('boxRevealWrap'); if (rw) rw.style.display = 'none';
    const ri = document.getElementById('boxRevealInp'); if (ri) ri.value = '';
    document.getElementById('addBoxModal').classList.add('show');
    attachSymbolPalettes();
  };
  window.saveNewNoteBox = function () {
    const idx = +document.getElementById('boxSlideIdx').value;
    const type = document.getElementById('boxTypeInp').value;
    const title = document.getElementById('boxTitleInp').value.trim() || '📘 Extra Note';
    const hi = document.getElementById('boxHiInp').value.trim();
    const en = document.getElementById('boxEnInp').value.trim();
    const hiddenBox = !!(document.getElementById('boxHiddenChk') && document.getElementById('boxHiddenChk').checked);
    const revealText = (document.getElementById('boxRevealInp') && document.getElementById('boxRevealInp').value.trim()) || '';
    if (!hi) return alert('कृपया हिंदी में टेक्स्ट लिखें।');
    const store = getCustomBoxes();
    const prev = JSON.parse(JSON.stringify(store));
    if (!store[idx]) store[idx] = [];
    store[idx].push({ type, title, hi, en, hiddenBox, revealText });
    const next = JSON.parse(JSON.stringify(store));
    saveCustomBoxes(next); renderCustomBoxes(); closeModal('addBoxModal');
    SmartUndo.push({
      label: 'Add Note Box',
      undo: () => { saveCustomBoxes(prev); renderCustomBoxes(); },
      redo: () => { saveCustomBoxes(next); renderCustomBoxes(); }
    });
  };
  window.deleteCustomBox = function (idx, bi) {
    if (!confirm('क्या इस नोट्स बॉक्स को Recycle Bin में भेजना है?')) return;
    const store = getCustomBoxes();
    const prev = JSON.parse(JSON.stringify(store));
    const removed = store[idx] && store[idx].splice(bi, 1)[0];
    const next = JSON.parse(JSON.stringify(store));
    if (removed) SmartDB.addToBinLocal('Custom_Note_Box', `Note Box (${detectChapterName()}): ${removed.title}`, { pageId: PAGE_ID, slideIdx: idx, item: removed });
    saveCustomBoxes(next); renderCustomBoxes();
    SmartUndo.push({
      label: 'Delete Note Box',
      undo: () => { saveCustomBoxes(prev); renderCustomBoxes(); },
      redo: () => { saveCustomBoxes(next); renderCustomBoxes(); }
    });
  };

  // ====== 9. STEP 2B: MARK TAUGHT (1-TAP DIARY LOGGER ON EVERY SLIDE) ======
  function injectMarkTaughtButtons() {
    if (!IS_CHAPTER) return;
    document.querySelectorAll('.slide').forEach((slide, idx) => {
      const tools = slide.querySelector('.header-right-tools');
      if (!tools || tools.querySelector('.taught-btn')) return;
      const btn = document.createElement('button');
      btn.className = 'taught-btn';
      btn.textContent = '✅ Mark Taught';
      btn.onclick = () => openMarkTaughtModal(idx);
      tools.insertBefore(btn, tools.firstChild);
    });
  }
  window.openMarkTaughtModal = function (idx) {
    const slide = document.querySelectorAll('.slide')[idx];
    const topic = (slide.querySelector('.slide-heading h2') || {}).textContent || '';
    const hwItems = Array.from(slide.querySelectorAll('.hw-box li')).map(li => li.childNodes[0].textContent.trim()).filter(Boolean);
    const cfg = SmartDB.getConfig(), classes = Object.keys(cfg.sections || { '9': ['A', 'B', 'C'] });
    document.getElementById('mtDate').value = new Date().toISOString().slice(0, 10);
    const cSel = document.getElementById('mtClass');
    cSel.innerHTML = classes.map(c => `<option value="${c}">Class ${c}</option>`).join('');
    cSel.value = PAGE_ID.startsWith('class12_') ? '12-Sci' : (PAGE_ID.startsWith('class11_') ? '11-Sci' : (PAGE_ID.startsWith('class10_') ? '10' : (PAGE_ID.startsWith('class9_') ? '9' : (localStorage.getItem('sc_last_cls') || '9'))));
    renderMtSectionChips();
    document.getElementById('mtTopic').value = topic;
    document.getElementById('mtHw').value = hwItems.join(' | ');
    document.getElementById('markTaughtModal').classList.add('show');
  };
  window.renderMtSectionChips = function () {
    const cfg = SmartDB.getConfig(), cls = document.getElementById('mtClass').value;
    const secs = (cfg.sections && cfg.sections[cls]) ? cfg.sections[cls] : ['A'];
    const act = getActiveTeachingCtx();
    const pre = (String(act.cls) === String(cls) && act.secs.length) ? act.secs : [secs[0]];
    document.getElementById('mtSecChips').innerHTML = secs.map((s, i) => {
      const on = pre.includes(s) || (pre.every(x => !secs.includes(x)) && i === 0);
      return `<label class="sec-chip${on ? ' checked' : ''}"><input type="checkbox" value="${s}" ${on ? 'checked' : ''} onchange="this.parentElement.classList.toggle('checked',this.checked)"> Sec ${s}</label>`;
    }).join('');
  };
  window.saveMarkTaught = function () {
    const cfg = SmartDB.getConfig();
    const secs = Array.from(document.querySelectorAll('#mtSecChips input:checked')).map(i => i.value);
    if (secs.length === 0) return alert('कम से कम 1 सेक्शन चुनें।');
    const cls = document.getElementById('mtClass').value;
    const sess = localStorage.getItem('sc_last_sess') || cfg.activeSession || '2026-27';
    const secStudents = SmartDB.getStudents().filter(s => s.Session === sess && String(s.Class) === String(cls) && secs.includes(String(s.Section)));
    const rec = {
      Log_ID: 'ATT_' + Date.now(),
      Date: document.getElementById('mtDate').value,
      Period: document.getElementById('mtPeriod').value,
      Class_Type: document.getElementById('mtType').value,
      Session: sess, Class: cls, Sections: secs.join('+'),
      Chapter: detectChapterName(),
      Topic_Taught: document.getElementById('mtTopic').value.trim(),
      Homework: document.getElementById('mtHw').value.trim(),
      Absent_Keys: '',
      Present_Count: secStudents.length,
      Total_Count: secStudents.length
    };
    SmartDB.saveAttendanceRecord(rec);
    const activeSl = typeof window.currentSlide === 'number' ? window.currentSlide : 0;
    recordSectionLastTaught(sess, cls, secs, activeSl, rec.Topic_Taught, true);
    closeModal('markTaughtModal');
    showShabashBanner('✅ Teacher Diary में सेव हो गया!', `Class ${cls} (${rec.Sections}) • ${rec.Period} Period`);
  };

  // ====== 10. CARD SPOTLIGHT ZOOM (DELEGATED — WORKS EVEN AFTER CLOUD SYNC!) ======
  function openCardSpotlight(card) {
    if (!card) return;
    const modal = document.getElementById('spotlightModal'), body = document.getElementById('spotlightBody');
    if (!modal || !body) return;
    const clone = card.cloneNode(true);
    const sol = clone.querySelector('.qa-sol'); if (sol) sol.classList.add('open');
    clone.querySelectorAll('.card-zoom-btn, .custom-del-btn, .subtopic-bar').forEach(b => b.remove());
    body.innerHTML = '';
    body.appendChild(clone);
    modal.classList.add('show');
  }
  if (!window._scZoomDelegated) {
    window._scZoomDelegated = true;
    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('.card-zoom-btn') : null;
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const card = btn.closest('.box, .copy-box, .hw-box, .qa-card');
      openCardSpotlight(card);
    });
  }
  function attachZoomButtons() {
    document.querySelectorAll('.box, .copy-box, .hw-box, .qa-card').forEach(card => {
      if (card.closest('#spotlightBody')) return;
      const existing = card.querySelector('.card-zoom-btn');
      if (existing) { existing.type = 'button'; return; }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card-zoom-btn';
      btn.title = 'Fullscreen TV Zoom';
      btn.textContent = '⛶';
      card.appendChild(btn);
    });
  }

  // ====== 11. VISUAL NOTES & DIRECT ANIMATION FILE UPLOAD (GOOGLE DRIVE) ======
  function getMediaStore() { return safeParse('sc_media_' + PAGE_ID, {}); }
  function saveMediaStore(data) {
    try {
      localStorage.setItem('sc_media_' + PAGE_ID, JSON.stringify(data));
      SmartDB.syncContent(PAGE_ID, 'media', data);
      return true;
    } catch (e) { alert('⚠️ लोकल स्टोरेज भर गया है।'); return false; }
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
            <button class="sbtn amber admin-only" onclick="openAddAnim(${idx})">+ 🎬 Animation / File</button>
            <button class="sbtn admin-only" id="mediaLockBtn_${idx}" onclick="toggleMediaManage(${idx})" title="Unlock/Lock Delete Buttons">🔒 Del Locked</button>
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
    if (list.length === 0) { row.innerHTML = '<span style="font-size:0.82rem;color:var(--muted);">अभी कोई विज़ुअल नोट या एनीमेशन नहीं जुड़ा है।</span>'; return; }
    list.forEach((item, mi) => {
      const card = document.createElement('div'); card.className = 'thumb-item';
      if (item.type === 'img') {
        card.innerHTML = `<img src="${item.src}" alt="${item.title || 'Note'}"><button class="thumb-del" onclick="event.stopPropagation();deleteMedia(${idx},${mi})">✕</button><button class="thumb-pip" onclick="event.stopPropagation();pinPip(${idx},${mi})">📌 PiP</button>`;
      } else {
        const ico = item.type === 'video_drive' ? '🎥' : (item.type === 'html_drive' ? '⚡' : '🎬');
        card.innerHTML = `<div class="anim-tile">${ico}<br>${item.title || 'Animation'}</div><button class="thumb-del" onclick="event.stopPropagation();deleteMedia(${idx},${mi})">✕</button>`;
      }
      card.onclick = () => openLightbox(item);
      row.appendChild(card);
    });
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1] || '');
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  window.handleSlideImgUpload = async function (idx, input) {
    const files = Array.from(input.files || []);
    for (const file of files) {
      const isGif = file.type === 'image/gif' || /\.gif$/i.test(file.name);
      try {
        let base64, mime = file.type || 'image/jpeg';
        if (isGif) {
          base64 = await fileToBase64(file);
        } else {
          const dataUrl = await new Promise((res) => {
            const r = new FileReader(); r.onload = (ev) => {
              const img = new Image(); img.onload = () => {
                const maxW = 1280; let w = img.width, h = img.height;
                if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
                const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
                cv.getContext('2d').drawImage(img, 0, 0, w, h);
                res(cv.toDataURL('image/jpeg', 0.8));
              }; img.src = ev.target.result;
            }; r.readAsDataURL(file);
          });
          base64 = dataUrl.split(',')[1];
          mime = 'image/jpeg';
        }
        showShabashBanner('☁️ Google Drive पर अपलोड हो रहा है...', file.name);
        const up = await SmartDB.postAuthorized({ action: 'uploadMedia', fileName: file.name, mimeType: mime, base64Data: base64 });
        if (!up || !up.ok) throw new Error((up && up.error) || 'Upload failed');
        const store = getMediaStore(); if (!store[idx]) store[idx] = [];
        store[idx].push({ type: 'img', src: up.url, title: file.name, fileId: up.fileId });
        saveMediaStore(store); renderSlideMedia(idx);
        showShabashBanner('✅ Image Cloud पर सेव हो गई!', 'Smart TV व सभी डिवाइस पर लाइव');
      } catch (err) {
        alert('❌ अपलोड विफल: ' + err.message);
      }
    }
    input.value = '';
  };

  window.openAddAnim = function (idx) {
    document.getElementById('animSlideIdx').value = idx;
    document.getElementById('animTitleInp').value = '';
    document.getElementById('animUrlInp').value = '';
    document.getElementById('animFileInp').value = '';
    document.getElementById('animUploadStatus').textContent = '';
    document.getElementById('addAnimModal').classList.add('show');
  };

  window.saveNewAnim = async function () {
    const idx = +document.getElementById('animSlideIdx').value;
    const titleInp = document.getElementById('animTitleInp').value.trim();
    const url = document.getElementById('animUrlInp').value.trim();
    const fileInput = document.getElementById('animFileInp');
    const file = fileInput.files && fileInput.files[0];
    const stEl = document.getElementById('animUploadStatus');
    const btn = document.getElementById('animSaveBtn');

    if (!file && !url) return alert('कृपया या तो फाइल चुनें या Animation लिंक पेस्ट करें।');

    const store = getMediaStore();
    const prev = JSON.parse(JSON.stringify(store));
    if (!store[idx]) store[idx] = [];

    if (file) {
      if (file.size > 12 * 1024 * 1024) return alert('कृपया 12 MB से छोटी फाइल चुनें।');
      btn.disabled = true; stEl.textContent = '⏳ Google Drive पर अपलोड हो रहा है... कृपया प्रतीक्षा करें';
      try {
        const b64 = await fileToBase64(file);
        const up = await SmartDB.postAuthorized({
          action: 'uploadMedia',
          fileName: file.name,
          mimeType: file.type || (file.name.endsWith('.html') ? 'text/html' : 'application/octet-stream'),
          base64Data: b64
        });
        if (!up || !up.ok) throw new Error((up && up.error) || 'Drive upload failed');
        store[idx].push({ type: up.mediaType, src: up.url, title: titleInp || file.name, fileId: up.fileId });
        const next = JSON.parse(JSON.stringify(store));
        saveMediaStore(next); renderSlideMedia(idx); closeModal('addAnimModal');
        SmartUndo.push({ label: 'Add Animation', undo: () => { saveMediaStore(prev); renderSlideMedia(idx); }, redo: () => { saveMediaStore(next); renderSlideMedia(idx); } });
        showShabashBanner('✅ Animation Cloud पर सेव हो गई!', titleInp || file.name);
      } catch (err) {
        stEl.textContent = '❌ ' + err.message;
      } finally {
        btn.disabled = false;
      }
      return;
    }

    const isImg = /\.(gif|png|jpg|jpeg|webp)(\?|$)/i.test(url);
    store[idx].push({ type: isImg ? 'img' : 'iframe', src: url, title: titleInp || 'Live Animation' });
    const next = JSON.parse(JSON.stringify(store));
    saveMediaStore(next); renderSlideMedia(idx); closeModal('addAnimModal');
    SmartUndo.push({ label: 'Add Animation Link', undo: () => { saveMediaStore(prev); renderSlideMedia(idx); }, redo: () => { saveMediaStore(next); renderSlideMedia(idx); } });
  };

  window.deleteMedia = function (idx, mi) {
    if (!confirm('क्या इस विज़ुअल नोट / एनीमेशन को Recycle Bin में भेजना है?')) return;
    const store = getMediaStore();
    const prev = JSON.parse(JSON.stringify(store));
    const removed = store[idx] && store[idx].splice(mi, 1)[0];
    const next = JSON.parse(JSON.stringify(store));
    if (removed) SmartDB.addToBinLocal('Media', `Media (${detectChapterName()}): ${removed.title || 'Item'}`, { pageId: PAGE_ID, slideIdx: idx, item: removed });
    saveMediaStore(next); renderSlideMedia(idx);
    SmartUndo.push({ label: 'Delete Media', undo: () => { saveMediaStore(prev); renderSlideMedia(idx); }, redo: () => { saveMediaStore(next); renderSlideMedia(idx); } });
  };

  let curLbZoom = 1, curPipItem = null;
  window.openLightbox = openLightbox;
  async function openLightbox(item) {
    curLbZoom = 1;
    document.getElementById('lbTitle').textContent = (item.type === 'img' ? '🖼️ ' : '🎬 ') + (item.title || 'Visual Note');
    const st = document.getElementById('lbStage'), zi = document.getElementById('lbZoomIn'), zo = document.getElementById('lbZoomOut');
    document.getElementById('lightboxModal').classList.add('show');

    if (item.type === 'img') {
      st.innerHTML = `<img id="lbImg" src="${item.src}" alt="Note">`;
      zi.style.display = zo.style.display = 'inline-block';
    } else if (item.type === 'html_drive') {
      zi.style.display = zo.style.display = 'none';
      st.innerHTML = `<div style="color:var(--yellow);font-weight:700;">⏳ Loading Interactive HTML Simulation...</div>`;
      try {
        const res = await fetch(`${SmartDB.getUrl()}?action=getHtmlMedia&fileId=${encodeURIComponent(item.src)}&t=${Date.now()}`);
        const d = await res.json();
        if (d && d.ok && d.html) {
          const ifr = document.createElement('iframe');
          ifr.setAttribute('sandbox', 'allow-scripts allow-forms');
          ifr.srcdoc = d.html;
          st.innerHTML = ''; st.appendChild(ifr);
        } else throw new Error((d && d.error) || 'Failed to load HTML');
      } catch (err) {
        st.innerHTML = `<div style="color:var(--coral);">❌ Simulation load error: ${err.message}</div>`;
      }
    } else {
      st.innerHTML = `<iframe src="${item.src}" allowfullscreen allow="autoplay"></iframe>`;
      zi.style.display = zo.style.display = 'none';
    }
  }
  window.lbZoom = (d) => { curLbZoom = Math.max(0.6, Math.min(2.8, curLbZoom + d)); const i = document.getElementById('lbImg'); if (i) i.style.transform = `scale(${curLbZoom})`; };
  window.closeLightbox = () => { document.getElementById('lbStage').innerHTML = ''; closeModal('lightboxModal'); };
  window.pinPip = (idx, mi) => { const s = getMediaStore(), it = s[idx] && s[idx][mi]; if (!it || it.type !== 'img') return; curPipItem = it; document.getElementById('pipImg').src = it.src; document.getElementById('pipBox').classList.add('show'); };
  window.openPipFull = () => { if (curPipItem) openLightbox(curPipItem); };
  window.closePip = () => document.getElementById('pipBox').classList.remove('show');

  // ====== 12. BILINGUAL EN TOGGLE + CUSTOM Q&A (WITH CLOUD SYNC + BIN + UNDO) ======
  window.toggleAllEnglish = () => {
    const on = document.body.classList.toggle('show-all-en');
    document.querySelectorAll('.global-en-btn').forEach(b => { b.textContent = on ? '🇮🇳 English छिपाएं' : '🌐 हिंदी + English'; b.classList.toggle('active', on); });
  };
  window.toggleCardEnglish = (btn) => { const h = btn.closest('.qa-card, .hw-box, .box'); if (!h) return; btn.textContent = h.classList.toggle('show-en') ? 'EN ✓' : '🌐 EN'; };
  window.toggleSol = (btn) => { const s = btn.closest('.qa-card').querySelector('.qa-sol'); btn.textContent = s.classList.toggle('open') ? '🙈 हल छिपाएं' : '👁️ हल देखें'; };
  window.toggleAllSols = (id, show) => {
    const w = document.getElementById(id); if (!w) return;
    w.querySelectorAll('.qa-card').forEach(c => { const s = c.querySelector('.qa-sol'), b = c.querySelector('.sol-btn'); if (s) s.classList.toggle('open', show); if (b) b.textContent = show ? '🙈 हल छिपाएं' : '👁️ हल देखें'; });
  };
  window.openAddQaModal = (targetId, isNum) => {
    document.getElementById('qaTargetId').value = targetId;
    document.getElementById('qaIsNum').value = isNum ? '1' : '0';
    document.getElementById('qaTagInp').value = isNum ? 'Extra Numerical' : 'Extra NCERT Q&A';
    ['qaQHi', 'qaQEn', 'qaSHi', 'qaSEn'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('addQaModal').classList.add('show');
  };
  window.autoTranslateField = async (srcId, dstId) => {
    const src = document.getElementById(srcId).value.trim(), dst = document.getElementById(dstId);
    if (!src) return alert('पहले हिंदी टेक्स्ट लिखें।');
    dst.value = 'Translating...';
    try {
      const data = await (await fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(src) + '&langpair=hi|en')).json();
      dst.value = (data && data.responseData && data.responseData.translatedText) || src;
    } catch (e) { dst.value = ''; alert('इंटरनेट उपलब्ध नहीं है।'); }
  };
  function getCustomQa() { return safeParse('sc_custom_qa_' + PAGE_ID, {}); }
  function saveCustomQaStore(store) {
    localStorage.setItem('sc_custom_qa_' + PAGE_ID, JSON.stringify(store));
    SmartDB.syncContent(PAGE_ID, 'custom_qa', store);
  }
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
  window.saveNewQa = () => {
    const targetId = document.getElementById('qaTargetId').value, isNum = document.getElementById('qaIsNum').value === '1';
    const tag = document.getElementById('qaTagInp').value.trim() || 'Custom Q';
    const qHi = document.getElementById('qaQHi').value.trim(), qEn = document.getElementById('qaQEn').value.trim();
    const sHi = document.getElementById('qaSHi').value.trim(), sEn = document.getElementById('qaSEn').value.trim();
    if (!qHi || !sHi) return alert('कृपया कम से कम हिंदी प्रश्न और हल दोनों भरें।');
    const store = getCustomQa(), prev = JSON.parse(JSON.stringify(store));
    if (!store[targetId]) store[targetId] = [];
    store[targetId].push({ tag, qHi, qEn, sHi, sEn, isNum });
    const next = JSON.parse(JSON.stringify(store));
    saveCustomQaStore(next); renderCustomQa(); closeModal('addQaModal');
    SmartUndo.push({ label: 'Add Q&A', undo: () => { saveCustomQaStore(prev); renderCustomQa(); }, redo: () => { saveCustomQaStore(next); renderCustomQa(); } });
  };
  window.deleteCustomQa = (targetId, ci) => {
    if (!confirm('क्या इस प्रश्न को Recycle Bin में भेजना है?')) return;
    const store = getCustomQa(), prev = JSON.parse(JSON.stringify(store));
    const removed = store[targetId] && store[targetId].splice(ci, 1)[0];
    const next = JSON.parse(JSON.stringify(store));
    if (removed) SmartDB.addToBinLocal('Custom_QA', `Q&A (${detectChapterName()}): ${removed.qHi.slice(0, 45)}`, { pageId: PAGE_ID, targetId, item: removed });
    saveCustomQaStore(next); renderCustomQa();
    SmartUndo.push({ label: 'Delete Q&A', undo: () => { saveCustomQaStore(prev); renderCustomQa(); }, redo: () => { saveCustomQaStore(next); renderCustomQa(); } });
  };

  // ====== 13. STEP 2B: CUSTOM QUIZ MCQ BUILDER (ADD / DELETE TO BIN / SYNC) ======
  const registeredQuizzes = {};
  function getCustomQuizStore() { return safeParse('sc_quiz_' + PAGE_ID, {}); }
  function saveCustomQuizStore(store) {
    localStorage.setItem('sc_quiz_' + PAGE_ID, JSON.stringify(store));
    SmartDB.syncContent(PAGE_ID, 'custom_quiz', store);
  }
  function rerenderRegisteredQuizzes() {
    Object.keys(registeredQuizzes).forEach(cid => window.buildQuiz(cid, registeredQuizzes[cid]));
  }
  window.rerenderRegisteredQuizzes = rerenderRegisteredQuizzes;
  window.buildQuiz = function (containerId, baseQuestions) {
    registeredQuizzes[containerId] = baseQuestions;
    const wrap = document.getElementById(containerId); if (!wrap) return;
    const customList = getCustomQuizStore()[containerId] || [];
    const allQ = baseQuestions.map(q => ({ ...q, _customIdx: -1 })).concat(customList.map((q, i) => ({ ...q, _customIdx: i })));
    let score = 0;
    wrap.innerHTML = `
      <div class="score-bar">
        <span>🎯 NCERT / Bihar Board Quiz</span>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button class="sbtn ${window._quizPollMode ? 'primary' : ''}" onclick="window._quizPollMode=!window._quizPollMode;rerenderRegisteredQuizzes();" title="Class Poll Mode: Hide answer until Reveal">${window._quizPollMode ? '📺 Poll Mode: ON' : '📺 Poll Mode: OFF'}</button>
          <button class="sbtn amber admin-only" onclick="openAddQuizModal('${containerId}')">➕ नया Quiz MCQ जोड़ें</button>
          <span id="${containerId}-score" style="color:var(--yellow)">Score: 0 / ${allQ.length}</span>
        </div>
      </div>`;
    allQ.forEach((q, qi) => {
      const card = document.createElement('div'); card.className = 'q-card'; card.style.position = 'relative';
      const delBtn = q._customIdx >= 0 ? `<button class="en-pill-btn admin-only" style="border-color:var(--coral);color:var(--coral);float:right;" onclick="deleteCustomQuizMcq('${containerId}',${q._customIdx})">🗑️ हटाएं</button>` : '';
      const revBtn = window._quizPollMode ? `<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;"><button class="sbtn success poll-rev-btn">👁️ Reveal Answer</button><button class="sbtn primary" onclick="startClassTimer(30)">⏱️ 30s Timer</button></div>` : '';
      card.innerHTML = `${delBtn}<div class="q-text">Q${qi + 1}. ${q.q}</div><div class="opts"></div>${revBtn}<div class="q-exp"></div>`;
      const optsEl = card.querySelector('.opts'), expEl = card.querySelector('.q-exp');
      let done = false, pickedIdx = -1;
      const revealAns = () => {
        if (done) return; done = true;
        if (pickedIdx >= 0) {
          if (pickedIdx === Number(q.ans)) { optsEl.children[pickedIdx].classList.add('correct'); score++; playCelebrateChime(); }
          else { optsEl.children[pickedIdx].classList.add('wrong'); if (optsEl.children[q.ans]) optsEl.children[q.ans].classList.add('correct'); }
        } else {
          if (optsEl.children[q.ans]) optsEl.children[q.ans].classList.add('correct');
          playCelebrateChime();
        }
        expEl.style.display = 'block'; expEl.textContent = '💡 ' + (q.exp || '');
        document.getElementById(`${containerId}-score`).textContent = `Score: ${score} / ${allQ.length}`;
      };
      const rb = card.querySelector('.poll-rev-btn');
      if (rb) rb.onclick = revealAns;
      (q.opts || []).forEach((opt, oi) => {
        const b = document.createElement('button'); b.className = 'opt-btn'; b.textContent = opt;
        b.onclick = () => {
          if (done) return;
          if (window._quizPollMode) {
            pickedIdx = oi;
            Array.from(optsEl.children).forEach((el, k) => el.classList.toggle('poll-picked', k === oi));
          } else {
            pickedIdx = oi;
            revealAns();
          }
        };
        optsEl.appendChild(b);
      });
      wrap.appendChild(card);
    });
    if (typeof window.formatPhysicsMath === 'function') window.formatPhysicsMath(wrap);
  };
  window.openAddQuizModal = (cid) => {
    document.getElementById('quizTargetId').value = cid;
    ['qzQInp', 'qzO0', 'qzO1', 'qzO2', 'qzO3', 'qzExp'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('qzAns').value = '0';
    document.getElementById('addQuizModal').classList.add('show');
  };
  window.saveNewQuizMcq = () => {
    const cid = document.getElementById('quizTargetId').value;
    const q = document.getElementById('qzQInp').value.trim();
    const opts = [0, 1, 2, 3].map(i => document.getElementById('qzO' + i).value.trim());
    const ans = +document.getElementById('qzAns').value;
    const exp = document.getElementById('qzExp').value.trim();
    if (!q || opts.some(o => !o)) return alert('कृपया प्रश्न और चारों विकल्प (A, B, C, D) भरें।');
    const store = getCustomQuizStore(), prev = JSON.parse(JSON.stringify(store));
    if (!store[cid]) store[cid] = [];
    store[cid].push({ q, opts, ans, exp });
    const next = JSON.parse(JSON.stringify(store));
    saveCustomQuizStore(next); rerenderRegisteredQuizzes(); closeModal('addQuizModal');
    SmartUndo.push({ label: 'Add Quiz MCQ', undo: () => { saveCustomQuizStore(prev); rerenderRegisteredQuizzes(); }, redo: () => { saveCustomQuizStore(next); rerenderRegisteredQuizzes(); } });
  };
  window.deleteCustomQuizMcq = (cid, idx) => {
    if (!confirm('क्या इस Quiz MCQ को Recycle Bin में भेजना है?')) return;
    const store = getCustomQuizStore(), prev = JSON.parse(JSON.stringify(store));
    const removed = store[cid] && store[cid].splice(idx, 1)[0];
    const next = JSON.parse(JSON.stringify(store));
    if (removed) SmartDB.addToBinLocal('Custom_Quiz', `Quiz MCQ (${detectChapterName()}): ${removed.q.slice(0, 45)}`, { pageId: PAGE_ID, containerId: cid, item: removed });
    saveCustomQuizStore(next); rerenderRegisteredQuizzes();
    SmartUndo.push({ label: 'Delete Quiz MCQ', undo: () => { saveCustomQuizStore(prev); rerenderRegisteredQuizzes(); }, redo: () => { saveCustomQuizStore(next); rerenderRegisteredQuizzes(); } });
  };

  // ====== 14. BACKUP / RESTORE ======
  window.exportAllBackup = () => {
    const dump = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('sc_') || k.startsWith('class9_') || k.startsWith('class10_') || k.startsWith('class11_') || k.startsWith('class12_')) && k !== 'sc_admin_token') dump[k] = localStorage.getItem(k);
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dump)], { type: 'application/json' }));
    a.download = 'SmartClass_Full_Backup.json'; a.click();
  };
  window.importAllBackup = (input) => {
    const file = input.files && input.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = (e) => {
      try {
        const dump = JSON.parse(e.target.result);
        Object.keys(dump).forEach(k => { if (k !== 'sc_admin_token') localStorage.setItem(k, dump[k]); });
        alert('✅ बैकअप रीस्टोर हो गया!'); location.reload();
      } catch (err) { alert('❌ अमान्य बैकअप फाइल।'); }
    };
    r.readAsText(file);
  };

  // ====== 15. SLIDE ENGINE & CLOUD-SYNCED DAY-LOCK ======
  let unlockedMap = [];
  function reloadLocksFromStorage() {
    if (!IS_CHAPTER) return;
    const total = document.querySelectorAll('.slide').length;
    unlockedMap = safeParse(PAGE_ID, null);
    if (!Array.isArray(unlockedMap) || unlockedMap.length !== total) {
      unlockedMap = Array.from({ length: total }, (_, i) => i < 2);
      localStorage.setItem(PAGE_ID, JSON.stringify(unlockedMap));
    }
  }
  if (IS_CHAPTER) {
    const TOTAL_SLIDES = document.querySelectorAll('.slide').length;
    window.currentSlide = 0;
    reloadLocksFromStorage();

    function buildPills() {
      const wrap = document.getElementById('slidePills'); if (!wrap) return;
      wrap.innerHTML = '';
      const slides = document.querySelectorAll('.slide'), adm = SmartDB.isAdmin();
      for (let i = 0; i < TOTAL_SLIDES; i++) {
        const btn = document.createElement('button'), locked = !unlockedMap[i];
        const lbl = slides[i].dataset.label || (i + 1);
        btn.className = 'sp' + (!window._activeExtraTab && i === window.currentSlide ? ' active' : '') + (locked && !adm ? ' locked-pill' : '');
        btn.textContent = (locked && !adm ? '🔒 ' : '') + lbl;
        btn.onclick = () => goSlide(i);
        wrap.appendChild(btn);
      }
      if (document.getElementById('pane_ch_activities')) {
        const pAct = document.createElement('button');
        pAct.type = 'button'; pAct.id = 'pill_ch_act';
        pAct.className = 'sp' + (window._activeExtraTab === 'activities' ? ' active' : '');
        pAct.textContent = '🧪 Activities';
        pAct.onclick = () => switchChapterExtraTab('activities');
        wrap.appendChild(pAct);

        const pTc = document.createElement('button');
        pTc.type = 'button'; pTc.id = 'pill_ch_tc';
        pTc.className = 'sp' + (window._activeExtraTab === 'teachers' ? ' active' : '');
        pTc.textContent = adm ? '👑 Teacher\'s Corner' : '🔐 Teacher\'s Corner';
        pTc.onclick = () => switchChapterExtraTab('teachers');
        wrap.appendChild(pTc);
      }
      const ap = wrap.querySelector('.sp.active');
      if (ap) ap.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    window.renderSlides = function () {
      const slides = document.querySelectorAll('.slide'), adm = SmartDB.isAdmin();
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
      try {
        const slEl = document.querySelectorAll('.slide')[idx];
        const sLbl = (slEl && slEl.dataset.label) ? slEl.dataset.label : ('Slide ' + (idx + 1));
        const h2Txt = (slEl && slEl.querySelector('h2')) ? slEl.querySelector('h2').textContent.trim() : sLbl;
        localStorage.setItem('sc_last_visited', JSON.stringify({
          pageId: PAGE_ID,
          url: window.location.pathname.split('/').pop() || 'index.html',
          chapter: detectChapterName(),
          slideIdx: idx,
          slideLabel: sLbl,
          time: new Date().toLocaleString('en-IN')
        }));
        const act = getActiveTeachingCtx();
        recordSectionLastTaught(act.sess, act.cls, act.secs, idx, h2Txt, false);
      } catch (e) {}
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.toggleSlideLock = function (idx) {
      unlockedMap[idx] = !unlockedMap[idx];
      localStorage.setItem(PAGE_ID, JSON.stringify(unlockedMap));
      SmartDB.syncContent(PAGE_ID, 'locks', unlockedMap);
      SmartDB.logActivity('Content', `🔓 Slide Lock Changed (${detectChapterName()})`, PAGE_ID);
      renderSlides();
    };
    window.unlockAllSlides = function () {
      unlockedMap = unlockedMap.map(() => true);
      localStorage.setItem(PAGE_ID, JSON.stringify(unlockedMap));
      SmartDB.syncContent(PAGE_ID, 'locks', unlockedMap);
      renderSlides();
    };
    document.addEventListener('keydown', (e) => {
      if (document.querySelector('.modal-bg.show') || editModeActive) return;
      if (e.key === 'ArrowRight') goSlide(window.currentSlide + 1);
      if (e.key === 'ArrowLeft') goSlide(window.currentSlide - 1);
    });
  }


  // ====== 16. ACTIVE CLASS/SECTION CONTEXT + SECTION-WISE SUB-TOPIC HISTORY ======
  function getActiveTeachingCtx() {
    const cfg = SmartDB.getConfig();
    const sess = localStorage.getItem('sc_last_sess') || cfg.activeSession || '2026-27';
    const defaultCls = PAGE_ID.startsWith('class12_') ? '12-Sci' : (PAGE_ID.startsWith('class11_') ? '11-Sci' : (PAGE_ID.startsWith('class10_') ? '10' : (PAGE_ID.startsWith('class9_') ? '9' : (localStorage.getItem('sc_last_cls') || '9'))));
    let cls = localStorage.getItem('sc_last_cls') || defaultCls;
    if (PAGE_ID.startsWith('class12_') && cls !== '12-Sci') cls = '12-Sci';
    if (PAGE_ID.startsWith('class11_') && cls !== '11-Sci') cls = '11-Sci';
    if (PAGE_ID.startsWith('class10_') && cls !== '10') cls = '10';
    if (PAGE_ID.startsWith('class9_') && cls !== '9') cls = '9';
    const availSecs = (cfg.sections && cfg.sections[cls]) ? cfg.sections[cls] : ['A'];
    let savedSecs = safeParse('sc_last_secs_arr', [availSecs[0]]);
    savedSecs = savedSecs.filter(s => availSecs.includes(s));
    if (!savedSecs.length) savedSecs = [availSecs[0]];
    return { sess, cls, secs: savedSecs, availSecs };
  }
  window.getActiveTeachingCtx = getActiveTeachingCtx;

  function recordSectionLastTaught(sess, cls, secsArr, slideIdx, topicLabel, isExplicitTaught) {
    try {
      const map = safeParse('sc_section_last_map', {});
      const url = window.location.pathname.split('/').pop() || 'index.html';
      const chapter = detectChapterName();
      const nowDate = new Date().toISOString().slice(0, 10);
      const nowTime = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      (secsArr || ['A']).forEach(sec => {
        const key = `${sess}|${cls}|${sec}`;
        const prev = map[key] || {};
        map[key] = {
          sess, cls, sec, pageId: PAGE_ID, url, chapter,
          slideIdx: typeof slideIdx === 'number' ? slideIdx : (prev.slideIdx || 0),
          topic: topicLabel || prev.topic || chapter,
          date: nowDate, time: nowTime,
          taughtCount: (prev.taughtCount || 0) + (isExplicitTaught ? 1 : 0)
        };
      });
      localStorage.setItem('sc_section_last_map', JSON.stringify(map));
    } catch (e) {}
  }
  window.recordSectionLastTaught = recordSectionLastTaught;

  function updateActiveClassPill() {
    if (!IS_CHAPTER) return;
    const tl = document.querySelector('.top-left');
    if (!tl) return;
    let pill = document.getElementById('activeClsPill');
    if (!pill) {
      pill = document.createElement('button');
      pill.type = 'button';
      pill.id = 'activeClsPill';
      pill.className = 'active-cls-pill';
      pill.title = 'वर्तमान सक्रिय कक्षा व सेक्शन बदलें';
      pill.onclick = () => openQuickCtxModal();
      tl.appendChild(pill);
    }
    const act = getActiveTeachingCtx();
    pill.textContent = `🏫 ${act.cls}-${act.secs.join('+')}`;
  }

  window.openQuickCtxModal = function () {
    let m = document.getElementById('quickCtxModal');
    if (!m) {
      m = document.createElement('div');
      m.className = 'modal-bg'; m.id = 'quickCtxModal';
      m.innerHTML = `
        <div class="modal">
          <h3>🏫 वर्तमान क्लास व सेक्शन चुनें</h3>
          <p class="sub">यहाँ से चुना गया सेक्शन Sub-Topics, Mark Taught और Star Drawer सभी में लागू होगा</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
            <div><div class="m-label"><span>📅 Session</span></div><select id="qcSess" class="sd-sel" style="padding:9px;"></select></div>
            <div><div class="m-label"><span>🏫 Class</span></div><select id="qcCls" class="sd-sel" style="padding:9px;" onchange="renderQcSecChips()"></select></div>
          </div>
          <div class="m-label"><span>🔤 Sections (Merge के लिए एक से अधिक टिक करें)</span></div>
          <div class="sec-check-row" id="qcSecChips" style="margin-bottom:12px;"></div>
          <div class="btn-row" style="justify-content:flex-end;">
            <button class="sbtn" onclick="closeModal('quickCtxModal')">Cancel</button>
            <button class="sbtn success" onclick="applyQuickCtx()">✅ Set Active Class</button>
          </div>
        </div>`;
      document.body.appendChild(m);
    }
    const cfg = SmartDB.getConfig(), act = getActiveTeachingCtx();
    document.getElementById('qcSess').innerHTML = (cfg.sessions || ['2026-27']).map(s => `<option value="${s}">${s}</option>`).join('');
    document.getElementById('qcSess').value = act.sess;
    const classes = Object.keys(cfg.sections || { '9': ['A', 'B', 'C'] });
    document.getElementById('qcCls').innerHTML = classes.map(c => `<option value="${c}">Class ${c}</option>`).join('');
    document.getElementById('qcCls').value = act.cls;
    renderQcSecChips();
    m.classList.add('show');
  };
  window.renderQcSecChips = function () {
    const cfg = SmartDB.getConfig(), cls = document.getElementById('qcCls').value;
    const secs = (cfg.sections && cfg.sections[cls]) ? cfg.sections[cls] : ['A'];
    const act = getActiveTeachingCtx();
    document.getElementById('qcSecChips').innerHTML = secs.map((s, i) => {
      const on = (act.cls === cls && act.secs.includes(s)) || (act.cls !== cls && i === 0);
      return `<label class="sec-chip${on ? ' checked' : ''}"><input type="checkbox" value="${s}" ${on ? 'checked' : ''} onchange="this.parentElement.classList.toggle('checked',this.checked)"> Sec ${s}</label>`;
    }).join('');
  };
  window.applyQuickCtx = function () {
    const sess = document.getElementById('qcSess').value;
    const cls = document.getElementById('qcCls').value;
    const secs = Array.from(document.querySelectorAll('#qcSecChips input:checked')).map(i => i.value);
    if (!secs.length) return alert('कम से कम 1 सेक्शन चुनें।');
    localStorage.setItem('sc_last_sess', sess);
    localStorage.setItem('sc_last_cls', cls);
    localStorage.setItem('sc_last_secs_arr', JSON.stringify(secs));
    updateActiveClassPill();
    window.renderSubtopicUI();
    closeModal('quickCtxModal');
    showShabashBanner(`🏫 सक्रिय क्लास: ${cls}-${secs.join('+')}`, `Session ${sess}`);
  };

  function getSubtopicStore() { return safeParse('sc_subtopics_' + PAGE_ID, {}); }
  function saveSubtopicStore(store) {
    localStorage.setItem('sc_subtopics_' + PAGE_ID, JSON.stringify(store));
    SmartDB.syncContent(PAGE_ID, 'subtopic_progress', store);
  }
  function getSecDates(rec, sess, sec) {
    if (!rec) return [];
    if (rec.history && rec.history[sess] && Array.isArray(rec.history[sess][sec])) return rec.history[sess][sec];
    // Backward compatibility with legacy single {done:true, date:'...'} records
    if (rec.done && rec.date && !rec.history && sec === 'A') return [rec.date];
    return [];
  }

  function initSubtopicTracker() {
    if (!IS_CHAPTER) return;
    updateActiveClassPill();
    const cards = Array.from(document.querySelectorAll('[data-subtopic]'));
    if (cards.length === 0) return;

    const mainEl = document.querySelector('main');
    if (mainEl && !document.getElementById('syllabusStrip')) {
      const strip = document.createElement('div');
      strip.id = 'syllabusStrip';
      strip.className = 'syllabus-strip';
      strip.innerHTML = `
        <div class="syl-left">
          <div class="syl-meta">
            <span>📘 Progress (<strong id="sylActiveCtxLbl" style="color:var(--cyan)">9-A</strong>): <strong id="sylCountTxt" style="color:var(--green)">0 / ${cards.length}</strong> Done</span>
            <span id="sylPctTxt" style="color:var(--yellow)">0%</span>
          </div>
          <div class="syl-bar-bg"><div class="syl-bar-fill" id="sylBarFill"></div></div>
        </div>
        <div class="btn-row">
          <button class="sbtn" onclick="openQuickCtxModal()">🏫 Switch Sec</button>
          <button class="sbtn primary" onclick="openInspectionModal()">👁️ Inspection</button>
          <button class="sbtn success admin-only" onclick="logTodaySubtopicsToDiary()">📓 Save Ticked to Diary</button>
        </div>
      `;
      mainEl.insertBefore(strip, mainEl.firstChild);
    }

    if (!document.getElementById('inspectionModal')) {
      const m = document.createElement('div');
      m.className = 'modal-bg';
      m.id = 'inspectionModal';
      m.innerHTML = `
        <div class="spotlight-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;border-bottom:1px solid var(--border);padding-bottom:8px;flex-wrap:wrap;">
            <strong style="color:var(--yellow);font-size:1.1rem;">👁️ Official Section-Wise Chapter Progress &amp; Repeat Log</strong>
            <div class="btn-row">
              <button class="sbtn primary" onclick="window.print()">🖨️ Print</button>
              <button class="sbtn danger" onclick="closeModal('inspectionModal')">✖ Close</button>
            </div>
          </div>
          <div id="inspectionBody"></div>
        </div>`;
      document.body.appendChild(m);
    }

    cards.forEach((card, idx) => {
      const stId = card.getAttribute('data-subtopic-id') || ('st_' + idx);
      card.setAttribute('data-subtopic-id', stId);
      if (card.querySelector('.subtopic-bar')) return;
      const bar = document.createElement('div');
      bar.className = 'subtopic-bar';
      const title = card.getAttribute('data-subtopic') || ('Topic ' + (idx + 1));
      bar.innerHTML = `
        <span style="font-size:0.75rem;font-weight:800;color:var(--muted);flex:1;min-width:140px;">${title}</span>
        <div class="st-sec-wrap" data-st-secs="${stId}"></div>
        <button type="button" class="st-check-btn" data-st-btn="${stId}" onclick="toggleSubtopicDone('${stId}')">☐ Pending</button>
      `;
      card.insertBefore(bar, card.firstChild);
    });

    window.renderSubtopicUI();
  }

  window.renderSubtopicUI = function () {
    updateActiveClassPill();
    const cards = Array.from(document.querySelectorAll('[data-subtopic]'));
    if (cards.length === 0) return;
    const store = getSubtopicStore(), act = getActiveTeachingCtx(), adm = SmartDB.isAdmin();
    const ctxLbl = document.getElementById('sylActiveCtxLbl');
    if (ctxLbl) ctxLbl.textContent = `${act.cls}-${act.secs.join('+')} (${act.sess})`;

    let doneCount = 0;
    cards.forEach(card => {
      const id = card.getAttribute('data-subtopic-id');
      const btn = card.querySelector(`[data-st-btn="${id}"]`);
      const secWrap = card.querySelector(`[data-st-secs="${id}"]`);
      const rec = store[id];

      // Render per-section completion pills (A, B, C...) with repeat counts!
      if (secWrap) {
        secWrap.innerHTML = act.availSecs.map(sec => {
          const dates = getSecDates(rec, act.sess, sec);
          const isAct = act.secs.includes(sec);
          const cnt = dates.length;
          const tip = cnt ? `Sec ${sec}: ${cnt}× (${dates.join(', ')})` : `Sec ${sec}: Pending`;
          return `<button type="button" class="st-sec-pill${cnt ? ' done' : ''}${isAct ? ' active-sec' : ''}" title="${tip}" onclick="toggleSubtopicForSection('${id}','${sec}')">${sec}${cnt ? (cnt > 1 ? ` ✓${cnt}×` : ' ✓') : ''}</button>`;
        }).join('');
      }

      // Active section(s) completion status
      const primaryDates = getSecDates(rec, act.sess, act.secs[0]);
      const allActDone = act.secs.every(s => getSecDates(rec, act.sess, s).length > 0);
      if (allActDone) {
        doneCount++;
        if (btn) {
          btn.classList.add('done');
          const lastD = primaryDates[primaryDates.length - 1] || (rec && rec.date) || '';
          const repTag = primaryDates.length > 1 ? ` (${primaryDates.length}×)` : '';
          btn.textContent = adm ? `✅ ${act.secs.join('+')}${repTag} • +Repeat` : `✅ Done (${lastD})`;
          btn.title = primaryDates.length ? `Dates: ${primaryDates.join(', ')} — Tap to log Repeat` : '';
        }
      } else {
        if (btn) {
          btn.classList.remove('done');
          btn.textContent = adm ? `☐ Done (${act.secs.join('+')})` : '⏳ Pending';
          btn.title = 'Mark taught for active section(s)';
        }
      }
    });
    const pct = Math.round((doneCount / cards.length) * 100);
    const ct = document.getElementById('sylCountTxt'); if (ct) ct.textContent = `${doneCount} / ${cards.length}`;
    const pt = document.getElementById('sylPctTxt'); if (pt) pt.textContent = `${pct}%`;
    const bf = document.getElementById('sylBarFill'); if (bf) bf.style.width = `${pct}%`;
  };

  window.toggleSubtopicForSection = function (stId, sec) {
    if (!SmartDB.isAdmin()) { openTeacherModal(); return; }
    const store = getSubtopicStore(), prev = JSON.parse(JSON.stringify(store));
    const act = getActiveTeachingCtx(), today = new Date().toISOString().slice(0, 10);
    const card = document.querySelector(`[data-subtopic-id="${stId}"]`);
    const label = card ? card.getAttribute('data-subtopic') : stId;
    if (!store[stId]) store[stId] = { done: true, date: today, label, history: {} };
    if (!store[stId].history) {
      const legacyDate = store[stId].date;
      store[stId].history = {};
      if (legacyDate) store[stId].history[act.sess] = { A: [legacyDate] };
    }
    if (!store[stId].history[act.sess]) store[stId].history[act.sess] = {};
    const arr = Array.isArray(store[stId].history[act.sess][sec]) ? [...store[stId].history[act.sess][sec]] : [];

    if (arr.length > 0 && arr[arr.length - 1] === today) {
      // Remove today's entry on toggle
      arr.pop();
      store[stId].history[act.sess][sec] = arr;
      showShabashBanner(`↩️ ${act.cls}-${sec} से आज का टिक हटाया गया`, label.slice(0, 48));
    } else {
      arr.push(today);
      store[stId].history[act.sess][sec] = arr;
      store[stId].done = true; store[stId].date = today; store[stId].label = label;
      const slIdx = typeof window.currentSlide === 'number' ? window.currentSlide : 0;
      recordSectionLastTaught(act.sess, act.cls, [sec], slIdx, label, true);
      showShabashBanner(`✅ ${act.cls}-${sec} (${arr.length}×) सेव!`, `${label} (${today})`);
    }
    const next = JSON.parse(JSON.stringify(store));
    saveSubtopicStore(next);
    window.renderSubtopicUI();
    SmartUndo.push({
      label: `${act.cls}-${sec}: ${label.slice(0, 22)}`,
      undo: () => { saveSubtopicStore(prev); window.renderSubtopicUI(); },
      redo: () => { saveSubtopicStore(next); window.renderSubtopicUI(); }
    });
  };

  window.toggleSubtopicDone = function (stId) {
    if (!SmartDB.isAdmin()) { openTeacherModal(); return; }
    const store = getSubtopicStore(), prev = JSON.parse(JSON.stringify(store));
    const act = getActiveTeachingCtx(), today = new Date().toISOString().slice(0, 10);
    const card = document.querySelector(`[data-subtopic-id="${stId}"]`);
    const label = card ? card.getAttribute('data-subtopic') : stId;

    if (!store[stId]) store[stId] = { done: true, date: today, label, history: {} };
    if (!store[stId].history) {
      const legacyDate = store[stId].date;
      store[stId].history = {};
      if (legacyDate) store[stId].history[act.sess] = { A: [legacyDate] };
    }
    if (!store[stId].history[act.sess]) store[stId].history[act.sess] = {};

    const allDoneToday = act.secs.every(s => {
      const d = store[stId].history[act.sess][s] || [];
      return d.length > 0 && d[d.length - 1] === today;
    });

    if (allDoneToday) {
      if (confirm(`क्या "${label.slice(0, 42)}" को ${act.cls}-${act.secs.join('+')} में आज एक बार फिर (Repeat) दर्ज करना है?

OK = Repeat (+1×) जोड़ें | Cancel = आज का टिक हटाएं`)) {
        act.secs.forEach(s => {
          const d = store[stId].history[act.sess][s] || [];
          d.push(today);
          store[stId].history[act.sess][s] = d;
        });
      } else {
        act.secs.forEach(s => {
          const d = store[stId].history[act.sess][s] || [];
          if (d[d.length - 1] === today) d.pop();
          store[stId].history[act.sess][s] = d;
        });
      }
    } else {
      act.secs.forEach(s => {
        const d = store[stId].history[act.sess][s] || [];
        d.push(today);
        store[stId].history[act.sess][s] = d;
      });
      store[stId].done = true; store[stId].date = today; store[stId].label = label;
      const slIdx = typeof window.currentSlide === 'number' ? window.currentSlide : 0;
      recordSectionLastTaught(act.sess, act.cls, act.secs, slIdx, label, true);
      const cnt = (store[stId].history[act.sess][act.secs[0]] || []).length;
      showShabashBanner(`✅ ${act.cls}-${act.secs.join('+')} ${cnt > 1 ? `(Repeat ${cnt}×)` : 'Completed'}!`, `${label} (${today})`);
    }
    const next = JSON.parse(JSON.stringify(store));
    saveSubtopicStore(next);
    window.renderSubtopicUI();
    SmartUndo.push({
      label: `${act.cls}-${act.secs.join('+')}: ${label.slice(0, 22)}`,
      undo: () => { saveSubtopicStore(prev); window.renderSubtopicUI(); },
      redo: () => { saveSubtopicStore(next); window.renderSubtopicUI(); }
    });
  };

  window.logTodaySubtopicsToDiary = function () {
    if (!SmartDB.isAdmin()) { openTeacherModal(); return; }
    const today = new Date().toISOString().slice(0, 10);
    const store = getSubtopicStore(), act = getActiveTeachingCtx();
    const todayItems = Object.values(store).filter(x => {
      if (!x) return false;
      const secMatch = act.secs.some(s => getSecDates(x, act.sess, s).includes(today));
      return secMatch || (x.done && x.date === today);
    }).map(x => x.label);
    const activeSlide = document.querySelector('.slide.active');
    const slideIdx = activeSlide ? Array.from(document.querySelectorAll('.slide')).indexOf(activeSlide) : 0;
    openMarkTaughtModal(slideIdx);
    if (todayItems.length > 0) {
      document.getElementById('mtTopic').value = todayItems.join(' ; ');
    }
  };

  window.openInspectionModal = function () {
    const cfg = SmartDB.getConfig(), act = getActiveTeachingCtx();
    const cards = Array.from(document.querySelectorAll('[data-subtopic]'));
    const store = getSubtopicStore();
    const secHeaders = act.availSecs.map(s => `<th>Sec ${s}</th>`).join('');
    let doneAct = 0;
    const rowsHtml = cards.map((c, idx) => {
      const id = c.getAttribute('data-subtopic-id');
      const lbl = c.getAttribute('data-subtopic');
      const rec = store[id];
      if (getSecDates(rec, act.sess, act.secs[0]).length > 0) doneAct++;
      const secCells = act.availSecs.map(s => {
        const d = getSecDates(rec, act.sess, s);
        if (!d.length) return `<td style="color:var(--muted);">⏳ —</td>`;
        return `<td style="color:var(--green);font-weight:700;">✅ ${d.length}×<br><small style="color:var(--muted);font-weight:500;">${d.join(', ')}</small></td>`;
      }).join('');
      return `<tr><td>${idx + 1}</td><td><strong>${lbl}</strong></td>${secCells}</tr>`;
    }).join('');
    document.getElementById('inspectionBody').innerHTML = `
      <div style="margin-bottom:12px;padding:10px 14px;border-radius:12px;background:var(--sub-bg);border:1px solid var(--border);font-size:0.94rem;">
        <strong>${cfg.schoolName}</strong> (${act.sess})<br>
        शिक्षक: <strong>${cfg.teacherName}</strong> (ID: ${cfg.teacherId}) &nbsp;|&nbsp; अध्याय: <strong style="color:var(--cyan)">${detectChapterName()}</strong> &nbsp;|&nbsp; Class ${act.cls}-${act.secs[0]} प्रगति: <strong style="color:var(--green)">${doneAct}/${cards.length} (${Math.round(doneAct*100/Math.max(1,cards.length))}%)</strong>
      </div>
      <div class="diary-tbl-wrap">
        <table class="diary-tbl">
          <thead><tr><th>#</th><th>Sub-Topic (उप-विषय)</th>${secHeaders}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>`;
    document.getElementById('inspectionModal').classList.add('show');
  };

  // Derivation Step-by-Step Helper (Global for Class 11/12 chapters)
  window.revealNextDerivStep = function (wrapId) {
    const wrap = document.getElementById(wrapId); if (!wrap) return;
    const hidden = wrap.querySelector('.deriv-step:not(.shown)');
    if (hidden) hidden.classList.add('shown');
  };
  window.revealAllDerivSteps = function (wrapId, show) {
    const wrap = document.getElementById(wrapId); if (!wrap) return;
    wrap.querySelectorAll('.deriv-step').forEach(el => el.classList.toggle('shown', show));
  };

  // ====== BOOT ======
  injectSharedUI();
  initDrawingCanvases();
  initEditableBlocks();
  injectAddBoxButtons();
  injectMarkTaughtButtons();
  initSubtopicTracker();
  renderCustomBoxes();
  injectMediaStrips();
  renderCustomQa();
  attachZoomButtons();
  updateAdminUI();
  if (typeof window.renderSubtopicUI === 'function') window.renderSubtopicUI();
  SmartDB.ensureTenantCache(SmartDB.getPortalTeacherId());
  applyDynamicSchoolBranding();
  if (SmartDB.getUrl() && navigator.onLine) {
    SmartDB.pullFromCloud(true);
  }

  // ==================== PHASE 1 PRO CLASSROOM ENGINE ====================

  // A. VISUAL NOTE DELETE LOCK TOGGLE
  window.toggleMediaManage = function (idx) {
    const strip = document.getElementById('mediaStrip_' + idx);
    const btn = document.getElementById('mediaLockBtn_' + idx);
    if (!strip || !btn) return;
    const on = strip.classList.toggle('media-manage-on');
    btn.textContent = on ? '🔓 Del Unlocked' : '🔒 Del Locked';
    btn.classList.toggle('danger', on);
  };

  // B. STAR DRAWER TRANSPARENCY (PERSISTED)
  window.setStarDrawerAlpha = function (pct) {
    const v = Math.max(35, Math.min(100, Number(pct) || 94));
    document.documentElement.style.setProperty('--sd-alpha', (v / 100).toFixed(2));
    localStorage.setItem('sc_sd_alpha', String(v));
    const lbl = document.getElementById('sdAlphaLbl'); if (lbl) lbl.textContent = v + '%';
    const rng = document.getElementById('sdAlphaRange'); if (rng) rng.value = v;
  };
  setStarDrawerAlpha(localStorage.getItem('sc_sd_alpha') || 94);

  // C. VOICE COMMANDS (ABSENT + PRESENT + +1/+2/+3 STARS + MINUS STAR) WITH 6-SEC UNDO TOAST
  let voiceUndoTimer = null, voiceUndoFn = null, activeSpeechRec = null;
  function showVoiceUndoToast(msg, undoCallback) {
    let t = document.getElementById('voiceUndoToast');
    if (!t) {
      t = document.createElement('div'); t.id = 'voiceUndoToast'; t.className = 'voice-undo-toast';
      t.innerHTML = `<span id="vutMsg"></span><button onclick="runVoiceUndo()">↩️ UNDO</button>`;
      document.body.appendChild(t);
    }
    voiceUndoFn = undoCallback;
    document.getElementById('vutMsg').textContent = msg;
    t.classList.add('show');
    clearTimeout(voiceUndoTimer);
    voiceUndoTimer = setTimeout(() => { t.classList.remove('show'); voiceUndoFn = null; }, 6000);
  }
  window.runVoiceUndo = function () {
    const t = document.getElementById('voiceUndoToast'); if (t) t.classList.remove('show');
    clearTimeout(voiceUndoTimer);
    if (typeof voiceUndoFn === 'function') { const fn = voiceUndoFn; voiceUndoFn = null; fn(); }
  };

  function parseSpokenWordsToDigits(txt) {
    let s = ' ' + String(txt || '').toLowerCase() + ' ';
    // Convert Devanagari numerals ०-९ to ASCII 0-9 first!
    s = s.replace(/[०-९]/g, ch => String('०१२३४५६७८९'.indexOf(ch)));
    // Unicode-safe word replacement (works for BOTH Hindi Devanagari and English/Hinglish!)
    const map = [
      ['zero', '0'], ['one', '1'], ['ek', '1'], ['एक', '1'],
      ['two', '2'], ['too', '2'], ['do', '2'], ['दो', '2'], ['double', '2'], ['डबल', '2'],
      ['three', '3'], ['teen', '3'], ['तीन', '3'], ['triple', '3'],
      ['four', '4'], ['chaar', '4'], ['चार', '4'],
      ['five', '5'], ['paanch', '5'], ['पांच', '5'], ['पाँच', '5'],
      ['six', '6'], ['chhah', '6'], ['छह', '6'], ['seven', '7'], ['saat', '7'], ['सात', '7'],
      ['eight', '8'], ['aath', '8'], ['आठ', '8'], ['nine', '9'], ['nau', '9'], ['नौ', '9'],
      ['ten', '10'], ['das', '10'], ['दस', '10'],
      ['eleven', '11'], ['twelve', '12'], ['thirteen', '13'], ['fourteen', '14'], ['fifteen', '15'],
      ['sixteen', '16'], ['seventeen', '17'], ['eighteen', '18'], ['nineteen', '19'], ['twenty', '20']
    ];
    map.forEach(([w, d]) => {
      s = s.replace(new RegExp('(^|[\\s,.;:!?()\\-])' + w + '(?=[\\s,.;:!?()\\-]|$)', 'gi'), '$1' + d);
    });
    // Common en-IN ASR quirk: "roll 14 to star" / "14 ko to star" -> "2 star"
    s = s.replace(/\bto\s+(star|stars|स्टार)/gi, '2 $1');
    return s;
  }

  function applyVoiceAttendance(sess, cls, secs, students, st, markAbsent, rawHeard) {
    const today = new Date().toISOString().slice(0, 10);
    const roll = String(st.Roll_No).trim();
    const key = String(st.Section) + ':' + roll;
    const logs = SmartDB.getAttendance();
    let idx = logs.findIndex(a => a.Date === today && a.Session === sess && String(a.Class) === String(cls));
    let createdNew = false, prevCopy = null;

    if (idx < 0) {
      createdNew = true;
      const newLog = {
        Log_ID: 'ATT_' + Date.now(),
        Date: today, Period: '1st', Class_Type: 'Theory',
        Session: sess, Class: cls, Sections: secs.join('+'),
        Chapter: detectChapterName(), Topic_Taught: '', Homework: '',
        Absent_Keys: '', Present_Count: students.length, Total_Count: students.length
      };
      logs.push(newLog);
      idx = logs.length - 1;
    } else {
      prevCopy = JSON.parse(JSON.stringify(logs[idx]));
    }

    const absSet = new Set(String(logs[idx].Absent_Keys || '').split(',').map(x => x.trim()).filter(Boolean));
    if (markAbsent) absSet.add(key);
    else absSet.delete(key);

    const absArr = Array.from(absSet);
    const tot = Number(logs[idx].Total_Count || logs[idx].Total_Students) || students.length;
    logs[idx].Absent_Keys = absArr.join(', ');
    logs[idx].Present_Count = Math.max(0, tot - absArr.length);
    logs[idx].Total_Count = tot;
    SmartDB.saveAttendanceList(logs);
    SmartDB.enqueue({ action: 'saveAttendance', record: logs[idx] });

    const label = markAbsent
      ? `❌ Roll ${roll} (${st.Name}) Marked ABSENT!`
      : `✅ Roll ${roll} (${st.Name}) Marked PRESENT!`;
    showShabashBanner(label, `Class ${cls}-${st.Section} • सुना: "${rawHeard}"`, 5000);
    showVoiceUndoToast(label, () => {
      const cur = SmartDB.getAttendance();
      if (createdNew) {
        const remId = logs[idx].Log_ID;
        SmartDB.saveAttendanceList(cur.filter(r => r.Log_ID !== remId));
        SmartDB.enqueue({ action: 'deleteAttendance', Log_ID: remId, skipBin: true });
      } else if (prevCopy) {
        const ci = cur.findIndex(r => r.Log_ID === prevCopy.Log_ID);
        if (ci >= 0) { cur[ci] = prevCopy; SmartDB.saveAttendanceList(cur); SmartDB.enqueue({ action: 'saveAttendance', record: prevCopy }); }
      }
      showShabashBanner(`↩️ Attendance वापस ली गई: ${st.Name}`, '', 4500);
    });
  }

  function classifyStarReason(reason) {
    const r = String(reason || '').toLowerCase();
    if (/(lab|practical|प्रयोग)/.test(r)) return 'lab';
    if (/(monthly|mid|final|exam|परीक्षा)/.test(r)) return 'exam';
    if (/(weekly|test|जाँच|rank)/.test(r)) return 'test';
    return 'live';
  }
  window.getStarCategoryBreakdown = function (starsList) {
    const out = { live: 0, test: 0, exam: 0, lab: 0, total: 0 };
    (starsList || []).forEach(s => {
      const pts = Number(s.Stars) || 1;
      const cat = classifyStarReason(s.Reason);
      out[cat] += pts;
      out.total += pts;
    });
    return out;
  };

  function parseSpokenSection(raw) {
    const s = String(raw || '').toLowerCase();
    const m = s.match(/(?:section|sec|सेक्शन|वर्ग)\s*([a-f]|ए|बी|सी|डी|ई)\b/i);
    if (!m) return null;
    const map = { 'a':'A', 'ए':'A', 'b':'B', 'बी':'B', 'c':'C', 'सी':'C', 'd':'D', 'डी':'D', 'e':'E', 'ई':'E', 'f':'F' };
    return map[m[1].toLowerCase()] || m[1].toUpperCase();
  }

  function showPhotoConfirmBanner(st, cls, title, sub) {
    const av = st.Photo
      ? `<img src="${st.Photo}" style="width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid #fff;vertical-align:middle;margin-right:10px;">`
      : '';
    showShabashBanner(`<div style="display:flex;align-items:center;justify-content:center;">${av}<span>${title}</span></div>`, sub, 4800);
  }

  window.openVoiceProfileCard = function (sess, cls, sec, roll) {
    const st = SmartDB.getStudents().find(s =>
      s.Session === sess && String(s.Class) === String(cls) && String(s.Section) === String(sec) && String(s.Roll_No).trim() === String(roll).trim()
    );
    if (!st) return;
    let m = document.getElementById('voiceProfileModal');
    if (!m) {
      m = document.createElement('div');
      m.className = 'modal-bg';
      m.id = 'voiceProfileModal';
      m.innerHTML = `<div class="modal"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><h3 style="margin:0;">🪪 Student Live Card</h3><button class="en-pill-btn" style="border-color:var(--coral);color:var(--coral);" onclick="closeModal('voiceProfileModal')">✖</button></div><div id="voiceProfileBody"></div></div>`;
      document.body.appendChild(m);
    }
    const key = String(sec) + ':' + String(roll).trim();
    const logs = SmartDB.getAttendance().filter(a =>
      a.Session === sess && String(a.Class) === String(cls) &&
      String(a.Sections || a.Section || '').split('+').map(x => x.trim()).includes(String(sec))
    );
    let pres = 0;
    logs.forEach(l => {
      const absSet = new Set(String(l.Absent_Keys || '').split(',').map(x => x.trim()).filter(Boolean));
      if (!absSet.has(key)) pres++;
    });
    const attPct = logs.length ? Math.round((pres / logs.length) * 100) : 100;
    const stStars = SmartDB.getStars().filter(x =>
      x.Session === sess && String(x.Class) === String(cls) && String(x.Section) === String(sec) && String(x.Roll_No).trim() === String(roll).trim()
    );
    const br = window.getStarCategoryBreakdown(stStars);
    const talents = String(st.Talents || '').split(',').map(x => x.trim()).filter(Boolean);
    const av = st.Photo
      ? `<img src="${st.Photo}" alt="${st.Name}">`
      : `<div class="voice-profile-av">${(st.Name || 'S').charAt(0).toUpperCase()}</div>`;
    const safeName = st.Name.replace(/'/g, "\\'");

    document.getElementById('voiceProfileBody').innerHTML = `
      <div class="voice-profile-head">
        ${av}
        <div>
          <strong style="font-size:1.15rem;color:var(--text);">${st.Name}</strong>
          <div style="font-size:0.84rem;color:var(--cyan);font-weight:800;">Class ${cls}-${sec} • Roll ${roll}</div>
          <div style="font-size:0.8rem;color:var(--muted);">पिता: ${st.Father_Name || '-'} | उपस्थिति: <strong style="color:${attPct>=75?'var(--green)':'var(--coral)'}">${attPct}% (${pres}/${logs.length})</strong></div>
        </div>
      </div>
      <div class="star-cat-grid">
        <div class="star-cat-box"><small>🏫 Live Class</small><strong>${br.live} ⭐</strong></div>
        <div class="star-cat-box"><small>📝 Weekly Test</small><strong>${br.test} ⭐</strong></div>
        <div class="star-cat-box"><small>🏆 Exam</small><strong>${br.exam} ⭐</strong></div>
        <div class="star-cat-box"><small>🔬 Lab</small><strong>${br.lab} ⭐</strong></div>
      </div>
      ${talents.length ? `<div style="margin:6px 0;"><small style="color:var(--muted);font-weight:700;">🌟 Talents:</small> ${talents.map(t => `<span class="talent-badge-mini">${t}</span>`).join('')}</div>` : ''}
      <div style="border-top:1px solid var(--border);padding-top:10px;margin-top:8px;display:flex;flex-direction:column;gap:8px;">
        <div class="btn-row">
          <button class="sbtn success" style="flex:1" onclick="voiceQuickAtt('${sess}','${cls}','${sec}','${roll}',false)">✅ Mark Present</button>
          <button class="sbtn danger" style="flex:1" onclick="voiceQuickAtt('${sess}','${cls}','${sec}','${roll}',true)">❌ Mark Absent</button>
        </div>
        <div class="btn-row">
          <button class="star-add-btn" style="flex:1" onclick="voiceQuickStar('${sess}','${cls}','${sec}','${roll}','${safeName}',1)">+1 ⭐</button>
          <button class="star-add-btn two" style="flex:1" onclick="voiceQuickStar('${sess}','${cls}','${sec}','${roll}','${safeName}',2)">+2 ⭐</button>
          <button class="star-add-btn three" style="flex:1" onclick="voiceQuickStar('${sess}','${cls}','${sec}','${roll}','${safeName}',3)">+3 ⭐</button>
        </div>
      </div>`;
    m.classList.add('show');
  };

  window.voiceQuickAtt = function (sess, cls, sec, roll, markAbsent) {
    const students = SmartDB.getStudents().filter(s => s.Session === sess && String(s.Class) === String(cls) && String(s.Section) === String(sec));
    const st = students.find(s => String(s.Roll_No).trim() === String(roll).trim());
    if (!st) return;
    applyVoiceAttendance(sess, cls, [sec], students, st, markAbsent, 'Profile Tap');
    openVoiceProfileCard(sess, cls, sec, roll);
  };

  window.voiceQuickStar = function (sess, cls, sec, roll, name, pts) {
    const chapter = detectChapterName(), today = new Date().toISOString().slice(0, 10);
    const starRec = {
      ID: 'ST' + Date.now() + Math.floor(Math.random() * 99),
      Timestamp: new Date().toLocaleString('en-IN'), Date: today,
      Session: sess, Class: cls, Section: sec, Roll_No: roll, Student_Name: name,
      Chapter: chapter, Stars: pts, Reason: 'Live Class Answer'
    };
    SmartDB.addStarRecord(starRec);
    playCelebrateChime();
    const st = SmartDB.getStudents().find(s => s.Session === sess && String(s.Class) === String(cls) && String(s.Section) === String(sec) && String(s.Roll_No).trim() === String(roll).trim());
    if (st) showPhotoConfirmBanner(st, cls, `⭐ शाबाश! ${name} +${pts} Star!`, `Class ${cls}-${sec} • Roll ${roll}`);
    if (document.getElementById('starDrawer')) renderStarDrawer();
    openVoiceProfileCard(sess, cls, sec, roll);
  };

  window.startVoiceCommand = function () {
    if (!SmartDB.isAdmin()) { openTeacherModal(); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return alert('⚠️ आपका ब्राउज़र Voice Command सपोर्ट नहीं करता (Chrome / Android Chrome का उपयोग करें)।');
    if (activeSpeechRec) { try { activeSpeechRec.stop(); } catch (e) {} activeSpeechRec = null; return; }

    initDrawerDropdowns();
    const rec = new SR();
    activeSpeechRec = rec;
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    const setMicUI = (on) => {
      ['voiceFab', 'sdVoiceBtn'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('listening', on);
      });
    };
    setMicUI(true);
    showShabashBanner('🎙️ सुन रहा हूँ... बोलें!', 'उदा: "Section B Roll 14 dikhaiye" | "Roll 14 3 star" | "Roll 14 present"', 6000);

    rec.onresult = (ev) => {
      const raw = (ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '';
      const norm = parseSpokenWordsToDigits(raw);
      const nums = (norm.match(/\d+/g) || []).map(Number);
      if (nums.length === 0) {
        showShabashBanner('❓ रोल नंबर समझ नहीं आया', `सुना गया: "${raw}"`, 5000);
        return;
      }
      const roll = String(nums[0]);
      const sess = document.getElementById('sdSession').value;
      const cls = document.getElementById('sdClass').value;
      const spokenSec = parseSpokenSection(raw);
      const secs = spokenSec ? [spokenSec] : getDrawerSelectedSections();
      const secSet = new Set(secs);
      const students = SmartDB.getStudents().filter(s => s.Session === sess && String(s.Class) === String(cls) && secSet.has(String(s.Section)));
      const st = students.find(s => String(s.Roll_No).trim() === roll);
      if (!st) {
        showShabashBanner(`❌ Roll ${roll} नहीं मिला`, `Class ${cls} (${secs.join('+')}) • सुना: "${raw}"`, 5000);
        return;
      }

      // 0. CHECK DISPLAY / SHOW / DIKHAIYE / PROFILE COMMAND!
      const isShowCmd = /(display|show|dikhaiye|dikhao|dikha|darshaiye|profile|card|दिखाइए|दिखाओ|दर्शाइए|प्रोफाइल|खोलो)/i.test(raw);
      if (isShowCmd) {
        playCelebrateChime();
        openVoiceProfileCard(sess, cls, String(st.Section), roll);
        showPhotoConfirmBanner(st, cls, `🪪 ${st.Name} (${st.Section}-${roll})`, `सुना: "${raw}"`);
        return;
      }

      // 1. CHECK ABSENT COMMAND FIRST!
      const isAbsentCmd = /(absent|एब्सेंट|अनुपस्थित|गैरहाजिर|absentee|\babs\b)/i.test(raw);
      if (isAbsentCmd) {
        applyVoiceAttendance(sess, cls, secs, students, st, true, raw);
        showPhotoConfirmBanner(st, cls, `❌ ${st.Name} (${st.Section}-${roll}) ABSENT`, `Class ${cls}-${st.Section} • सुना: "${raw}"`);
        return;
      }

      // 2. CHECK PRESENT COMMAND!
      const isPresentCmd = /(present|प्रेजेंट|हाजिर|hazir)/i.test(raw);
      if (isPresentCmd) {
        applyVoiceAttendance(sess, cls, secs, students, st, false, raw);
        showPhotoConfirmBanner(st, cls, `✅ ${st.Name} (${st.Section}-${roll}) PRESENT`, `Class ${cls}-${st.Section} • सुना: "${raw}"`);
        return;
      }

      // 3. CHECK MINUS / DEDUCT STAR COMMAND!
      const isMinusCmd = /(minus|माइनस|remove|हटाओ|हटा|कम|cut|deduct|-\s*\d)/i.test(raw);
      if (isMinusCmd) {
        const allStars = SmartDB.getStars();
        const revIdx = [...allStars].reverse().findIndex(x =>
          x.Session === sess && String(x.Class) === String(cls) &&
          String(x.Section) === String(st.Section) && String(x.Roll_No).trim() === roll
        );
        if (revIdx >= 0) {
          const target = allStars[allStars.length - 1 - revIdx];
          SmartDB.deleteStarRecord(target.ID);
          renderStarDrawer();
          const removedPts = Number(target.Stars) || 1;
          showPhotoConfirmBanner(st, cls, `➖ हटाया गया (−${removedPts}⭐): ${st.Name}`, `सुना: "${raw}"`);
          showVoiceUndoToast(`➖ −${removedPts}⭐ removed from Roll ${roll} (${st.Name})`, () => {
            SmartDB.addStarRecord(target); renderStarDrawer();
            showShabashBanner(`↩️ वापस जोड़ा गया (+${removedPts}⭐): ${st.Name}`, '', 4500);
          });
        } else {
          showShabashBanner(`ℹ️ ${st.Name} के पास कोई Star नहीं है`, `सुना: "${raw}"`, 4500);
        }
        return;
      }

      // 4. CHECK EXPLICIT STAR AWARD INTENT (+1, +2, +3...)
      const hasStarIntent = /(star|स्टार|तारा|point|पॉइंट|bonus|plus|\+)/i.test(raw) || nums.length >= 2;
      if (!hasStarIntent) {
        // Default helpful action: open profile card if roll spoken cleanly
        openVoiceProfileCard(sess, cls, String(st.Section), roll);
        showPhotoConfirmBanner(st, cls, `🪪 ${st.Name} (${st.Section}-${roll})`, `1-Tap Present / Absent / Star दें • सुना: "${raw}"`);
        return;
      }

      let pts = 1;
      if (nums.length >= 2 && nums[1] >= 1 && nums[1] <= 5) {
        pts = nums[1];
      } else {
        const afterRoll = norm.slice(norm.indexOf(roll) + roll.length);
        const m2 = afterRoll.match(/\d+/);
        if (m2 && Number(m2[0]) >= 1 && Number(m2[0]) <= 5) pts = Number(m2[0]);
      }

      giveLiveStar(String(st.Section), roll, st.Name, pts);
      showPhotoConfirmBanner(st, cls, `⭐ शाबाश! ${st.Name} (${st.Section}-${roll}) +${pts} Star!`, `सुना: "${raw}" • Class ${cls}-${st.Section}`);
      showVoiceUndoToast(`🎙️ +${pts}⭐ → Roll ${roll} (${st.Name})`, () => SmartUndo.undo());
    };
    rec.onerror = (e) => { showShabashBanner('🎙️ Voice रुका', e.error || 'Try again', 3500); };
    rec.onend = () => { activeSpeechRec = null; setMicUI(false); };
    try { rec.start(); } catch (e) { activeSpeechRec = null; setMicUI(false); }
  };

  // D. TEXTBOOK PHYSICS MATH TYPOGRAPHY ENGINE (VECTORS, FULL-ROOF SQRT, STACKED FRACTIONS, SI UNITS, SUB/SUP)
  function formatPhysicsMathString(txt) {
    if (!txt || /https?:\/\//i.test(txt)) return txt;
    let out = txt;

    // 0. Render inline LaTeX ($...$ / $$...$$) used in Class 9 & Class 12 chapters
    if (out.includes('$') || out.includes('\\')) {
      const latexToHtml = (expr) => {
        let s = String(expr || '').trim();
        s = s.replace(/\\text\{([^}]*)\}/g, '$1')
             .replace(/\\mathrm\{([^}]*)\}/g, '$1')
             .replace(/\\vec\{([^}]+)\}/g, '<span class="m-vec">$1</span>')
             .replace(/\\times/g, '×').replace(/\\cdot/g, '·').replace(/\\div/g, '÷')
             .replace(/\\pm/g, '±').replace(/\\propto/g, '∝').replace(/\\approx/g, '≈')
             .replace(/\\neq/g, '≠').replace(/\\le/g, '≤').replace(/\\ge/g, '≥')
             .replace(/\\infty/g, '∞').replace(/\\Rightarrow/g, '⇒').replace(/\\rightarrow/g, '→')
             .replace(/\\Delta/g, 'Δ').replace(/\\pi/g, 'π').replace(/\\theta/g, 'θ')
             .replace(/\\alpha/g, 'α').replace(/\\beta/g, 'β').replace(/\\gamma/g, 'γ')
             .replace(/\\lambda/g, 'λ').replace(/\\mu/g, 'μ').replace(/\\rho/g, 'ρ')
             .replace(/\\sigma/g, 'σ').replace(/\\omega/g, 'ω').replace(/\\Omega/g, 'Ω')
             .replace(/\\phi/g, 'φ').replace(/\\epsilon/g, 'ε').replace(/\\varepsilon/g, 'ε')
             .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '<span class="m-frac"><span class="m-num">$1</span><span class="m-den">$2</span></span>')
             .replace(/\\sqrt\{([^{}]+)\}/g, '<span class="m-sqrt"><span class="m-rad">√</span><span class="m-rad-body">$1</span></span>')
             .replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>')
             .replace(/_\{([^{}]+)\}/g, '<sub>$1</sub>')
             .replace(/\\[,;! ]/g, ' ');
        return s;
      };
      out = out.replace(/\$\$([^$\n]+)\$\$/g, (_, e) => latexToHtml(e));
      out = out.replace(/\$([^$\n\u0900-\u097F]{1,140})\$/g, (m, e) => /[A-Za-z0-9\\]/.test(e) ? latexToHtml(e) : m);
    }

    // 1. Spaced pipe separator " | " -> clean wide comma (keeps modulus |A|, |A⃗ + B⃗|)
    out = out.replace(/\s+\|\s+/g, '<span class="m-sep">,</span>');

    // 2. Combining right vector arrow (U+20D7) -> crisp CSS arrow centered ABOVE letter
    out = out.replace(/([A-Za-zα-ωΑ-Ωτ])\u20D7/g, '<span class="m-vec">$1</span>');

    // 3. Compound SI units -> textbook negative-exponent notation (m s⁻¹, m s⁻², km h⁻¹, etc.)
    const unitRules = [
      [/\bkg[\s·\-]?m\s*\/\s*s²/g, 'kg m s<sup>−2</sup>'],
      [/\bkg[\s·\-]?m\s*\/\s*s\b/g, 'kg m s<sup>−1</sup>'],
      [/\bJ\s*\/\s*kg[\s·]?K\b/g, 'J kg<sup>−1</sup> K<sup>−1</sup>'],
      [/\bJ\s*\/\s*mol[\s·]?K\b/g, 'J mol<sup>−1</sup> K<sup>−1</sup>'],
      [/\bW\s*\/\s*m[\s·]?K\b/g, 'W m<sup>−1</sup> K<sup>−1</sup>'],
      [/\b(m|cm|mm|km|rad)\s*\/\s*s²/g, '$1 s<sup>−2</sup>'],
      [/\b(m|cm|mm|km|rad)\s*\/\s*s\b/g, '$1 s<sup>−1</sup>'],
      [/\bkm\s*\/\s*h(?:r)?\b/g, 'km h<sup>−1</sup>'],
      [/\bN\s*\/\s*m²/g, 'N m<sup>−2</sup>'],
      [/\bN\s*\/\s*m\b/g, 'N m<sup>−1</sup>'],
      [/\bkg\s*\/\s*m³/g, 'kg m<sup>−3</sup>'],
      [/\bg\s*\/\s*cm³/g, 'g cm<sup>−3</sup>'],
      [/\bcal\s*\/\s*g\b/g, 'cal g<sup>−1</sup>']
    ];
    unitRules.forEach(([rgx, rep]) => { out = out.replace(rgx, rep); });

    // 4. Unicode common fractions -> stacked
    const fracHtml = (n, d) => `<span class="m-frac"><span class="m-num">${n.trim()}</span><span class="m-den">${d.trim()}</span></span>`;
    out = out.replace(/½/g, fracHtml('1', '2'))
             .replace(/⅓/g, fracHtml('1', '3'))
             .replace(/¼/g, fracHtml('1', '4'))
             .replace(/⅔/g, fracHtml('2', '3'))
             .replace(/¾/g, fracHtml('3', '4'));

    // 5. Subscripts (v_man, A_x, a_net) & Caret Superscripts (PV^γ, t^(1/2)) outside HTML tags
    const parts = out.split(/(<[^>]+>)/g);
    for (let i = 0; i < parts.length; i += 2) {
      parts[i] = parts[i].replace(/([A-Za-zα-ωΑ-ΩΔ])_([A-Za-z0-9,]+)/g, '$1<sub>$2</sub>');
      parts[i] = parts[i].replace(/\^\(([^()]{1,18})\)/g, '<sup>$1</sup>');
      parts[i] = parts[i].replace(/\^([−\-+]?[A-Za-z0-9γ]+)/g, '<sup>$1</sup>');
    }
    out = parts.join('');

    // 5b. Custom inline frac(num, den) helper from symbol bar
    out = out.replace(/\bfrac\(\s*([^(),]+?)\s*,\s*([^(),]+?)\s*\)/g, (m, a, b) => fracHtml(a, b));

    // 6. Stacked Fractions (handles (5/18), h'/h, m(v-u)/t, A⃗/|A⃗|, B sin θ / (A + B cos θ), v_man/v_rain, 2h/g)
    out = out.replace(/\(\s*(\d{1,3})\s*\/\s*(\d{1,3})\s*\)/g, (m, a, b) => fracHtml(a, b));
    const atom = '(?:\\|(?:<span class="m-vec">[^<]+<\\/span>|[A-Za-z0-9Δωθφλρσημγπ²³¹⁰₀₁₂₃₄₅₆₇₈₉′\']+)(?:<sub>[^<]+<\\/sub>)?\\||<span class="m-vec">[^<]+<\\/span>|[A-Za-z0-9Δωθφλρσημγπ²³¹⁰₀₁₂₃₄₅₆₇₈₉′\']+)(?:<(?:sub|sup)>[^<]+<\\/(?:sub|sup)>)*';
    const trigProd = '(?:' + atom + '\\s+)?(?:sin|cos|tan)[²³]?\\s*(?:2\\s*)?[θθαβφ]+';
    const numTok = '(?:\\([^()]{1,38}\\)|' + trigProd + '|' + atom + ')';
    const denTok = '(?:\\([^()]{1,38}\\)|' + atom + ')';
    const fracRgx = new RegExp('(' + numTok + ')\\s*\\/\\s*(' + denTok + ')', 'g');

    out = out.replace(fracRgx, (m, num, den, offset, full) => {
      const hasMathTag = /<(?:sub|sup)|m-vec/.test(num) || /<(?:sub|sup)|m-vec/.test(den);
      const plainN = num.replace(/<[^>]+>|[()]/g, '').trim();
      const plainD = den.replace(/<[^>]+>|[()]/g, '').trim();
      if (/^\d{1,2}\/\d{1,2}\/\d{2,4}/.test(full.slice(offset, offset + m.length + 6))) return m;
      if (/^0\d$/.test(plainD)) return m;
      if (!hasMathTag && !/\b(sin|cos|tan)\b/.test(plainN)) {
        if (/^[A-Za-z]{4,}$/.test(plainN) || /^[A-Za-z]{4,}$/.test(plainD)) return m;
      }
      if (/^(beats|rev|cycles|₹|Rs)$/i.test(plainN)) return m;
      const nStr = (num.startsWith('(') && num.endsWith(')')) ? num.slice(1, -1) : num;
      const dStr = (den.startsWith('(') && den.endsWith(')')) ? den.slice(1, -1) : den;
      return fracHtml(nStr, dStr);
    });

    // 7. Square Root Full-Roof Vinculum: √(A² + B² + 2AB cos θ), √(2h/g), √2, √gR
    if (out.includes('√')) {
      let res = '', i = 0, n = out.length;
      while (i < n) {
        if (out[i] === '√') {
          let j = i + 1;
          while (j < n && out[j] === ' ') j++;
          if (j < n && (out[j] === '(' || out[j] === '[')) {
            const openC = out[j], closeC = openC === '(' ? ')' : ']';
            let depth = 1, k = j + 1;
            while (k < n && depth > 0) {
              if (out[k] === openC) depth++;
              else if (out[k] === closeC) depth--;
              k++;
            }
            if (depth === 0) {
              const inner = out.slice(j + 1, k - 1);
              res += `<span class="m-sqrt"><span class="m-rad">√</span><span class="m-rad-body">${inner}</span></span>`;
              i = k; continue;
            }
          }
          const rest = out.slice(j);
          const mt = rest.match(/^(?:<span class="m-frac">.*?<\/span><\/span><\/span>|[A-Za-z0-9μₛγπρgRhL₂₃²³]+(?:<sub>[^<]+<\/sub>)?)/);
          if (mt) {
            res += `<span class="m-sqrt"><span class="m-rad">√</span><span class="m-rad-body">${mt[0]}</span></span>`;
            i = j + mt[0].length; continue;
          }
        }
        res += out[i]; i++;
      }
      out = res;
    }
    return out;
  }

  function formatPhysicsMath(root) {
    if (!root) return;
    const skipTags = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'BUTTON', 'A', 'CANVAS', 'SVG', 'CODE']);
    const targets = root.matches && root.matches('.formula-math-scope')
      ? [root]
      : root.querySelectorAll('.wb-badge, .big-formula, .dim-code, .box p, .box li, .box td, .box th, .tip-pill, .en-block, .hw-ans-box, .qa-q, .qa-sol, .copy-box p, .copy-box li, .hw-box li, .deriv-step, .formula-row-val, .v-card, .q-text, .q-exp');

    function walkNode(node) {
      if (node.nodeType === 1) {
        if (skipTags.has(node.tagName) || node.classList.contains('m-frac') || node.classList.contains('m-vec') || node.classList.contains('m-sqrt') || node.classList.contains('subtopic-bar') || node.classList.contains('qa-tag') || node.classList.contains('en-pill-btn')) return;
        Array.from(node.childNodes).forEach(walkNode);
        return;
      }
      if (node.nodeType !== 3) return;
      const txt = node.nodeValue;
      if (!txt || !(/[\/½⅓¼⅔¾√\u20D7_|^$\\]/.test(txt))) return;
      const out = formatPhysicsMathString(txt);
      if (out !== txt) {
        const span = document.createElement('span');
        span.innerHTML = out;
        node.parentNode.replaceChild(span, node);
      }
    }
    targets.forEach(t => walkNode(t));
  }
  window.formatPhysicsMath = formatPhysicsMath;

  // E. SIMULATOR ⛶ FIT-TO-TV SIDE-BY-SIDE MODE
  function initSimFitButtons() {
    if (!IS_CHAPTER) return;
    document.querySelectorAll('.sim-card').forEach((card, idx) => {
      const head = card.querySelector('.sim-head');
      if (!head || head.querySelector('.sim-fit-btn')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'en-pill-btn sim-fit-btn';
      btn.style.cssText = 'border-color:var(--cyan);color:var(--cyan);margin-left:auto;';
      btn.textContent = '⛶ TV Fit';
      btn.title = 'Fullscreen Side-by-Side Simulator for TV';
      btn.onclick = () => toggleSimFitTv(card, btn);
      head.appendChild(btn);
    });
  }

  window.toggleSimFitTv = function (card, btn) {
    const entering = !card.classList.contains('sim-fit-tv');
    if (entering) {
      const head = card.querySelector('.sim-head');
      const leftWrap = document.createElement('div'); leftWrap.className = 'sim-fit-left';
      const rightWrap = document.createElement('div'); rightWrap.className = 'sim-fit-right';
      const children = Array.from(card.children).filter(el => el !== head);
      card._origChildrenOrder = children;
      children.forEach(ch => {
        if (ch.tagName === 'CANVAS' || ch.classList.contains('sim-canvas') || ch.classList.contains('sim-cv') || ch.classList.contains('canvas-wrap') || ch.classList.contains('sim-stage') || ch.classList.contains('play-scrubber-bar') || ch.classList.contains('ctrl-row')) leftWrap.appendChild(ch);
        else rightWrap.appendChild(ch);
      });
      card.appendChild(leftWrap);
      card.appendChild(rightWrap);
      card.classList.add('sim-fit-tv');
      btn.textContent = '✖ Exit TV';
      btn.style.borderColor = 'var(--coral)'; btn.style.color = 'var(--coral)';
      document.body.style.overflow = 'hidden';
    } else {
      card.classList.remove('sim-fit-tv');
      const leftWrap = card.querySelector('.sim-fit-left'), rightWrap = card.querySelector('.sim-fit-right');
      if (card._origChildrenOrder) {
        card._origChildrenOrder.forEach(ch => card.appendChild(ch));
      }
      if (leftWrap) leftWrap.remove();
      if (rightWrap) rightWrap.remove();
      btn.textContent = '⛶ TV Fit';
      btn.style.borderColor = 'var(--cyan)'; btn.style.color = 'var(--cyan)';
      document.body.style.overflow = '';
    }
    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
      if (typeof window.onSlideChange === 'function' && typeof window.currentSlide === 'number') {
        window.onSlideChange(window.currentSlide);
      }
    }, 60);
  };

  // F. PURE TV MODE + SCREEN WAKE LOCK + HIGH CONTRAST + TV SAFE PRIVACY
  let wakeLockSentinel = null, wakeLockOn = false;
  async function requestWakeLock(silent = true) {
    if (!('wakeLock' in navigator)) {
      if (!silent) showShabashBanner('⚠️ Wake Lock not supported', 'Keep screen timeout high in Android Settings');
      return;
    }
    try {
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      wakeLockOn = true;
      updateToolTiles();
      if (!silent) showShabashBanner('🔋 Screen Wake Lock ON', 'Casting के दौरान फोन लॉक नहीं होगा');
    } catch (e) { wakeLockOn = false; updateToolTiles(); }
  }
  window.toggleWakeLock = async function () {
    if (wakeLockOn && wakeLockSentinel) {
      try { await wakeLockSentinel.release(); } catch (e) {}
      wakeLockSentinel = null; wakeLockOn = false; updateToolTiles();
      showShabashBanner('🔋 Screen Wake Lock OFF', '');
    } else {
      await requestWakeLock(false);
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && (wakeLockOn || document.body.classList.contains('pure-tv'))) {
      requestWakeLock(true);
    }
  });

  window.togglePureTv = function (force) {
    const on = typeof force === 'boolean' ? force : !document.body.classList.contains('pure-tv');
    document.body.classList.toggle('pure-tv', on);
    if (on) {
      requestWakeLock(true);
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      showShabashBanner('🎬 Pure TV Mode ON', '88%+ Clean Screen • Wake Lock Active');
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    updateToolTiles();
  };

  window.toggleHighContrast = function () {
    const on = document.body.classList.toggle('tv-high-contrast');
    localStorage.setItem('sc_high_contrast', on ? '1' : '0');
    updateToolTiles();
  };
  if (localStorage.getItem('sc_high_contrast') === '1') document.body.classList.add('tv-high-contrast');

  window.toggleTvSafeMode = function () {
    const on = document.body.classList.toggle('tv-safe-mode');
    localStorage.setItem('sc_tv_safe', on ? '1' : '0');
    updateToolTiles();
    showShabashBanner(on ? '🛡️ TV Safe Privacy ON' : '🔓 TV Safe Privacy OFF', on ? 'Phone/Marks/Private fields masked on TV' : '');
  };
  if (localStorage.getItem('sc_tv_safe') === '1') document.body.classList.add('tv-safe-mode');

  // G. CLASS COUNTDOWN TIMER PILL
  let ctInterval = null, ctLeft = 0, ctRunning = false;
  function renderTimerPill() {
    const el = document.getElementById('ctTimeTxt'), pill = document.getElementById('classTimerPill');
    if (!el || !pill) return;
    const m = Math.floor(ctLeft / 60), s = ctLeft % 60;
    el.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    pill.classList.toggle('urgent', ctLeft > 0 && ctLeft <= 10);
  }
  window.startClassTimer = function (sec) {
    const pill = document.getElementById('classTimerPill');
    if (pill) pill.classList.add('show');
    ctLeft = sec; ctRunning = true; renderTimerPill();
    clearInterval(ctInterval);
    ctInterval = setInterval(() => {
      if (!ctRunning) return;
      ctLeft--;
      renderTimerPill();
      if (ctLeft <= 0) {
        clearInterval(ctInterval); ctRunning = false;
        playCelebrateChime();
        showShabashBanner('⏰ Time Up! समय समाप्त!', 'अब उत्तर की जाँच करें');
      }
    }, 1000);
  };
  window.toggleClassTimerPause = () => { ctRunning = !ctRunning; };
  window.closeClassTimer = () => { clearInterval(ctInterval); ctRunning = false; const p = document.getElementById('classTimerPill'); if (p) p.classList.remove('show'); };

  // H. REVISION PINS (NEXT-DAY 5-MIN RECAP)
  function getRevPins() { return safeParse('sc_revision_pins', []); }
  function saveRevPins(arr) { localStorage.setItem('sc_revision_pins', JSON.stringify(arr)); }
  window.pinCurrentSlideForRevision = function () {
    if (!IS_CHAPTER) return;
    const idx = typeof window.currentSlide === 'number' ? window.currentSlide : 0;
    const sl = document.querySelectorAll('.slide')[idx];
    const lbl = (sl && sl.querySelector('h2')) ? sl.querySelector('h2').textContent.trim() : ('Slide ' + (idx + 1));
    const url = (window.location.pathname.split('/').pop() || '') + '#slide=' + idx;
    const pins = getRevPins();
    if (!pins.some(p => p.url === url)) {
      pins.unshift({ id: 'RP' + Date.now(), chapter: detectChapterName(), label: lbl.slice(0, 72), url, date: new Date().toISOString().slice(0, 10) });
      saveRevPins(pins.slice(0, 20));
      showShabashBanner('📌 कल के रिवीजन के लिए Pin हो गया!', lbl.slice(0, 50));
    } else {
      showShabashBanner('📌 यह स्लाइड पहले से Pinned है!', '');
    }
    toggleToolsMenu(false);
  };

  // I. 1-CLICK AUTO FORMULA SHEET (PRINT PDF + COPY)
  window.openFormulaSheet = function () {
    if (!IS_CHAPTER) return alert('Formula Sheet किसी भी चैप्टर के अंदर से खोलें।');
    toggleToolsMenu(false);
    const cfg = SmartDB.getConfig();
    const items = [];
    document.querySelectorAll('.slide').forEach((sl, si) => {
      const slTitle = sl.dataset.label || ('Class ' + (si + 1));
      const wb = sl.querySelector('.wb-badge');
      if (wb) items.push({ grp: slTitle, html: wb.innerHTML.replace(/^✍️\s*Board:\s*/i, '') });
      sl.querySelectorAll('.big-formula').forEach(bf => items.push({ grp: slTitle, html: bf.innerHTML }));
    });
    const rows = items.map((it, i) => `
      <div style="padding:8px 12px;border-radius:10px;border:1px solid var(--border);background:var(--sub-bg);display:flex;gap:10px;align-items:center;">
        <span style="font-size:0.74rem;font-weight:800;color:var(--yellow);min-width:74px;">${it.grp}</span>
        <div class="formula-row-val" style="font-weight:700;font-size:0.96rem;color:var(--text);">${it.html}</div>
      </div>`).join('');
    document.getElementById('formulaSheetBody').innerHTML = `
      <div style="text-align:center;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid var(--border);">
        <strong style="color:var(--cyan);font-size:1.05rem;">${cfg.schoolName}</strong><br>
        <span style="color:var(--yellow);font-weight:800;">📄 Quick Formula Sheet — ${detectChapterName()}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;">${rows || '<p>कोई सूत्र नहीं मिला।</p>'}</div>`;
    formatPhysicsMath(document.getElementById('formulaSheetBody'));
    document.getElementById('formulaSheetModal').classList.add('show');
  };
  window.printCustomSheet = function (sourceId) {
    const src = document.getElementById(sourceId); if (!src) return;
    let ps = document.getElementById('customPrintSheet');
    if (!ps) { ps = document.createElement('div'); ps.id = 'customPrintSheet'; document.body.appendChild(ps); }
    ps.innerHTML = src.innerHTML;
    document.body.classList.add('printing-custom');
    window.print();
    setTimeout(() => document.body.classList.remove('printing-custom'), 400);
  };

  // J. 1-CLICK WHATSAPP HOMEWORK SHARE
  window.shareSlideHomeworkWA = function () {
    if (!IS_CHAPTER) return;
    toggleToolsMenu(false);
    const idx = typeof window.currentSlide === 'number' ? window.currentSlide : 0;
    const sl = document.querySelectorAll('.slide')[idx];
    const h2 = sl && sl.querySelector('h2') ? sl.querySelector('h2').textContent.trim() : '';
    const hwLis = sl ? Array.from(sl.querySelectorAll('.hw-box li')).map((li, i) => `${i + 1}. ${li.childNodes[0].textContent.trim()}`) : [];
    const today = new Date().toLocaleDateString('en-IN');
    const cfg = SmartDB.getConfig();
    const msg = `🏫 *${cfg.schoolName}*\n📅 Date: ${today}\n📘 *${detectChapterName()}*\n📖 Topic: ${h2}\n\n📚 *आज का होमवर्क (Homework):*\n${hwLis.length ? hwLis.join('\n') : 'नोट्स दोहराएं व अभ्यास करें।'}\n\n🔗 Revise Online: ${window.location.href.split('#')[0]}`;
    if (navigator.clipboard) navigator.clipboard.writeText(msg).catch(() => {});
    SmartDB.logActivity('Homework', `📲 WhatsApp HW Shared (${detectChapterName()})`, h2);
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
  };

  // K. CHAPTER QR CODE MODAL (TV SELF-STUDY LINK)
  window.openQrModal = function () {
    toggleToolsMenu(false);
    const url = window.location.href.split('#')[0];
    const qrSrc = 'https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=12&data=' + encodeURIComponent(url);
    document.getElementById('qrModalBody').innerHTML = `
      <div style="text-align:center;">
        <p style="font-weight:800;color:var(--cyan);margin-bottom:8px;">${detectChapterName()}</p>
        <img src="${qrSrc}" alt="QR Code" style="width:240px;height:240px;border-radius:14px;background:#fff;padding:8px;border:3px solid var(--yellow);display:block;margin:0 auto 10px;">
        <div style="font-size:0.78rem;color:var(--muted);word-break:break-all;margin-bottom:10px;">${url}</div>
        <button class="sbtn primary" onclick="navigator.clipboard&&navigator.clipboard.writeText('${url.replace(/'/g, "\\'")}');showShabashBanner('📋 Link Copied!','')">📋 Copy Link</button>
      </div>`;
    document.getElementById('qrModal').classList.add('show');
  };

  // L. PHYSICS CONSTANTS + MINI SCIENTIFIC CALCULATOR
  let calcExpr = '';
  window.openCalcModal = function () {
    toggleToolsMenu(false);
    document.getElementById('calcModal').classList.add('show');
  };
  window.calcPress = function (val) {
    const inp = document.getElementById('calcDisplay'); if (!inp) return;
    if (val === 'C') { calcExpr = ''; inp.value = ''; return; }
    if (val === 'BS') { calcExpr = calcExpr.slice(0, -1); inp.value = calcExpr; return; }
    if (val === '=') {
      try {
        const safe = calcExpr
          .replace(/π/g, 'Math.PI')
          .replace(/√\(/g, 'Math.sqrt(')
          .replace(/sin\(/g, 'Math.sin((Math.PI/180)*')
          .replace(/cos\(/g, 'Math.cos((Math.PI/180)*')
          .replace(/tan\(/g, 'Math.tan((Math.PI/180)*')
          .replace(/log\(/g, 'Math.log10(')
          .replace(/ln\(/g, 'Math.log(')
          .replace(/\^/g, '**');
        const res = Function('"use strict";return (' + safe + ')')();
        calcExpr = Number.isFinite(res) ? String(Number(res.toPrecision(7))) : 'Error';
        inp.value = calcExpr;
      } catch (e) { inp.value = 'Error'; }
      return;
    }
    calcExpr += val; inp.value = calcExpr;
  };

  // M. 1-CLICK WEEKLY TEST PAPER + ANSWER KEY GENERATOR
  let _tgCustomQs = [], _tgShowKey = false;
  window.openTestGenModal = function () {
    if (!IS_CHAPTER) return alert('Test Paper किसी भी चैप्टर के अंदर से बनाएं।');
    toggleToolsMenu(false);
    buildTestQuestionPicker();
    generateChapterTestPaper(false);
    document.getElementById('testGenModal').classList.add('show');
  };
  function buildTestQuestionPicker() {
    const picker = document.getElementById('tgPickerBox'); if (!picker) return;
    const mcqs = Array.from(document.querySelectorAll('.q-card'));
    const nums = Array.from(document.querySelectorAll('.qa-card.num-type'));
    const cons = Array.from(document.querySelectorAll('.qa-card:not(.num-type)'));
    let html = `<div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:6px;margin-bottom:8px;">
      <input id="tgTitleInp" class="m-input" style="margin:0;padding:6px 8px;font-size:0.84rem;" value="Weekly Physics Test — ${detectChapterName()}" oninput="generateChapterTestPaper(_tgShowKey)">
      <input id="tgMarksInp" class="m-input" style="margin:0;padding:6px 8px;font-size:0.84rem;" value="20 Marks" oninput="generateChapterTestPaper(_tgShowKey)">
      <input id="tgTimeInp" class="m-input" style="margin:0;padding:6px 8px;font-size:0.84rem;" value="30 Min" oninput="generateChapterTestPaper(_tgShowKey)">
    </div>`;
    html += `<details style="margin-bottom:8px;"><summary style="cursor:pointer;font-weight:800;color:var(--cyan);font-size:0.84rem;">☑️ Select / Edit Questions (MCQs: ${mcqs.length}, Numericals: ${nums.length}, Short: ${cons.length}) + Add Custom Q</summary><div style="margin-top:8px;max-height:210px;overflow-y:auto;">`;
    mcqs.forEach((c, i) => {
      const qt = (c.querySelector('.q-text') && c.querySelector('.q-text').textContent) || ('MCQ ' + (i+1));
      html += `<label class="test-pick-item"><input type="checkbox" class="tg-chk-mcq" value="${i}" ${i < 5 ? 'checked' : ''} onchange="generateChapterTestPaper(_tgShowKey)"><span><strong>[MCQ]</strong> ${qt.slice(0, 88)}</span></label>`;
    });
    nums.forEach((c, i) => {
      const qt = (c.querySelector('.qa-q') && c.querySelector('.qa-q').textContent) || ('Num ' + (i+1));
      html += `<label class="test-pick-item"><input type="checkbox" class="tg-chk-num" value="${i}" ${i < 2 ? 'checked' : ''} onchange="generateChapterTestPaper(_tgShowKey)"><span><strong>[Num]</strong> ${qt.slice(0, 88)}</span></label>`;
    });
    cons.forEach((c, i) => {
      const qt = (c.querySelector('.qa-q') && c.querySelector('.qa-q').textContent) || ('Short ' + (i+1));
      html += `<label class="test-pick-item"><input type="checkbox" class="tg-chk-con" value="${i}" ${i < 2 ? 'checked' : ''} onchange="generateChapterTestPaper(_tgShowKey)"><span><strong>[Short]</strong> ${qt.slice(0, 88)}</span></label>`;
    });
    html += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
      <input id="tgCustQ" class="m-input" style="flex:2;min-width:160px;margin:0;padding:6px 8px;font-size:0.82rem;" placeholder="अपना कस्टम प्रश्न जोड़ें...">
      <input id="tgCustA" class="m-input" style="flex:1;min-width:120px;margin:0;padding:6px 8px;font-size:0.82rem;" placeholder="उत्तर (Key हेतु)...">
      <button type="button" class="sbtn success" style="padding:5px 10px;font-size:0.8rem;" onclick="addCustomTestQ()">+ Add Q</button>
    </div></div></details>`;
    picker.innerHTML = html;
  }
  window.addCustomTestQ = function () {
    const q = (document.getElementById('tgCustQ') && document.getElementById('tgCustQ').value.trim()) || '';
    const a = (document.getElementById('tgCustA') && document.getElementById('tgCustA').value.trim()) || '';
    if (!q) return alert('कृपया प्रश्न लिखें।');
    _tgCustomQs.push({ q, a });
    document.getElementById('tgCustQ').value = '';
    document.getElementById('tgCustA').value = '';
    generateChapterTestPaper(_tgShowKey);
  };
  window.generateChapterTestPaper = function (showKey) {
    _tgShowKey = !!showKey;
    const cfg = SmartDB.getConfig();
    const allMcqs = Array.from(document.querySelectorAll('.q-card'));
    const allNums = Array.from(document.querySelectorAll('.qa-card.num-type'));
    const allCons = Array.from(document.querySelectorAll('.qa-card:not(.num-type)'));
    const selM = Array.from(document.querySelectorAll('.tg-chk-mcq:checked')).map(c => allMcqs[+c.value]).filter(Boolean);
    const selN = Array.from(document.querySelectorAll('.tg-chk-num:checked')).map(c => allNums[+c.value]).filter(Boolean);
    const selC = Array.from(document.querySelectorAll('.tg-chk-con:checked')).map(c => allCons[+c.value]).filter(Boolean);
    const mcqs = selM.length || document.querySelector('.tg-chk-mcq') ? selM : allMcqs.slice(0, 5);
    const nums = selN.length || document.querySelector('.tg-chk-num') ? selN : allNums.slice(0, 2);
    const concepts = selC.length || document.querySelector('.tg-chk-con') ? selC : allCons.slice(0, 2);
    const today = new Date().toLocaleDateString('en-IN');
    const paperTitle = (document.getElementById('tgTitleInp') && document.getElementById('tgTitleInp').value) || ('Weekly Physics Test — ' + detectChapterName());
    const maxMarks = (document.getElementById('tgMarksInp') && document.getElementById('tgMarksInp').value) || '20 Marks';
    const timeStr = (document.getElementById('tgTimeInp') && document.getElementById('tgTimeInp').value) || '30 Min';

    let qNum = 1;
    let mcqHtml = mcqs.map(c => {
      const qt = c.querySelector('.q-text') ? c.querySelector('.q-text').innerHTML.replace(/^Q\d+\.\s*/, '') : '';
      const opts = Array.from(c.querySelectorAll('.opt-btn')).map((b, oi) => `<span>(${String.fromCharCode(65 + oi)}) ${b.textContent}</span>`).join(' &nbsp;&nbsp; ');
      const exp = c.querySelector('.q-exp') ? c.querySelector('.q-exp').textContent : '';
      return `<div style="margin-bottom:8px;"><strong>Q${qNum++}.</strong> ${qt}<div style="margin-left:14px;font-size:0.9rem;">${opts}</div>${showKey && exp ? `<div style="color:#059669;font-size:0.84rem;margin-left:14px;">✔ ${exp}</div>` : ''}</div>`;
    }).join('');

    let numHtml = nums.map(c => {
      const q = c.querySelector('.qa-q') ? c.querySelector('.qa-q').cloneNode(true) : null;
      if (q) q.querySelectorAll('.qa-tag, .en-pill-btn, .en-block').forEach(x => x.remove());
      const sol = c.querySelector('.qa-sol') ? c.querySelector('.qa-sol').cloneNode(true) : null;
      if (sol) sol.querySelectorAll('button, .en-block').forEach(x => x.remove());
      return `<div style="margin-bottom:10px;"><strong>Q${qNum++}.</strong> ${q ? q.innerHTML.replace(/^Q\d+\.\s*/, '') : ''}${showKey && sol ? `<div style="color:#0284c7;font-size:0.86rem;margin-top:4px;"><strong>Ans:</strong> ${sol.innerHTML}</div>` : ''}</div>`;
    }).join('');

    let conHtml = concepts.map(c => {
      const q = c.querySelector('.qa-q') ? c.querySelector('.qa-q').cloneNode(true) : null;
      if (q) q.querySelectorAll('.qa-tag, .en-pill-btn, .en-block').forEach(x => x.remove());
      const sol = c.querySelector('.qa-sol') ? c.querySelector('.qa-sol').cloneNode(true) : null;
      if (sol) sol.querySelectorAll('button, .en-block').forEach(x => x.remove());
      return `<div style="margin-bottom:10px;"><strong>Q${qNum++}.</strong> ${q ? q.innerHTML.replace(/^Q\d+\.\s*/, '') : ''}${showKey && sol ? `<div style="color:#0284c7;font-size:0.86rem;margin-top:4px;"><strong>Ans:</strong> ${sol.innerHTML}</div>` : ''}</div>`;
    }).join('');

    let custHtml = _tgCustomQs.map((it, idx) =>
      `<div style="margin-bottom:10px;"><strong>Q${qNum++}.</strong> ${it.q} <button type="button" class="en-pill-btn no-print" style="border-color:var(--coral);color:var(--coral);" onclick="_tgCustomQs.splice(${idx},1);generateChapterTestPaper(_tgShowKey)">✕</button>${showKey && it.a ? `<div style="color:#0284c7;font-size:0.86rem;margin-top:4px;"><strong>Ans:</strong> ${it.a}</div>` : ''}</div>`
    ).join('');

    document.getElementById('testPaperPreview').innerHTML = `
      <div style="border:2px solid var(--border);border-radius:12px;padding:14px;background:var(--sub-bg);">
        <div style="text-align:center;border-bottom:2px solid var(--border);padding-bottom:8px;margin-bottom:10px;">
          <strong style="font-size:1.1rem;color:var(--cyan);">${cfg.schoolName}</strong><br>
          <strong>${paperTitle} (${showKey ? 'TEACHER ANSWER KEY' : 'QUESTION PAPER'})</strong><br>
          <small>Date: ${today} &nbsp;|&nbsp; Max Marks: ${maxMarks} &nbsp;|&nbsp; Time: ${timeStr}</small>
        </div>
        ${mcqHtml ? `<h4 style="color:var(--yellow);margin:6px 0;">Section A — Objective MCQs (${mcqs.length})</h4>${mcqHtml}` : ''}
        ${numHtml ? `<h4 style="color:var(--yellow);margin:10px 0 6px;">Section B — Numericals (${nums.length})</h4>${numHtml}` : ''}
        ${(conHtml || custHtml) ? `<h4 style="color:var(--yellow);margin:10px 0 6px;">Section C — Short / Custom Questions (${concepts.length + _tgCustomQs.length})</h4>${conHtml}${custHtml}` : ''}
      </div>`;
  };

  // M2. MASTER EXTERNAL SIMULATION / PhET LINKS LIBRARY + ALL-IN-ONE CLASS FORMULAS
  const DEFAULT_MASTER_LINKS = [
    { cls: 'Class 9', title: 'PhET — Energy Skate Park (Work, PE ↔ KE)', url: 'https://phet.colorado.edu/sims/html/energy-skate-park-basics/latest/energy-skate-park-basics_all.html' },
    { cls: 'Class 9', title: 'PhET — Forces & Motion Basics (F = ma)', url: 'https://phet.colorado.edu/sims/html/forces-and-motion-basics/latest/forces-and-motion-basics_all.html' },
    { cls: 'Class 9', title: 'PhET — Gravity & Orbits', url: 'https://phet.colorado.edu/sims/html/gravity-and-orbits/latest/gravity-and-orbits_all.html' },
    { cls: 'Class 10', title: 'PhET — Bending Light (Reflection & Snell Law)', url: 'https://phet.colorado.edu/sims/html/bending-light/latest/bending-light_all.html' },
    { cls: 'Class 10', title: 'PhET — Circuit Construction Kit (DC Lab)', url: 'https://phet.colorado.edu/sims/html/circuit-construction-kit-dc/latest/circuit-construction-kit-dc_all.html' },
    { cls: 'Class 10', title: 'PhET — Faraday\'s Electromagnetic Lab', url: 'https://phet.colorado.edu/sims/html/faradays-electromagnetic-lab/latest/faradays-electromagnetic-lab_all.html' },
    { cls: 'Class 11', title: 'PhET — Projectile Motion 2D', url: 'https://phet.colorado.edu/sims/html/projectile-motion/latest/projectile-motion_all.html' },
    { cls: 'Class 11', title: 'PhET — Wave on a String & Pendulum Lab', url: 'https://phet.colorado.edu/sims/html/wave-on-a-string/latest/wave-on-a-string_all.html' },
    { cls: 'Class 12', title: 'PhET — Coulomb\'s Law (Macro & Atomic Scale)', url: 'https://phet.colorado.edu/sims/html/coulombs-law/latest/coulombs-law_all.html' },
    { cls: 'Class 12', title: 'PhET — Charges and Fields (Live Equipotential & E-Field)', url: 'https://phet.colorado.edu/sims/html/charges-and-fields/latest/charges-and-fields_all.html' },
    { cls: 'Class 12', title: 'PhET — Capacitor Lab: Basics (Dielectric, Area, d & Stored Energy)', url: 'https://phet.colorado.edu/sims/html/capacitor-lab-basics/latest/capacitor-lab-basics_all.html' },
    { cls: 'Class 12', title: 'PhET — Resistance in a Wire & Ohm\'s Law (R = ρL/A)', url: 'https://phet.colorado.edu/sims/html/resistance-in-a-wire/latest/resistance-in-a-wire_all.html' },
    { cls: 'Class 12', title: 'PhET — Magnets and Electromagnets (Solenoid & Magnetic Field)', url: 'https://phet.colorado.edu/sims/html/magnets-and-electromagnets/latest/magnets-and-electromagnets_all.html' },
    { cls: 'Class 12', title: 'PhET — Magnet and Compass (Bar Magnet, Earth & Field Lines)', url: 'https://phet.colorado.edu/sims/html/magnet-and-compass/latest/magnet-and-compass_all.html' },
    { cls: 'Class 12', title: 'PhET — Faraday\'s Law (Live Coil, Magnet & Bulb Induction)', url: 'https://phet.colorado.edu/sims/html/faradays-law/latest/faradays-law_all.html' },
    { cls: 'Class 12', title: 'PhET — Circuit Construction Kit: AC (Live R, L, C & Oscilloscope)', url: 'https://phet.colorado.edu/sims/html/circuit-construction-kit-ac/latest/circuit-construction-kit-ac_all.html' },
    { cls: 'Class 12', title: 'PhET — Wave Interference & Light EM Spectrum', url: 'https://phet.colorado.edu/sims/html/wave-interference/latest/wave-interference_all.html' },
    { cls: 'Class 12', title: 'PhET — Geometric Optics (Mirrors, Lenses, Principal Rays & Images)', url: 'https://phet.colorado.edu/sims/html/geometric-optics/latest/geometric-optics_all.html' },
    { cls: 'Class 12', title: 'PhET — Wave Interference (YDSE Double-Slit & Single-Slit Diffraction)', url: 'https://phet.colorado.edu/sims/html/wave-interference/latest/wave-interference_en.html' },
    { cls: 'Class 12', title: 'PhET — Photoelectric Effect & Quantum Wave Interference', url: 'https://phet.colorado.edu/en/simulations/photoelectric' },
    { cls: 'Class 12', title: 'PhET — Rutherford Scattering & Models of the Hydrogen Atom', url: 'https://phet.colorado.edu/sims/html/rutherford-scattering/latest/rutherford-scattering_en.html' },
    { cls: 'Class 12', title: 'PhET — Build a Nucleus & Nuclear Fission Chain Reaction', url: 'https://phet.colorado.edu/sims/html/build-a-nucleus/latest/build-a-nucleus_en.html' },
    { cls: 'Class 12', title: 'PhET — Circuit Construction Kit: DC (Diode, Switches & Logic Gates)', url: 'https://phet.colorado.edu/sims/html/circuit-construction-kit-dc/latest/circuit-construction-kit-dc_en.html' }
  ];
  window.openLinksLibraryModal = function () {
    toggleToolsMenu(false);
    let m = document.getElementById('linksLibModal');
    if (!m) {
      m = document.createElement('div');
      m.className = 'modal-bg'; m.id = 'linksLibModal';
      m.innerHTML = `<div class="spotlight-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;border-bottom:1px solid var(--border);padding-bottom:8px;flex-wrap:wrap;">
          <strong style="color:var(--yellow);">🔗 Master Simulation &amp; PhET Links Library</strong>
          <button class="sbtn danger" onclick="closeModal('linksLibModal')">✖ Close</button>
        </div>
        <div class="admin-only" style="width:100%;display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          <select id="mlClsInp" class="sd-sel" style="width:auto;"><option>Class 9</option><option>Class 10</option><option>Class 11</option><option>Class 12</option><option>General</option></select>
          <input id="mlTitleInp" class="m-input" style="flex:1;min-width:140px;margin:0;padding:7px 9px;" placeholder="Simulation / Video Title">
          <input id="mlUrlInp" class="m-input" style="flex:1.5;min-width:180px;margin:0;padding:7px 9px;" placeholder="https://...">
          <button class="sbtn success" onclick="addMasterLink()">+ Add Link</button>
        </div>
        <div id="linksLibBody"></div>
      </div>`;
      document.body.appendChild(m);
    }
    renderLinksLib();
    m.classList.add('show');
  };
  function renderLinksLib() {
    const saved = SmartDB.getMasterLinks();
    const list = Array.isArray(saved) && saved.length ? saved : DEFAULT_MASTER_LINKS;
    const body = document.getElementById('linksLibBody'); if (!body) return;
    body.innerHTML = list.map((lk, idx) => `
      <div class="link-lib-card">
        <div style="min-width:200px;flex:1;">
          <span class="qa-tag">${lk.cls || 'Physics'}</span>
          <strong style="color:var(--text);font-size:0.92rem;">${lk.title}</strong>
        </div>
        <div class="btn-row">
          <button class="sbtn primary" style="padding:5px 10px;font-size:0.78rem;" onclick="closeModal('linksLibModal');openLightbox({type:'iframe',src:'${lk.url.replace(/'/g,"\\'")}',title:'${lk.title.replace(/'/g,"\\'")}'})">📺 Embed TV</button>
          <a href="${lk.url}" target="_blank" class="sbtn" style="text-decoration:none;padding:5px 10px;font-size:0.78rem;">↗️ Open</a>
          <button class="sbtn danger admin-only" style="padding:5px 8px;font-size:0.78rem;" onclick="deleteMasterLink(${idx})">🗑️</button>
        </div>
      </div>`).join('');
  }
  window.addMasterLink = function () {
    if (!SmartDB.isAdmin()) return openTeacherModal();
    const cls = document.getElementById('mlClsInp').value;
    const title = document.getElementById('mlTitleInp').value.trim();
    const url = document.getElementById('mlUrlInp').value.trim();
    if (!title || !url) return alert('Title और URL दोनों भरें।');
    const saved = SmartDB.getMasterLinks();
    const list = Array.isArray(saved) && saved.length ? [...saved] : [...DEFAULT_MASTER_LINKS];
    list.unshift({ cls, title, url });
    SmartDB.saveMasterLinks(list);
    document.getElementById('mlTitleInp').value = '';
    document.getElementById('mlUrlInp').value = '';
    renderLinksLib();
    showShabashBanner('✅ Link Master Library में जुड़ गया!', title);
  };
  window.deleteMasterLink = function (idx) {
    const saved = SmartDB.getMasterLinks();
    const list = Array.isArray(saved) && saved.length ? [...saved] : [...DEFAULT_MASTER_LINKS];
    list.splice(idx, 1);
    SmartDB.saveMasterLinks(list);
    renderLinksLib();
  };

  window.openClassMasterFormulas = function () {
    toggleToolsMenu(false);
    const cfg = SmartDB.getConfig();
    const clsKey = PAGE_ID.startsWith('class12_') ? '12' : (PAGE_ID.startsWith('class11_') ? '11' : (PAGE_ID.startsWith('class10_') ? '10' : '9'));
    const bank = {
      '9': [
        ['Ch 1: गति (Motion)', 'v = u + at | s = ut + ½at² | v² − u² = 2as | v = 2πr/t'],
        ['Ch 2: बल व नियम (Force)', 'F = ma | p = mv | m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂'],
        ['Ch 3: गुरुत्वाकर्षण', 'F = G m₁m₂/r² | g = GM/R² = 9.8 m/s² | W_moon = (1/6)W_earth | P = F/A'],
        ['Ch 4: कार्य, ऊर्जा, शक्ति', 'W = F·s·cos θ | KE = ½mv² | PE = mgh | P = W/t | 1 kWh = 3.6×10⁶ J | 1 HP = 746 W'],
        ['Ch 5: ध्वनि (Sound)', 'v = f · λ | T = 1/f | Echo min distance = 17.2 m (at 22°C)']
      ],
      '10': [
        ['Ch 1: प्रकाश (Light)', '1/v + 1/u = 1/f (Mirror) | m = −v/u | 1/v − 1/u = 1/f (Lens) | P = 1/f (D) | n = c/v'],
        ['Ch 2: मानव नेत्र', 'Near Point = 25 cm | Far Point = ∞ | Myopia → अवतल (−D) | Hypermetropia → उत्तल (+D)'],
        ['Ch 3: विद्युत (Electricity)', 'Q = ne | I = Q/t | V = W/Q | V = IR | R = ρL/A | H = I²Rt | P = VI = I²R = V²/R | 1 kWh = 3.6×10⁶ J'],
        ['Ch 4: चुंबकीय प्रभाव', 'F = BIL sin θ | Indian Domestic AC = 220 V, 50 Hz (100 reversals/s) | Live Red, Neutral Black, Earth Green'],
        ['Ch 5: ऊर्जा के स्रोत', 'Solar Constant = 1.4 kW/m² | Wind > 15 km/h | Biogas = 75% CH₄ | OTEC ΔT ≥ 20°C | E = Δmc² | 1 u = 931.5 MeV']
      ],
      '11': [
        ['Ch 1–3: Units & Kinematics', 'v = dx/dt | a = dv/dt | R = u² sin 2θ / g | H = u² sin²θ / 2g | a_c = v²/r'],
        ['Ch 4–7: Laws, WEP, Rotation, Gravitation', 'f_max = μₛN | W = ∫F dx | τ = Iα | L = Iω | v_e = √(2gR) = 11.2 km/s | v_o = √(gR)'],
        ['Ch 8–10: Solids, Fluids, Thermal', 'Y = FL/(AΔL) | P + ½ρv² + ρgh = const | h = 2S cos θ/(ρgr) | H = KAΔT/L | λ_m T = b'],
        ['Ch 11–14: Thermo, KTG, SHM, Waves', 'ΔQ = ΔU + PΔV | C_p − C_v = R | η = 1 − T₂/T₁ | P = ⅓ρv_rms² | T = 2π√(L/g) | f_beat = |f₁ − f₂|']
      ],
      '12': [
        ['Ch 1: वैद्युत आवेश तथा क्षेत्र', 'q = ±ne | F = kq₁q₂/r² | F_m = F₀/K | E = F/q₀ | p = q·2a | E_ax = 2kp/r³ = 2E_eq | τ = pE sin θ | Φ = q_in/ε₀ | E_wire = λ/2πε₀r | E_sheet = σ/2ε₀ | Shell E_in = 0'],
        ['Ch 2: स्थिरवैद्युत विभव तथा धारिता', 'V = W/q₀ = kq/r | V_dip = kp cos θ/r² | E = −dV/dr | U = kq₁q₂/r | U_dip = −pE cos θ | C = Q/V = 4πε₀R | C = ε₀A/(d−t+t/K) | 1/C_s = Σ1/C_i | C_p = ΣC_i | U = ½CV² = Q²/2C | u = ½ε₀E² | V_c = (C₁V₁+C₂V₂)/(C₁+C₂)'],
        ['Ch 3: विद्युत धारा (Current Electricity)', 'I = neAv_d | v_d = eEτ/m | μ = eτ/m | J⃗ = σE⃗ | ρ = m/(ne²τ) | R_T = R₀[1+α(T−T₀)] | P = VI = I²R = V²/R | V = ε − Ir (Charge: ε + Ir) | Max Power @ R = r | KCL: ΣI = 0 | KVL: ΣΔV = 0 | Bridge: P/Q = R/S | R = S·l/(100−l) | Potentiometer: r = R(l₁/l₂ − 1)'],
        ['Ch 4: गतिमान आवेश और चुंबकत्व (Magnetism)', 'F⃗ = q(E⃗+v⃗×B⃗) | r = mv/qB | T = 2πm/qB | p = v cosθ·T | v = E/B | dB = (μ₀/4π)(Idl sinθ/r²) | c = 1/√(μ₀ε₀) | Loop: B₀ = μ₀NI/2R, B_x = μ₀NIR²/2(R²+x²)^(3/2) | ∮B⃗·dl⃗ = μ₀I | Wire: μ₀I/2πr | Solenoid: μ₀nI | Toroid: μ₀NI/2πr | F/L = μ₀I₁I₂/2πd | τ = NIAB sinθ | μ_B = 9.27×10⁻²⁴ | Shunt S = I_gG/(I−I_g) | Voltmeter R = V/I_g − G'],
        ['Ch 5: चुंबकत्व एवं द्रव्य (Magnetism & Matter)', 'm = q_m·2l = NIA | B_ax = (μ₀/4π)(2m/r³) = 2B_eq | Semicircle: m\' = 2m/π | τ = mB sinθ | U = −mB cosθ | W = mB(cosθ₁−cosθ₂) | T = 2π√(I/mB) | ∮B⃗·dS⃗ = 0 | B_H = B cosδ, B_V = B sinδ, tanδ = B_V/B_H | M = m/V, H = nI | B = μ₀(H+M) | χ = M/H | μ_r = 1 + χ | Meissner: χ = −1, μ_r = 0 | Curie: χ = C/T | T > T_c: χ = C/(T−T_c)'],
        ['Ch 6: विद्युत चुंबकीय प्रेरण (EMI)', 'Φ_B = BA cosθ (1 Wb = 10⁸ Mx) | ε = −N dΦ_B/dt | q = NΔΦ/R | Motional: ε = Blv, F = B²l²v/R, P = B²l²v²/R | Rotating Rod: ε = ½Bωl² | Self: Φ = LI, ε = −L dI/dt, L = μ₀μ_r n²Al | U = ½LI², u_B = B²/2μ₀ | Mutual: M = μ₀n₁n₂πr₁²l = K√(L₁L₂) | Series: L_eq = L₁+L₂±2M | AC Generator: ε = NBAω sin(ωt)'],
        ['Ch 7: प्रत्यावर्ती धारा (AC)', 'I_avg(half) = 2I₀/π = 0.637 I₀ | I_rms = I₀/√2 = 0.707 I₀ | 220V ⇒ 311V Peak | X_L = ωL (DC: 0) | X_C = 1/ωC (DC: ∞) | Z = √(R²+(X_L−X_C)²) | tan φ = (X_L−X_C)/R | f₀ = 1/(2π√LC) | Q = (1/R)√(L/C) | P_avg = V_rms I_rms cos φ | Wattless = I_rms sin φ | Transformer: V_s/V_p = N_s/N_p = I_p/I_s'],
        ['Ch 8: विद्युत चुंबकीय तरंगें (EM Waves)', 'I_d = ε₀ dΦ_E/dt = I_c | ∮B⃗·dl⃗ = μ₀(I_c + I_d) | c = 1/√(μ₀ε₀) = 3×10⁸ m/s | E₀/B₀ = c | Dir = E⃗×B⃗ | u_E = u_B = ¼ε₀E₀² | u_avg = ½ε₀E₀² = B₀²/2μ₀ | I = u_avg·c | p = U/c | P_rad = I/c (Abs) or 2I/c (Ref) | Order (λ↓): Radio→Micro→IR→Visible→UV→X→Gamma'],
        ['Ch 9: किरण प्रकाशिकी (Ray Optics)', '1/v+1/u=1/f | R=2f | h_app=h/n | sin i_c=1/n | n₂/v−n₁/u=(n₂−n₁)/R | Lens Maker: 1/f=(n₂/n₁−1)(1/R₁−1/R₂) | f_w=4f_a | 1/v−1/u=1/f | P=1/f(m) | Contact: 1/F=1/f₁+1/f₂ | Prism: n=sin((A+D_m)/2)/sin(A/2) | Microscope: (L/f_o)(1+D/f_e) | Telescope: M=−f_o/f_e, L=f_o+f_e'],
        ['Ch 10: तरंग प्रकाशिकी (Wave Optics)', 'Snell: sin i/sin r = v₁/v₂ = λ₁/λ₂ = n₂/n₁ | λ\'=λ/n, ν const | Doppler: Δν/ν = −v/c | φ=(2π/λ)Δx | I = I₁+I₂+2√(I₁I₂)cosφ = 4I₀cos²(φ/2) | I_max/I_min=(√I₁+√I₂)²/(√I₁−√I₂)² | YDSE: β=λD/d, θ=λ/d, β_water=β/n | Slab Shift: Δy=(n−1)tD/d, N=(n−1)t/λ | Diffraction Minima: a sinθ=nλ, Central W₀=2λD/a, Z_F=a²/λ | Malus: I=I₀cos²θ (P₁: I_u/2, 3-Polaroid 45°: I_u/8) | Brewster: tan i_p = n, i_p+r = 90°'],
        ['Ch 11: द्वैत प्रकृति (Dual Nature)', 'φ₀ = hν₀ = hc/λ₀ (1 eV = 1.6×10⁻¹⁹ J) | Einstein: K_max = eV₀ = hν − φ₀ = h(ν−ν₀) | V₀ vs ν Slope = h/e (Universal!) | E(eV) = 12400/λ(Å) = 1240/λ(nm) | Photon: p = h/λ = E/c, m₀ = 0, N = Pλ/hc | Force: P/c (Abs) or 2P/c (Mirror) | de Broglie: λ = h/p = h/√(2mK) = h/√(2mqV) | Electron: λ_e = 12.27/√V Å | Same V: λ_p:λ_d:λ_α = 2√2:2:1 | Thermal: λ = h/√(3mk_BT) | Bohr: 2πr = nλ | Davisson-Germer: 54 V, 50° ⇒ 1.65 Å ≈ 1.67 Å'],
        ['Ch 12: परमाणु (Atoms)', 'r₀ = 2kZe²/K | b = kZe² cot(θ/2)/K | N(θ) ∝ 1/sin⁴(θ/2) | Bohr: L = mvr = nh/2π | rₙ = 0.529 (n²/Z) Å | vₙ = (c/137)(Z/n) | Eₙ = −13.6 (Z²/n²) eV | K = −E = −U/2 | 1/λ = RZ²(1/n₁²−1/n₂²), 1/R ≈ 912 Å | Lyman(1-UV), Balmer(2-Vis), Paschen(3-IR) | 2πr = nλ | T ∝ n³/Z², μ = nμ_B | N = n(n−1)/2'],
        ['Ch 13: नाभिक (Nuclei)', 'R = R₀ A^(1/3) (R₀ = 1.2 fm) | ρ ≈ 2.3×10¹⁷ kg/m³ (Constant, ∀ A) | 1 u = 1.66×10⁻²⁷ kg ≡ 931.5 MeV/c² | Δm = [Zm_p+(A−Z)m_n]−M | E_b = Δm×931.5 MeV, E_bn = E_b/A (⁵⁶Fe Max 8.75 MeV) | Nuclear Force: r₀ ≈ 0.8 fm, Short Range 2–3 fm, Charge-Independent | N = N₀e^(−λt), R = λN | T₁/₂ = 0.693/λ, τ = 1/λ = 1.44 T₁/₂ | n_α = ΔA/4, n_β = 2n_α−ΔZ | Fission ²³⁵U ≈ 200 MeV (k=1 Reactor: D₂O Mod, Cd/B Rods) | Sun Fusion: 4 ¹H → ⁴He + 26.7 MeV'],
        ['Ch 14: अर्धचालक इलेक्ट्रॉनिकी (Semiconductors)', 'E_g: Metal=0, Ge=0.7 eV, Si=1.1 eV, Insulator>3 eV | 0 K पर शुद्ध अर्धचालक = कुचालक | n_e·n_h = n_i² | n-Type (P,As,Sb: n_e≫n_h), p-Type (B,Al,In: n_h≫n_e), दोनों विद्युततः उदासीन! | V_b: Si 0.7 V, Ge 0.3 V | Forward (p→+, पतली परत, mA), Reverse (p→−, चौड़ी परत, μA) | r_d = ΔV/ΔI | Half-Wave: f_out=f (40.6%), Full-Wave: f_out=2f=100 Hz (81.2%) | Zener (Reverse), LED (Forward, GaAsP), Solar (Zero Bias, Q4) | Universal Gates: NAND (A·B)̄, NOR (A+B)̄ | De Morgan: (A+B)̄ = Ā·B̄, (A·B)̄ = Ā+B̄']
      ]
    };
    const rows = (bank[clsKey] || bank['9']).map(([ch, f]) => `
      <div style="padding:9px 12px;border-radius:10px;border:1px solid var(--border);background:var(--sub-bg);margin-bottom:7px;">
        <strong style="color:var(--cyan);display:block;margin-bottom:4px;">${ch}</strong>
        <div class="formula-row-val" style="font-weight:700;color:var(--text);">${f}</div>
      </div>`).join('');
    document.getElementById('formulaSheetBody').innerHTML = `
      <div style="text-align:center;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid var(--border);">
        <strong style="color:var(--cyan);font-size:1.05rem;">${cfg.schoolName}</strong><br>
        <span style="color:var(--yellow);font-weight:800;">📚 All-in-One Class ${clsKey} Master Formula Sheet</span>
      </div>${rows}`;
    formatPhysicsMath(document.getElementById('formulaSheetBody'));
    document.getElementById('formulaSheetModal').classList.add('show');
  };

  // N. FORCE CACHE REFRESH (GITHUB PAGES CACHE-BUSTER)
  window.forceRefreshPortal = async function () {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(r => r.unregister()));
      }
    } catch (e) {}
    const base = window.location.href.split('?')[0].split('#')[0];
    window.location.href = base + '?v=' + Date.now();
  };

  // O. INJECT ZERO-CLUTTER 🧰 TOOLS MENU + MODALS + PURE TV DOCK
  window.toggleToolsMenu = function (force) {
    const p = document.getElementById('toolsPopover'); if (!p) return;
    const on = typeof force === 'boolean' ? force : !p.classList.contains('show');
    p.classList.toggle('show', on);
    if (on) updateToolTiles();
  };

  function updateToolTiles() {
    const map = [
      ['tilePureTv', document.body.classList.contains('pure-tv')],
      ['tileWake', wakeLockOn],
      ['tileContrast', document.body.classList.contains('tv-high-contrast')],
      ['tileTvSafe', document.body.classList.contains('tv-safe-mode')]
    ];
    map.forEach(([id, on]) => { const el = document.getElementById(id); if (el) el.classList.toggle('active', on); });
  }

  function injectPhase1ToolsUI() {
    const actions = document.querySelector('.top-actions');
    if (actions && !document.getElementById('toolsMenuBtn')) {
      const tbtn = document.createElement('button');
      tbtn.className = 'tbtn'; tbtn.id = 'toolsMenuBtn';
      tbtn.textContent = '🧰 Tools'; tbtn.title = 'Smart Classroom Toolbox';
      tbtn.onclick = () => toggleToolsMenu();
      actions.appendChild(tbtn);
    }

    if (!document.getElementById('toolsPopover')) {
      const wrap = document.createElement('div');
      wrap.innerHTML = `
        <!-- PURE TV FLOATING MINI DOCK -->
        <div class="pure-tv-dock" id="pureTvDock">
          ${IS_CHAPTER ? `<button onclick="goSlide(currentSlide-1)">◀</button><button onclick="goSlide(currentSlide+1)">▶</button>` : ''}
          <button onclick="togglePen()">✏️ Pen</button>
          <button onclick="toggleToolsMenu()">🧰</button>
          <button class="exit-btn" onclick="togglePureTv(false)">✖ Exit TV</button>
        </div>

        <!-- FLOATING CLASS TIMER PILL -->
        <div class="class-timer-pill" id="classTimerPill">
          <span>⏱️</span>
          <span class="ct-time" id="ctTimeTxt">00:30</span>
          <button class="en-pill-btn" onclick="toggleClassTimerPause()">⏯️</button>
          <button class="en-pill-btn" onclick="startClassTimer(30)">30s</button>
          <button class="en-pill-btn" onclick="startClassTimer(60)">1m</button>
          <button class="en-pill-btn" onclick="startClassTimer(120)">2m</button>
          <button class="en-pill-btn" style="border-color:var(--coral);color:var(--coral);" onclick="closeClassTimer()">✖</button>
        </div>

        <!-- FLOATING TOOLS POPOVER -->
        <div class="tools-popover" id="toolsPopover">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border);padding-bottom:6px;">
            <strong style="color:var(--yellow);font-size:0.9rem;">🧰 Smart Classroom Toolbox</strong>
            <button class="en-pill-btn" style="border-color:var(--coral);color:var(--coral);" onclick="toggleToolsMenu(false)">✖</button>
          </div>
          <div class="tools-grid">
            <button class="tool-tile" onclick="toggleFloatingWhiteboard();toggleToolsMenu(false)"><span class="ico">🪟</span>Split Whiteboard</button>
            <button class="tool-tile" id="tilePureTv" onclick="togglePureTv();toggleToolsMenu(false)"><span class="ico">🎬</span>Pure TV Mode</button>
            <button class="tool-tile" id="tileWake" onclick="toggleWakeLock()"><span class="ico">🔋</span>Wake Lock</button>
            <button class="tool-tile" id="tileContrast" onclick="toggleHighContrast()"><span class="ico">🔆</span>Back-Bench Boost</button>
            <button class="tool-tile" id="tileTvSafe" onclick="toggleTvSafeMode()"><span class="ico">🛡️</span>TV Safe Privacy</button>
            ${IS_CHAPTER ? `
            <button class="tool-tile" onclick="openFormulaSheet()"><span class="ico">📄</span>Formula Sheet</button>
            <button class="tool-tile" onclick="openCalcModal()"><span class="ico">🧮</span>Constants &amp; Calc</button>
            <button class="tool-tile" onclick="startClassTimer(60);toggleToolsMenu(false)"><span class="ico">⏱️</span>Class Timer</button>
            <button class="tool-tile" onclick="openQrModal()"><span class="ico">📱</span>Chapter QR</button>
            <button class="tool-tile" onclick="shareSlideHomeworkWA()"><span class="ico">📲</span>WhatsApp HW</button>
            <button class="tool-tile" onclick="pinCurrentSlideForRevision()"><span class="ico">📌</span>Pin Revision</button>
            <button class="tool-tile" onclick="openTestGenModal()"><span class="ico">📝</span>Make Test PDF</button>
            ` : `<button class="tool-tile" onclick="openCalcModal()"><span class="ico">🧮</span>Constants &amp; Calc</button>`}
            <button class="tool-tile" onclick="openLinksLibraryModal()"><span class="ico">🔗</span>PhET / Links</button>
            <button class="tool-tile" onclick="openClassMasterFormulas()"><span class="ico">📚</span>Class Formulas</button>
            <button class="tool-tile" onclick="forceRefreshPortal()"><span class="ico">🔄</span>Force Refresh</button>
          </div>
        </div>

        <!-- AUTO FORMULA SHEET MODAL -->
        <div class="modal-bg" id="formulaSheetModal">
          <div class="spotlight-box">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;border-bottom:1px solid var(--border);padding-bottom:8px;flex-wrap:wrap;">
              <strong style="color:var(--yellow);">📄 Auto Chapter Formula Sheet</strong>
              <div class="btn-row">
                <button class="sbtn primary" onclick="printCustomSheet('formulaSheetBody')">🖨️ Print / PDF</button>
                <button class="sbtn danger" onclick="closeModal('formulaSheetModal')">✖ Close</button>
              </div>
            </div>
            <div id="formulaSheetBody"></div>
          </div>
        </div>

        <!-- CHAPTER QR MODAL -->
        <div class="modal-bg" id="qrModal">
          <div class="modal" style="text-align:center;">
            <h3>📱 Scan for Self-Study Notes &amp; Quiz</h3>
            <div id="qrModalBody"></div>
            <div style="margin-top:12px;"><button class="sbtn danger" onclick="closeModal('qrModal')">✖ Close</button></div>
          </div>
        </div>

        <!-- PHYSICS CONSTANTS + MINI SCIENTIFIC CALCULATOR MODAL -->
        <div class="modal-bg" id="calcModal">
          <div class="modal">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <h3 style="margin:0;">🧮 Constants &amp; Mini Calculator</h3>
              <button class="en-pill-btn" style="border-color:var(--coral);color:var(--coral);" onclick="closeModal('calcModal')">✖</button>
            </div>
            <div class="const-chip-row">
              <button class="const-chip" onclick="calcPress('9.8')">g = 9.8</button>
              <button class="const-chip" onclick="calcPress('6.67e-11')">G = 6.67e-11</button>
              <button class="const-chip" onclick="calcPress('8.314')">R = 8.314</button>
              <button class="const-chip" onclick="calcPress('1.38e-23')">k_B = 1.38e-23</button>
              <button class="const-chip" onclick="calcPress('6.022e23')">N_A = 6.02e23</button>
              <button class="const-chip" onclick="calcPress('5.67e-8')">σ = 5.67e-8</button>
              <button class="const-chip" onclick="calcPress('1.013e5')">1 atm = 1.01e5</button>
              <button class="const-chip" onclick="calcPress('*5/18')">km/h→m/s</button>
            </div>
            <input type="text" id="calcDisplay" class="m-input" style="font-size:1.25rem;text-align:right;font-weight:800;margin-bottom:6px;" readonly placeholder="0">
            <div class="calc-grid">
              <button class="calc-btn op" onclick="calcPress('√(')">√(</button>
              <button class="calc-btn op" onclick="calcPress('^2')">x²</button>
              <button class="calc-btn op" onclick="calcPress('π')">π</button>
              <button class="calc-btn op" style="color:var(--coral)" onclick="calcPress('C')">C</button>
              <button class="calc-btn op" onclick="calcPress('sin(')">sin</button>
              <button class="calc-btn op" onclick="calcPress('cos(')">cos</button>
              <button class="calc-btn op" onclick="calcPress('log(')">log</button>
              <button class="calc-btn op" onclick="calcPress('BS')">⌫</button>
              <button class="calc-btn" onclick="calcPress('7')">7</button>
              <button class="calc-btn" onclick="calcPress('8')">8</button>
              <button class="calc-btn" onclick="calcPress('9')">9</button>
              <button class="calc-btn op" onclick="calcPress('/')">÷</button>
              <button class="calc-btn" onclick="calcPress('4')">4</button>
              <button class="calc-btn" onclick="calcPress('5')">5</button>
              <button class="calc-btn" onclick="calcPress('6')">6</button>
              <button class="calc-btn op" onclick="calcPress('*')">×</button>
              <button class="calc-btn" onclick="calcPress('1')">1</button>
              <button class="calc-btn" onclick="calcPress('2')">2</button>
              <button class="calc-btn" onclick="calcPress('3')">3</button>
              <button class="calc-btn op" onclick="calcPress('-')">−</button>
              <button class="calc-btn" onclick="calcPress('0')">0</button>
              <button class="calc-btn" onclick="calcPress('.')">.</button>
              <button class="calc-btn op" onclick="calcPress(')')">)</button>
              <button class="calc-btn op" onclick="calcPress('+')">+</button>
              <button class="calc-btn op" onclick="calcPress('(')">(</button>
              <button class="calc-btn op" onclick="calcPress('e')">×10^</button>
              <button class="calc-btn eq" style="grid-column:span 2;" onclick="calcPress('=')">= Calculate</button>
            </div>
          </div>
        </div>

        <!-- WEEKLY TEST PAPER GENERATOR MODAL -->
        <div class="modal-bg" id="testGenModal">
          <div class="spotlight-box">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;border-bottom:1px solid var(--border);padding-bottom:8px;flex-wrap:wrap;">
              <strong style="color:var(--yellow);">📝 Auto Weekly Test Paper Generator</strong>
              <div class="btn-row">
                <button class="sbtn primary" onclick="generateChapterTestPaper(false)">📄 Student Paper</button>
                <button class="sbtn success" onclick="generateChapterTestPaper(true)">🔑 Answer Key</button>
                <button class="sbtn amber" onclick="printCustomSheet('testPaperPreview')">🖨️ Print / PDF</button>
                <button class="sbtn danger" onclick="closeModal('testGenModal')">✖ Close</button>
              </div>
            </div>
            <div id="tgPickerBox"></div>
            <div id="testPaperPreview"></div>
          </div>
        </div>
      `;
      document.body.appendChild(wrap);
    }
  }


  function upgradePlainQaCards() {
    if (!IS_CHAPTER) return;
    document.querySelectorAll('.qa-list').forEach((list, li) => {
      const cards = Array.from(list.querySelectorAll('.qa-card'));
      if (!cards.length) return;
      const plainCards = cards.filter(c => c.querySelector('.qa-a') && !c.querySelector('.qa-sol'));
      if (!plainCards.length) return;
      if (!list.id) list.id = 'autoQaList_' + li;
      if (!list.previousElementSibling || !list.previousElementSibling.classList.contains('qa-toolbar')) {
        const bar = document.createElement('div');
        bar.className = 'qa-toolbar';
        bar.style.cssText = 'display:flex;justify-content:flex-end;gap:8px;margin-bottom:10px;flex-wrap:wrap;';
        bar.innerHTML = `<button type="button" class="sbtn" onclick="toggleAllSols('${list.id}', true)">👁️ सभी हल देखें</button><button type="button" class="sbtn" onclick="toggleAllSols('${list.id}', false)">🙈 सभी हल छिपाएं</button>`;
        list.parentNode.insertBefore(bar, list);
      }
      plainCards.forEach(c => {
        const qEl = c.querySelector('.qa-q');
        const aEl = c.querySelector('.qa-a');
        if (!qEl || !aEl) return;
        let topRow = c.querySelector('.qa-top');
        if (!topRow) {
          topRow = document.createElement('div');
          topRow.className = 'qa-top';
          qEl.parentNode.insertBefore(topRow, qEl);
          topRow.appendChild(qEl);
        }
        if (!topRow.querySelector('.sol-btn')) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'sbtn primary sol-btn';
          b.textContent = '👁️ हल देखें';
          b.onclick = function () { toggleSol(this); };
          topRow.appendChild(b);
        }
        const sol = document.createElement('div');
        sol.className = 'qa-sol';
        sol.innerHTML = aEl.innerHTML;
        aEl.replaceWith(sol);
      });
    });
  }

  // 6. Physics Symbol Palette + Live Formula Preview (Add Box & Edit Text)
  const PHYS_SYMS = ['α','β','γ','ρ','θ','λ','μ','Ω','Δ','π','√','²','³','⃗','∝','±','×','÷','≤','≥','°','∞','′'];
  let _lastFocusedField = null;
  document.addEventListener('focusin', (e) => {
    if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT' || e.target.isContentEditable)) {
      _lastFocusedField = e.target;
    }
  });
  window.insertSymbolAtCursor = insertSymbolAtCursor;
  function insertSymbolAtCursor(sym) {
    const target = _lastFocusedField || document.getElementById('boxHiInp');
    if (!target) return;
    if (target.isContentEditable) {
      document.execCommand('insertText', false, sym);
      return;
    }
    const start = typeof target.selectionStart === 'number' ? target.selectionStart : target.value.length;
    const end = typeof target.selectionEnd === 'number' ? target.selectionEnd : target.value.length;
    target.value = target.value.slice(0, start) + sym + target.value.slice(end);
    target.selectionStart = target.selectionEnd = start + sym.length;
    target.focus();
    updateBoxPreview();
  }
  window.insertFractionTemplate = insertFractionTemplate;
  function insertFractionTemplate() {
    const n = prompt('अंश (Numerator) लिखें (उदा: m(v-u) या h\'):', 'W');
    if (n === null) return;
    const d = prompt('हर (Denominator) लिखें (उदा: t या h):', 't');
    if (d === null) return;
    insertSymbolAtCursor(`frac(${n.trim()},${d.trim()})`);
  }
  function buildSymBarHtml() {
    return `<div class="phys-sym-bar">
      <button type="button" class="phys-sym-btn frac-mode" onclick="insertFractionTemplate()">a/b भिन्न</button>
      ${PHYS_SYMS.map(s => `<button type="button" class="phys-sym-btn" onclick="insertSymbolAtCursor('${s}')">${s}</button>`).join('')}
    </div>`;
  }
  function updateBoxPreview() {
    const pv = document.getElementById('boxLivePreview');
    const hi = document.getElementById('boxHiInp');
    if (!pv || !hi) return;
    pv.innerHTML = formatPhysicsMathString(hi.value || 'यहाँ आपके सूत्र और प्रतीक लाइव दिखेंगे...');
  }
  function attachSymbolPalettes() {
    const modalBox = document.querySelector('#addBoxModal .modal');
    const hiInp = document.getElementById('boxHiInp');
    if (modalBox && hiInp && !modalBox.querySelector('.phys-sym-bar')) {
      const wrap = document.createElement('div');
      wrap.innerHTML = buildSymBarHtml();
      hiInp.parentNode.insertBefore(wrap.firstElementChild, hiInp);
      hiInp.addEventListener('input', updateBoxPreview);
    }
    updateBoxPreview();

    if (!document.getElementById('editFloatingBar')) {
      const bar = document.createElement('div');
      bar.id = 'editFloatingBar';
      bar.className = 'edit-floating-bar';
      bar.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <strong style="color:var(--yellow);font-size:0.82rem;">✏️ Edit Mode (Enter से फ्रैक्शन नहीं टूटेगा)</strong>
          <div class="btn-row">
            <button type="button" class="sbtn success" style="padding:4px 9px;font-size:0.76rem;" onclick="toggleInlineEdit(false)">💾 Save</button>
            <button type="button" class="sbtn danger" style="padding:4px 9px;font-size:0.76rem;" onclick="cancelInlineEdit()">✖ Cancel</button>
          </div>
        </div>
        ${buildSymBarHtml()}`;
      document.body.appendChild(bar);
    }
  }

  // 7. AUTO-INJECT CREATIVE ACTIVITIES TAB + ADMIN-ONLY TEACHER'S CORNER TAB ON EVERY CHAPTER
  const CHAPTER_ACTIVITIES_LIB = {
    'class9_work_locks_v3': [
      { ico: '🏎️', title: '1. रबर-बैंड कप कार (Elastic PE → KE)', mat: '2 पेपर कप, रबर बैंड, स्ट्रॉ/पेंसिल, मोती/बटन, टेप', steps: 'कप के केंद्र में रबर बैंड पिरोकर पेंसिल से 10–20 बार ऐंठन दें और ज़मीन पर छोड़ें।', rule: 'ऐंठन में संचित प्रत्यास्थ स्थितिज ऊर्जा (PE) गतिज ऊर्जा (KE) में बदलकर कार को दौड़ाती है।', chal: 'किस छात्र की कप-कार सबसे अधिक दूरी तय करती है? (अधिक ऐंठन = अधिक PE!)' },
      { ico: '🪜', title: '2. सीढ़ी "ह्यूमन पावर" चैलेंज (P = mgh/t)', mat: 'पोर्टल टाइमर, 1m स्केल, स्कूल की सीढ़ियाँ', steps: 'कुल ऊँचाई h मापें; दो स्वयंसेवकों को समान ऊँचाई चढ़ने में लगा समय t नोट करें।', rule: 'समान कार्य (mgh) करने पर कम समय (t) में चढ़ने वाले की शक्ति (P = W/t) अधिक होती है।', chal: '10 सेकंड में सबसे तेज़ सीढ़ी चढ़कर अपनी "ह्यूमन वाट (W)" निकालें!' },
      { ico: '🎱', title: '3. कंचे व रूलर का v² धमाका (KE ∝ v²)', mat: '1 ग्रूव रूलर, 1 कंचा, खाली माचिस डिब्बी, 4 किताबें', steps: 'रूलर को 1 किताब फिर 4 किताबों की ऊँचाई पर रखकर कंचा छोड़ें और माचिस का विस्थापन नापें।', rule: 'ऊँचाई 4 गुना करने पर वेग √4 = 2 गुना होता है, जिससे KE = ½mv² 4 गुना हो जाती है।', chal: 'अनुमान लगाएँ: ऊँचाई 4× करने पर माचिस कितना गुना खिसकेगी?' },
      { ico: '🏀', title: '4. डबल-बॉल सुपर बाउंस (Energy Transfer)', mat: '1 फ़ुटबॉल/बास्केटबॉल + 1 टेनिस बॉल', steps: 'बड़ी बॉल के ठीक ऊपर छोटी बॉल रखकर 1m ऊँचाई से एक साथ छोड़ें।', rule: 'ऊर्जा का क्षय नहीं होता; बड़ी बॉल की ऊर्जा छोटी बॉल में स्थानांतरित होकर उसे ऊँचा उछालती है।', chal: 'ध्यान रखें: बॉल छोड़ते समय आगे-पीछे कोई न खड़ा हो!' },
      { ico: '🎒', title: '5. दीवार धक्का बनाम बैग चैलेंज (Zero Work Proof)', mat: 'स्कूल बैग, क्लासरूम की दीवार, टाइमर', steps: 'छात्र से 20 सेकंड तक दीवार को धक्का लगवाएँ, फिर पूछें विज्ञान के अनुसार कितना कार्य हुआ?', rule: 'W = F × s × cos θ; विस्थापन s = 0 होने पर बल चाहे जितना बड़ा हो, कार्य सदैव 0 J होता है।', chal: 'कक्षा में 3 ऐसे उदाहरण बताएँ जहाँ थकान खूब होती है पर विज्ञान में कार्य शून्य है!' }
    ],
    'class9_motion_locks_v3': [
      { ico: '🧭', title: '1. क्लासरूम कोना-कोना दूरी बनाम विस्थापन', mat: 'चॉक, मेज़रिंग टेप/धागा', steps: 'छात्र को A→B→C (L आकार में) चलवाएँ। कुल चली लंबाई (दूरी) व सीधी कर्ण दूरी (विस्थापन) मापें।', rule: 'दूरी ≥ |विस्थापन|; वापस प्रारंभिक बिंदु पर आने पर विस्थापन 0 हो जाता है।', chal: 'पूरा चक्कर लगाकर विस्थापन शून्य सिद्ध करें!' },
      { ico: '⏱️', title: '2. ह्यूमन स्पीडोमीटर व चाल रेस (Speed = s/t)', mat: 'पोर्टल टाइमर, 10 मीटर चॉक ट्रैक', steps: 'क्लास के बाहर 10 m की सीधी रेखा खींचें। 3 छात्र पैदल, तेज़ चाल व दौड़कर पार करें; समय मापकर m/s व km/h (× 18/5) निकालें।', rule: 'समान दूरी के लिए कम समय ⇒ अधिक चाल (v ∝ 1/t)।', chal: 'किस छात्र की चाल सबसे सटीक 5 m/s (18 km/h) आती है?' },
      { ico: '🎢', title: '3. रूलर–कंचा त्वरण रैंप (Acceleration Demo)', mat: 'ग्रूव वाला स्केल/रूलर, कंचा, 3 किताबें, चॉक', steps: 'रूलर को झुकाकर कंचा छोड़ें और हर 1 सेकंड पर तय दूरी पर निशान लगाएँ। देखेंगे कि हर सेकंड में दूरी बढ़ती जाती है (1:3:5 अनुपात)!', rule: 'एकसमान त्वरण में वेग लगातार बढ़ता है और s ∝ t² होता है।', chal: 'रैंप की ऊँचाई दोगुनी करके त्वरण पर असर दिखाएँ!' },
      { ico: '📈', title: '4. लाइव "वॉक द ग्राफ" चुनौती (s–t Graph)', mat: 'बोर्ड पर बना s–t ग्राफ, चॉक लाइन (0–5 m)', steps: 'बोर्ड पर एक s–t ग्राफ (चढ़ाई → क्षैतिज → वापसी) बनाएँ और छात्र से ठीक उसी ग्राफ के अनुसार आगे चलने, रुकने व पीछे लौटने को कहें।', rule: 'क्षैतिज रेखा = विराम, खड़ी ढाल = तेज़ चाल, नीचे ढाल = वापसी दिशा।', chal: 'बिना गलती सही ग्राफ पर चलने वाले छात्र को +2⭐!' },
      { ico: '🌀', title: '5. धागे-इरेज़र का स्पर्शरेखीय वेग (Circular Motion)', mat: '1 मीटर धागा, सॉफ्ट रबर इरेज़र', steps: 'इरेज़र को वृत्ताकार घुमाकर अलग-अलग बिंदुओं पर धागा छोड़ें और जाने की दिशा देखें।', rule: 'एकसमान वृत्तीय गति में वेग की दिशा हर बिंदु पर स्पर्शरेखा (Tangent) के अनुदिश होती है।', chal: 'लक्ष्य बॉक्स में इरेज़र गिराने के लिए सही बिंदु पर छोड़ें!' }
    ],
    'class9_force_locks_v3': [
      { ico: '🪙', title: '1. गिलास–कार्ड–सिक्का जड़त्व जादू (1st Law)', mat: 'प्लास्टिक गिलास, पोस्टकार्ड, ₹5 के 5 सिक्के', steps: 'गिलास पर कार्ड व सिक्का रखें; कार्ड को उंगली से तेज़ क्षैतिज झटका दें।', rule: 'विराम के जड़त्व के कारण सिक्का वहीं रुककर सीधे गिलास में गिर जाता है।', chal: 'कौन 5 सिक्कों की मीनार एक साथ गिलास में गिरा सकता है?' },
      { ico: '🎯', title: '2. कैरम / सिक्का मीनार स्ट्राइक (Inertia of Rest)', mat: '8–10 कैरम गोटियाँ या एक जैसे सिक्के, प्लास्टिक स्केल', steps: 'सिक्कों की ऊँची मीनार बनाएँ और स्केल से केवल सबसे नीचे वाले सिक्के पर तेज़ क्षैतिज वार करें।', rule: 'ऊपर की पूरी मीनार विराम के जड़त्व के कारण बिना बिखरे सीधी नीचे बैठ जाती है!', chal: 'लगातार 5 नीचे के सिक्के निकालने वाले को +2⭐!' },
      { ico: '🥚', title: '3. पानी-भरा गुब्बारा / चादर कैच (2nd Law: F = Δp/Δt)', mat: '2 छात्र, 1 दुपट्टा/तौलिया, सॉफ्ट टेनिस बॉल (या वॉटर बैलून)', steps: 'बॉल को पहले सख़्त बेंच/तख़्ते पर फेंकें फिर ढीली पकड़ी तौलिए में कैच करें। देखें तौलिए में समय Δt बढ़ने से बॉल बिल्कुल नहीं उछलती/फूटती!', rule: 'रुकने का समय Δt बढ़ाने से आवेगी बल F = Δp/Δt बहुत कम हो जाता है (क्रिकेट कैच व एयरबैग का सिद्धांत)।', chal: 'हाथ पीछे खींचकर सबसे ऊँची फेंकी बॉल बिना आवाज़ कैच करें!' },
      { ico: '🎈', title: '4. गुब्बारा रॉकेट रेस (Newton 3rd Law)', mat: '2 गुब्बारे, 2 स्ट्रॉ, 5 मीटर धागा, टेप', steps: 'दो समांतर धागों में स्ट्रॉ पिरोकर फूले गुब्बारे चिपकाएँ और एक साथ मुँह छोड़ दें।', rule: 'पीछे निकलती हवा (क्रिया) गुब्बारे को आगे धकेलती है (बराबर व विपरीत प्रतिक्रिया)।', chal: 'सबसे लंबी उड़ान वाली टीम को +1⭐!' },
      { ico: '🎱', title: '5. रूलर–कंचा संवेग ट्रांसफ़र (Conservation of Momentum)', mat: 'ग्रूव वाला स्केल, 5 एक जैसे कंचे', steps: 'ग्रूव में 4 कंचे सटाकर रखें। बाईं ओर से 1 कंचा लुढ़काकर टकराएँ — ठीक दाईं ओर से 1 कंचा उतनी ही चाल से निकलेगा! फिर 2 कंचे टकराएँ — ठीक 2 निकलेंगे!', rule: 'टक्कर से पहले का कुल संवेग = टक्कर के बाद का कुल संवेग (m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂)।', chal: '3 कंचे टकराने पर क्या होगा? पहले अनुमान लगवाएँ फिर लाइव दिखाएँ!' }
    ],
    'class9_grav_locks_v3': [
      { ico: '📄', title: '1. किताब व कागज़ एक साथ गिरना (Free Fall)', mat: '1 मोटी किताब, 1 सादा कागज़', steps: 'पहले अलग-अलग गिराएँ, फिर कागज़ को किताब के ठीक ऊपर रखकर एक साथ छोड़ें।', rule: 'वायु प्रतिरोध न होने पर सभी वस्तुएँ समान त्वरण g (9.8 m/s²) से गिरती हैं।', chal: 'समझाएँ कि दूसरी बार कागज़ किताब के साथ क्यों चिपका रहा!' },
      { ico: '🎈', title: '2. 1 कील बनाम 20 कीलों पर गुब्बारा (Pressure = F/A)', mat: 'फूला हुआ गुब्बारा, 1 पेंसिल बनाम 15 एक साथ बंधी पेंसिलें', steps: '1 पेंसिल की नोक से हल्का दबाने पर गुब्बारा तुरंत फूट जाता है, पर 15 पेंसिलों के समूह पर जोर से दबाने पर भी नहीं फूटता!', rule: 'क्षेत्रफल A बढ़ने पर दाब (P = F/A) कई गुना कम हो जाता है।', chal: 'सबसे ज़्यादा वजन सहने वाला गुब्बारा प्रयोग दिखाएँ!' },
      { ico: '🍋', title: '3. नींबू तैराकी — घनत्व व उत्प्लावन (Archimedes)', mat: '2 पारदर्शी गिलास, पानी, नमक, 1 नींबू', steps: 'सादे पानी में नींबू डूब जाता है; दूसरे गिलास में 4 चम्मच नमक घोलकर वही नींबू डालें।', rule: 'नमक से पानी का घनत्व बढ़ता है ⇒ उत्प्लावन बल बढ़कर नींबू को तैरा देता है।', chal: 'नींबू को ठीक बीच में तैरता हुआ रोककर दिखाएँ!' },
      { ico: '⛵', title: '4. एल्युमिनियम फ़ॉइल बॉल बनाम नाव (Ship Hull Principle)', mat: 'पानी का टब, एल्युमिनियम फ़ॉइल की 2 समान शीट, सिक्के', steps: 'एक फ़ॉइल को कसकर गोल गेंद बनाएँ (डूब जाएगी); दूसरी को चौड़ी कटोरी/नाव का आकार दें (तैरेगी और कई सिक्के उठाएगी!)।', rule: 'खोखली नाव हवा घेरकर औसत घनत्व पानी से कम कर देती है और अधिक पानी विस्थापित करती है।', chal: 'किस छात्र की फ़ॉइल नाव सबसे ज़्यादा ₹5 सिक्के बिना डूबे उठाती है (+2⭐)?' },
      { ico: '🧪', title: '5. बोतल कार्टेज़ियन गोताखोर (Submarine Ballast Demo)', mat: '1 पारदर्शी प्लास्टिक बोतल (पानी भरी), पेन का ढक्कन (क्ले लगी)', steps: 'पेन के ढक्कन में थोड़ा हवा का बुलबुला रखकर बोतल में डालें व ढक्कन बंद करें। बोतल दबाएँ — गोताखोर नीचे जाएगा; छोड़ें — ऊपर आएगा!', rule: 'दबाने पर ढक्कन में पानी घुसता है (घनत्व > 1 ⇒ डूबता है), छोड़ने पर हवा फैलकर पानी निकालती है (तैरता है)।', chal: 'गोताखोर को बोतल के ठीक बीच में रोककर दिखाएँ!' }
    ],
    'class9_sound_locks_v3': [
      { ico: '☎️', title: '1. पेपर-कप टेलीफोन (ध्वनि का ठोस में संचरण)', mat: '2 पेपर कप, 6–8 मीटर सूती धागा, 2 माचिस तीली', steps: 'दोनों कपों की तली में धागा बाँधें, धागा कसकर तानें और एक सिरे पर धीरे बोलें।', rule: 'ठोस (तनावयुक्त धागा) में ध्वनि कंपन वायु की अपेक्षा अधिक स्पष्टता व वेग से चलते हैं।', chal: 'धागा ढीला करने पर आवाज़ क्यों बंद हो जाती है, समझाएँ!' },
      { ico: '🥃', title: '2. जल-तरंग गिलास संगीत (Pitch & Frequency)', mat: '5 समान काँच के गिलास, पानी, चम्मच', steps: 'गिलासों में अलग-अलग स्तर तक पानी भरें और चम्मच से धीरे टकराएँ।', rule: 'कम पानी वाले गिलास में कंपन आवृत्ति अधिक (तीखा तारत्व / High Pitch) होती है।', chal: 'सारेगामा की धुन बजाकर दिखाएँ!' },
      { ico: '🥁', title: '3. गुब्बारा–नमक नृत्य (कंपन व प्रबलता Live Demo)', mat: '1 कटोरा/गिलास, फटा गुब्बारा, रबर बैंड, चुटकी भर नमक/रागी के दाने, थाली-चम्मच', steps: 'गिलास के मुँह पर गुब्बारा कसकर बाँधें और ऊपर नमक के दाने रखें; पास में थाली ज़ोर से बजाएँ — दाने हवा की ध्वनि तरंगों से नाच उठेंगे!', rule: 'ध्वनि ऊर्जा तरंग के रूप में वायु से झिल्ली तक पहुँचती है और अधिक प्रबलता (A) पर दाने अधिक ऊँचे उछलते हैं।', chal: 'बिना कटोरे को छुए सबसे ऊँचा नमक कौन उछाल सकता है?' },
      { ico: '📏', title: '4. टेबल–स्केल तारत्व जादू (Length vs Pitch)', mat: '1 प्लास्टिक/स्टील का 30 cm स्केल, क्लासरूम की डेस्क', steps: 'स्केल का 20 cm हिस्सा डेस्क से बाहर निकालकर दबाकर छोड़ें (भारी मोटी आवाज़), फिर केवल 10 cm बाहर रखकर बजाएँ (तीखी पतली आवाज़!)।', rule: 'छोटी कंपन लंबाई ⇒ तेज़ कंपन (उच्च आवृत्ति f) ⇒ उच्च तारत्व (High Pitch)!', chal: '3 अलग लंबाई पर 3 अलग सुर निकालकर दिखाएँ!' },
      { ico: '🩺', title: '5. देसी फ़नल स्टेथोस्कोप (Multiple Reflection)', mat: '1 प्लास्टिक कीप (Funnel), गुब्बारा झिल्ली, 60 cm पतली प्लास्टिक नली', steps: 'कीप के चौड़े मुँह पर गुब्बारा बाँधें व पीछे नली जोड़ें। कीप को अपने सीने पर रखकर नली का दूसरा सिरा कान में लगाएँ और अपनी धड़कन सुनें!', rule: 'हृदय की धड़कन नली की भीतरी दीवारों से बहुल परावर्तन द्वारा बिना फैले सीधे कान तक पहुँचती है।', chal: 'दौड़ लगाने से पहले और बाद में 1 मिनट की धड़कन गिनें (+1⭐)!' }
    ],
    'class10_ch1_light_v1': [
      { ico: '🥄', title: '1. स्टील के चम्मच में अवतल व उत्तल दर्पण', mat: '1 नया चमकदार स्टील का बड़ा चम्मच', steps: 'भीतरी सतह (अवतल) में पास व दूर से चेहरा देखें, फिर बाहरी सतह (उत्तल) देखें।', rule: 'अवतल पास पर बड़ा-सीधा व दूर पर उल्टा; उत्तल सदैव सीधा व छोटा प्रतिबिंब बनाता है।', chal: 'पता लगाएँ किस दूरी पर आपका चेहरा सीधा से उल्टा पलटता है (फोकस F)!' },
      { ico: '🪙', title: '2. गायब सिक्का प्रकट जादू (Refraction)', mat: '1 अपारदर्शी कटोरी, ₹5 सिक्का, पानी का जग', steps: 'सिक्का कटोरी में रखकर ऐसे खड़े हों कि सिक्का दिखना बंद हो जाए; अब पानी डालें।', rule: 'अपवर्तन के कारण प्रकाश अभिलंब से दूर मुड़ता है और सिक्का ऊपर उठा हुआ दिखने लगता है।', chal: 'किरण आरेख कॉपी में बनाकर +1⭐ पाएँ!' }
    ],
    'class10_ch2_eye_v1': [
      { ico: '👁️', title: '1. अंध बिंदु (Blind Spot) लाइव खोज प्रयोग', mat: 'सफ़ेद कागज़ पर बाएँ ● और 8 cm दाएँ ✚ का निशान', steps: 'बायाँ नेत्र बंद कर दाएँ से ● को देखते हुए कागज़ पास लाएँ — एक दूरी पर ✚ गायब हो जाएगा!', rule: 'जब ✚ का प्रतिबिंब रेटिना के Blind Spot (जहाँ दृक् तंत्रिका निकलती है) पर पड़ता है, वह अदृश्य हो जाता है।', chal: 'मापें कि आपका Blind Spot कितनी cm दूरी पर आता है!' },
      { ico: '🌈', title: '2. पानी-दर्पण इंद्रधनुष (Dispersion)', mat: 'पानी से भरा बर्तन, छोटा समतल दर्पण, धूप/टॉर्च', steps: 'बर्तन में दर्पण 45° पर तिरछा रखें और प्रकाश की किरण डालकर दीवार पर स्पेक्ट्रम देखें।', rule: 'जल-प्रिज्म श्वेत प्रकाश को 7 रंगों (VIBGYOR) में विक्षेपित कर देता है।', chal: 'लाल व बैंगनी रंग में कौन सबसे ऊपर और कौन सबसे नीचे है, नोट करें!' }
    ],
    'class10_ch3_electricity_v1': [
      { ico: '✏️', title: '1. ग्रेफाइट पेंसिल प्रतिरोधक प्रयोग (R ∝ L)', mat: '9V बैटरी, छोटा LED, 2 तार, दोनों ओर से छिली पेंसिल (या कागज़ पर गाढ़ी पेंसिल लाइन)', steps: 'LED के तार को पेंसिल लाइन पर पास और दूर खिसकाकर चमक देखें।', rule: 'लंबाई L बढ़ने पर प्रतिरोध R बढ़ता है, जिससे धारा कम होकर LED की चमक घटती है।', chal: 'ग्रेफाइट अधातु होकर भी सुचालक क्यों है?' }
    ],
    'class10_ch4_magnetic_v1': [
      { ico: '🧲', title: '1. कील-बैटरी मिनी विद्युत चुंबक (Electromagnet)', mat: '1 बड़ी लोहे की कील, 1m इंसुलेटेड ताँबे का तार, 1.5V सेल, पेपर पिन', steps: 'कील पर 25–30 फेरे तार लपेटें, दोनों छोर सेल से जोड़ें और पेपर पिन उठाएँ।', rule: 'धारावाही परिनालिका में नर्म लोहा रखने पर प्रबल अस्थायी चुंबक बनता है; तार हटाते ही पिन गिर जाते हैं।', chal: 'फेरे दोगुने करने पर कितने अतिरिक्त पिन उठते हैं?' }
    ],
    'class10_ch5_energy_v1': [
      { ico: '🍳', title: '1. कार्डबोर्ड मिनी सौर कुकर (Greenhouse Effect)', mat: '1 जूते/पिज़्ज़ा का डिब्बा, काला कागज़, एल्युमिनियम फ़ॉइल, पारदर्शी पॉलीथिन/काँच, थर्मामीटर', steps: 'डिब्बे के अंदर काला कागज़ व ढक्कन पर एल्युमिनियम फ़ॉइल चिपकाएँ; ऊपर पारदर्शी शीट ढककर धूप में रखें।', rule: 'काला रंग ऊष्मा सोखता है, फ़ॉइल परावर्तन करती है व पारदर्शी ढक्कन ग्रीनहाउस प्रभाव से ताप बढ़ाता है।', chal: '15 मिनट में किस टीम का बॉक्स सबसे अधिक °C तापमान दर्ज करता है?' },
      { ico: '🌬️', title: '2. कागज़ की पवन-चक्की (Wind Energy Pinwheel)', mat: 'वर्गाकार चार्ट पेपर, पिन, पेंसिल/स्ट्रॉ, छोटा वजन धागे में बँधा', steps: '4 ब्लेड वाली फिरकी बनाकर स्ट्रॉ पर लगाएँ और पंखे/हवा के सामने रखकर धागे से छोटा वजन ऊपर उठवाएँ।', rule: 'पवन की गतिज ऊर्जा यांत्रिक घूर्णन (और जनित्र से विद्युत ऊर्जा) में बदलती है।', chal: 'ब्लेड के कोण बदलकर सबसे भारी कागज़-क्लिप उठाएँ!' },
      { ico: '🌊', title: '3. प्लास्टिक चम्मच जल-टरबाइन (Mini Hydro Wheel)', mat: '6 प्लास्टिक चम्मच, खाली प्लास्टिक बोतल का ढक्कन, पेंसिल एक्सल, पानी की बोतल', steps: 'ढक्कन के चारों ओर 6 चम्मच चिपकाकर पहिया बनाएँ; ऊपर से पानी की धार डालकर तेज़ी से घुमाएँ।', rule: 'ऊँचाई से गिरते जल की PE → KE में बदलकर टरबाइन घुमाती है।', chal: 'धार की ऊँचाई दोगुनी करने पर घूर्णन गति में अंतर नोट करें!' },
      { ico: '🌡️', title: '4. काला बनाम सफ़ेद बोतल धूप टेस्ट', mat: '2 समान बोतलें (1 काले कागज़ में लिपटी, 1 सफ़ेद में), पानी, थर्मामीटर', steps: 'दोनों में समान पानी भरकर 20 मिनट धूप में रखें और तापमान अंतर मापें।', rule: 'काली सतह ऊष्मा की सर्वश्रेष्ठ अवशोषक होती है — इसी कारण सौर कुकर अंदर से काला होता है।', chal: 'पहले अनुमान लगाएँ कितने °C का अंतर आएगा!' }
    ],
    'class12_ch1_charges_v1': [
      { ico: '🔔', title: '1. देसी काँच-जार स्वर्ण-पत्र विद्युतदर्शी (DIY Electroscope)', mat: '1 पारदर्शी काँच का जार, ताँबे का मोटा तार, एल्युमिनियम फ़ॉइल की 2 पतली पट्टियाँ, प्लास्टिक कंघी', steps: 'तार को ढक्कन के आर-पार निकालें, नीचे सिरे पर फ़ॉइल की 2 पट्टियाँ लटकाएँ। बालों से रगड़ी कंघी ऊपर के सिरे के पास लाते ही दोनों पट्टियाँ प्रतिकर्षण से फैल जाएँगी!', rule: 'प्रेरण व चालन द्वारा दोनों पट्टियों पर सजातीय आवेश आता है जिससे वे कूलॉम बल के कारण एक-दूसरे को प्रतिकर्षित करती हैं।', chal: 'बिना तार को छुए पट्टियों को स्थायी रूप से फैलाकर (Induction) दिखाएँ (+2⭐)!' },
      { ico: '💧', title: '2. आवेशित कंघी से पानी की धार मोड़ना (Dipole in Non-Uniform Field)', mat: 'नल/बोतल से पतली पानी की धार, प्लास्टिक कंघी या फूला गुब्बारा', steps: 'बालों से रगड़ा गुब्बारा पतली पानी की धार के पास लाएँ — पानी की धार जादुई रूप से गुब्बारे की ओर मुड़ जाएगी!', rule: 'जल (H₂O) एक ध्रुवीय विद्युत द्विध्रुव है; असमान विद्युत क्षेत्र में द्विध्रुव पर नेट आकर्षण बल (F_net ≠ 0) लगता है।', chal: 'धार को बिना छुए सबसे अधिक कोण तक कौन मोड़ सकता है?' },
      { ico: '🥤', title: '3. बिना छुए सोडा-कैन रेस (Charging by Induction Race)', mat: '2 खाली एल्युमिनियम कैन, 2 फूले गुब्बारे, चिकनी मेज़', steps: 'कैन को मेज़ पर लिटाएँ। रगड़ा गुब्बारा कैन के आगे बिना छुए रखें — प्रेरित विपरीत आवेश के आकर्षण से कैन लुढ़ककर गुब्बारे के पीछे दौड़ेगी!', rule: 'चालक कैन में प्रेरण (Induction) से पास की सतह पर विपरीत आवेश आता है जो कूलॉम आकर्षण बल पैदा करता है।', chal: '2 टीमों के बीच 1 मीटर की नो-टच कैन रेस कराएँ (+1⭐)!' },
      { ico: '📱', title: '4. एल्युमिनियम फ़ॉइल फ़ैराडे केज (Electrostatic Shielding E_in = 0)', mat: '1 मोबाइल फ़ोन, एल्युमिनियम फ़ॉइल शीट, दूसरा फ़ोन कॉल करने के लिए', steps: 'फ़ोन को एल्युमिनियम फ़ॉइल में पूरी तरह लपेटें और दूसरे फ़ोन से कॉल मिलाएँ — नेटवर्क ब्लॉक हो जाएगा (फ़ॉइल खोलते ही घंटी बजेगी)!', rule: 'खोखले चालक कोश के भीतर विद्युत क्षेत्र E_in = 0 होता है (गाउस नियम का अनुप्रयोग 3 — स्थिरवैद्युत परिरक्षण)।', chal: 'समझाएँ कि आकाशीय बिजली के समय कार के अंदर बैठना क्यों सुरक्षित है!' },
      { ico: '🎈', title: '5. जुड़वाँ लटकते गुब्बारे — कूलॉम व्युत्क्रम-वर्ग डेमो', mat: '2 फूले गुब्बारे, 1 मीटर सूती धागा, ऊनी कपड़ा', steps: 'दोनों गुब्बारों को एक ही बिंदु से धागे से लटकाकर ऊनी कपड़े से रगड़ें — वे एक-दूसरे को धक्का देकर V-आकार में स्थिर हो जाएँगे!', rule: 'सजातीय आवेश प्रतिकर्षित होते हैं और साम्यावस्था में tan θ = F_e / mg = kq² / (mg r²) होता है।', chal: 'बीच में कागज़ की शीट डालने पर क्या होता है, ऑब्ज़र्व करें!' }
    ],
    'class12_ch2_potential_v1': [
      { ico: '🔋', title: '1. देसी एल्युमिनियम-फ़ॉइल संधारित्र (DIY Foil Capacitor)', mat: 'एल्युमिनियम फ़ॉइल की 2 शीट (15×15 cm), 1 प्लास्टिक फ़ाइल शीट / मोम कागज़ (परावैद्युत), 2 क्रोकोडाइल वायर, 9V बैटरी, LED या मल्टीमीटर', steps: 'दो फ़ॉइल शीटों के बीच प्लास्टिक की पतली शीट रखकर सैंडविच बनाएँ (दोनों फ़ॉइल आपस में न छुएँ)। 9V बैटरी से 5 सेकंड चार्ज करें, बैटरी हटाएँ और मल्टीमीटर से वोल्टेज मापें — मोटी किताब रखकर दबाने (d कम करने) पर धारिता बढ़ती दिखेगी!', concept: 'समांतर पट्ट संधारित्र C = Kε₀A/d — क्षेत्रफल A व K बढ़ाने और दूरी d घटाने से धारिता बढ़ती है।', chal: 'कागज़ बनाम प्लास्टिक शीट में किससे ज़्यादा वोल्टेज देर तक टिका?' },
      { ico: '⚡', title: '2. लाइडन जार मिनी स्पार्क प्रयोग (Leyden Jar Energy Demo)', mat: '1 प्लास्टिक गिलास (अंदर व बाहर एल्युमिनियम फ़ॉइल चिपकाकर), 1 स्टील कील, PVC पाइप व ऊनी कपड़ा', steps: 'गिलास के अंदर-बाहर फ़ॉइल चिपकाएँ (किनारे से 2 cm नीचे)। रगड़े हुए PVC पाइप से अंदर की कील को 5–6 बार स्पर्श कराकर आवेश भरें। अब एक मुड़े तार से बाहरी फ़ॉइल को कील के पास लाएँ — छोटी नीली चिंगारी (Spark) दिखेगी!', concept: 'संधारित्र में संचित ऊर्जा U = ½CV² अचानक विसर्जन होने पर प्रकाश व ध्वनि स्पार्क बनाती है।', chal: 'अँधेरे कमरे में कितनी दूर से चिंगारी कूदती है (हवा का भंजन 3×10⁶ V/m)?' },
      { ico: '📱', title: '3. फ़ोन-फ़ॉइल फ़ैराडे केज टेस्ट (Electrostatic Shielding Live!)', mat: '2 मोबाइल फ़ोन, एल्युमिनियम फ़ॉइल (2 परत)', steps: 'एक छात्र के फ़ोन को एल्युमिनियम फ़ॉइल की 2 परतों में पूरी तरह लपेट दें (कोई छेद न बचे)। अब दूसरे फ़ोन से उस पर कॉल करें — घंटी नहीं बजेगी ("Out of Reach")! फ़ॉइल खोलते ही सिग्नल तुरंत लौट आएगा।', concept: 'खोखले चालक के भीतर बाहरी विद्युतचुंबकीय/विद्युत क्षेत्र शून्य हो जाता है — यही Electrostatic Shielding है!', chal: 'यदि फ़ॉइल में एक छोटा छेद छोड़ दें तो क्या कॉल लगेगा?' },
      { ico: '🌊', title: '4. नमक-पानी समविभव मैपिंग (Equipotential Lines Tracing)', mat: '1 उथली प्लास्टिक ट्रे, हल्का नमकीन पानी, 9V बैटरी, 2 कॉपर वायर, डिजिटल मल्टीमीटर व ग्राफ पेपर', steps: 'ट्रे के दोनों सिरों पर बैटरी के + व − तार डुबोएँ। मल्टीमीटर की काली प्रोब − सिरे पर रखें और लाल प्रोब को पानी में घुमाकर उन सभी बिंदुओं को ग्राफ पर चिह्नित करें जहाँ ठीक 4.5 V आए — सीधी समांतर समविभव रेखा बनेगी!', concept: 'एकसमान विद्युत क्षेत्र में समविभव पृष्ठ समांतर होते हैं और विद्युत क्षेत्र रेखाएँ उनके ठीक लंबवत (90°) होती हैं।', chal: '3 V, 4.5 V और 6 V की तीनों समविभव रेखाओं के बीच दूरी समान क्यों है?' },
      { ico: '🌀', title: '5. पंखे के कंडेनसर (2.5 μF) से सुरक्षित चार्ज-डिस्चार्ज डेमो', mat: '1 पुराना सीलिंग-फ़ैन कैपेसिटर (2.5 μF, 440V) व 9V DC बैटरी (केवल सुरक्षित लो-वोल्टेज DC!) + LED व 1 kΩ प्रतिरोधक', steps: 'केवल 9V बैटरी (कभी AC मेन से नहीं!) से 2.5 μF कैपेसिटर को 2 सेकंड चार्ज करें। फिर बैटरी हटाकर उसके सिरों पर LED लगाएँ — LED एक क्षण चमककर धीरे-धीरे बुझेगी। दो कैपेसिटर समांतर में जोड़ने पर चमक दोगुनी देर चलेगी!', concept: 'समांतर संयोजन में धारिता C_p = C₁ + C₂ और संचित ऊर्जा U = ½CV² दोगुनी हो जाती है!', chal: 'श्रेणीक्रम बनाम समांतरक्रम में LED कितनी देर जलती है — तुलना करें!' }
    ],
    'class12_ch3_current_v1': [
      { ico: '✏️', title: '1. पेंसिल ग्रेफ़ाइट डिमर / रिओस्टैट (R ∝ L Live Demo)', mat: '1 लंबी पेंसिल (छिलकर ग्रेफ़ाइट कोर उजागर करें), 9V बैटरी, 1 LED, 3 क्रोकोडाइल क्लिप तार', steps: 'बैटरी का + सिरा LED से जोड़ें और दूसरे तार को पेंसिल के ग्रेफ़ाइट सिरे पर लगाएँ। तीसरे तार (जॉकी) को ग्रेफ़ाइट पर आगे-पीछे सरकाएँ — लंबाई L बढ़ने पर प्रतिरोध बढ़ेगा और LED धीमी होती जाएगी!', rule: 'चालक का प्रतिरोध लंबाई के अनुक्रमानुपाती (R = ρL/A) होता है — यही मीटर सेतु और रिओस्टैट का सिद्धांत है!', chal: '2B बनाम HB पेंसिल में किसका प्रतिरोध कम है, टेस्ट करें (+1⭐)!' },
      { ico: '🍋', title: '2. नींबू / आलू बैटरी का EMF बनाम आंतरिक प्रतिरोध r (Cell Lab)', mat: '2 रसदार नींबू, 2 ताँबे के सिक्के/तार, 2 जस्ते की कील (Galvanized Nail), 1 लाल LED व मल्टीमीटर', steps: 'प्रत्येक नींबू में ताँबा (+ इलेक्ट्रोड) व जस्ता (− इलेक्ट्रोड) गाड़ें। 1 नींबू से ~0.9 V मिलेगा (पर उच्च आंतरिक प्रतिरोध r के कारण LED नहीं जलेगी)। दोनों नींबुओं को श्रेणीक्रम में जोड़ते ही (~1.8 V) LED चमक उठेगी!', rule: 'श्रेणीक्रम में EMF जुड़ता है (ε_eq = ε₁ + ε₂), और लोड जोड़ने पर टर्मिनल वोल्टता V = ε − Ir घट जाती है।', chal: 'नींबू को हल्का दबाकर रस फैलाने पर आंतरिक प्रतिरोध r घटता है या बढ़ता है?' },
      { ico: '💡', title: '3. 60 W बनाम 100 W बल्ब का श्रेणी–समांतर चमत्कार (Board/NEET Demo)', mat: '1 पुराना 60 W व 1 पुराना 100 W फिलामेंट बल्ब (या अलग-अलग रेजिस्टेंस के 2 टॉर्च बल्ब), सुरक्षित टेस्ट बोर्ड', steps: 'शिक्षक की देखरेख में पहले दोनों को समांतरक्रम में जलाएँ (100 W अधिक चमकेगा), फिर श्रेणीक्रम में जोड़ें — पूरा क्लास चौंक जाएगा जब 60 W बल्ब ज़्यादा तेज़ जलेगा और 100 W बिल्कुल धीमा!', rule: 'R = V²/P ⇒ 60 W का प्रतिरोध अधिक है; श्रेणीक्रम में P = I²R से अधिक प्रतिरोध वाला बल्ब अधिक चमकता है!', chal: 'श्रेणीक्रम में 60 W बल्ब के सिरों पर कितना वोल्टेज गिरा, गणना करें (+2⭐)!' },
      { ico: '📏', title: '4. स्कूल स्केल + नाइक्रोम तार मिनी मीटर सेतु (DIY Meter Bridge)', mat: '30 cm प्लास्टिक रूलर, पुराना हीटर/नाइक्रोम तार (30 cm), 2 ज्ञात प्रतिरोधक (10 Ω व 10 Ω), 1.5V सेल, मल्टीमीटर', steps: 'रूलर पर नाइक्रोम तार सीधा बाँधें और दोनों ज्ञात प्रतिरोधकों के साथ ब्रिज बनाएँ। मल्टीमीटर को mV पर सेट कर जॉकी से मध्य बिंदु (15 cm) पर ठीक 0.0 mV शून्य विक्षेप (Null Point) खोजें!', rule: 'संतुलित व्हीटस्टोन सेतु में P/Q = R/S तथा विभव बराबर (V_B = V_D) होने पर मध्य धारा I_g = 0 होती है।', chal: '10 Ω को 20 Ω से बदलकर नया शून्य बिंदु (20 cm) सटीक खोजें!' },
      { ico: '🔥', title: '5. ताँबा बनाम नाइक्रोम तापन टेस्ट (Joule Heating H = I²Rt)', mat: 'समान लंबाई का पतला ताँबा तार व नाइक्रोम तार, 1.5V–3V AA सेल, मोम की छोटी बूँदें', steps: 'दोनों तारों पर समान दूरी पर मोम की छोटी बूँद चिपकाएँ और श्रेणीक्रम में सेल से 5 सेकंड जोड़ें (उँगली से न छुएँ)। नाइक्रोम का मोम तुरंत पिघल जाएगा जबकि ताँबा ठंडा रहेगा!', rule: 'श्रेणीक्रम में धारा I समान है, पर नाइक्रोम की प्रतिरोधकता ρ बहुत अधिक होने से H = I²Rt बहुत अधिक बनता है।', chal: 'बताएँ कि हीटर की डोरी (ताँबा) क्यों नहीं चमकती जबकि कॉइल (नाइक्रोम) लाल हो जाती है!' }
    ],
    'class12_ch4_magnetism_v1': [
      { ico: '🧭', title: '1. ओर्स्टेड कंपास लाइव डिफ़्लेक्शन (Current → Magnetic Field)', mat: '1 छोटा मैग्नेटिक कंपास, 1.5V सेल, 20 cm ताँबे का तार, टेप', steps: 'कंपास को टेबल पर रखकर सुई को उत्तर-दक्षिण स्थिर होने दें। तार को ठीक सुई के ऊपर समांतर रखकर सेल से जोड़ें — सुई तुरंत 90° घूम जाएगी! बैटरी के सिरे पलटकर विपरीत विक्षेप दिखाएँ।', rule: 'गतिमान आवेश (धारा) अपने चारों ओर चुंबकीय क्षेत्र B⃗ उत्पन्न करता है जिसकी दिशा दाएँ हाथ के अंगूठे के नियम से मिलती है!', chal: 'धारा की दिशा बताए बिना केवल सुई के मोड़ से बैटरी का + सिरा पहचानो (+1⭐)!' },
      { ico: '🌀', title: '2. होमोपोलर 3D मिनी मोटर (F⃗ = I L⃗ × B⃗ Live Spin!)', mat: '1 AA बैटरी, 1 नियोडिमियम बटन चुंबक, 15 cm नंगा ताँबे का तार (दिल या फ्रेम के आकार में मुड़ा)', steps: 'बैटरी के − सिरे पर चुंबक चिपकाएँ और ताँबे के तार को संतुलित कर ऊपर + सिरे पर टिकाएँ ताकि निचला छोर चुंबक को हल्का छुए — तार अपने आप तेज़ी से 360° घूमने लगेगा!', rule: 'चुंबकीय क्षेत्र में धारावाही तार पर लगातार लॉरेंज बल-युग्म (τ = NIAB) लगता है!', chal: 'चुंबक पलटने पर घूमने की दिशा क्यों उलट जाती है — फ्लेमिंग नियम से समझाओ (+2⭐)!' },
      { ico: '🧲', title: '3. कील + ताँबे की परिनालिका (Soft Iron Core ×500 Power!)', mat: '1 लंबी लोहे की कील, 1.5 m इंसुलेटेड ताँबे का तार, 9V बैटरी, पेपर क्लिप/आलपिन', steps: 'पहले खाली कागज़ की नली पर तार लपेटकर (Air Core) आलपिन उठाएँ — 1-2 ही उठेंगे। अब अंदर लोहे की कील डालें (Soft Iron Core) — 15+ आलपिन चिपक जाएँगे! बैटरी हटाते ही सब गिर पड़ेंगे।', rule: 'परिनालिका में नर्म लोहा डालने पर B = μ_r μ₀ n I कई सौ गुना बढ़ जाता है और यही धारामापी में भी प्रयुक्त होता है!', chal: 'फेरों की संख्या दोगुनी करने पर कितनी अधिक पिन उठती हैं, गिनें (+1⭐)!' },
      { ico: '⚡', title: '4. दो एल्युमिनियम फ़ॉइल पट्टियों का आकर्षण–प्रतिकर्षण (Parallel Wires)', mat: '2 पतली एल्युमिनियम फ़ॉइल पट्टियाँ (20 cm लंबी, 1 cm चौड़ी), 9V बैटरी, 2 पेंसिल', steps: 'दोनों पट्टियों को 5 mm दूरी पर पास-पास लटकाएँ। पहले दोनों को समांतर जोड़कर एक ही दिशा में धारा भेजें — वे पास खिंचकर चिपकेंगी! फिर श्रेणी में विपरीत दिशा से जोड़ें — वे दूर हटती दिखेंगी।', rule: 'समान दिशा में धारावाही चालक आकर्षित होते हैं और विपरीत दिशा वाले प्रतिकर्षित: F/L = (μ₀/2π)(I₁I₂/d)!', chal: '1 ऐम्पियर की परिभाषा में 2×10⁻⁷ N/m क्यों आता है — बोर्ड पर निकालो (+1⭐)!' },
      { ico: '🔌', title: '5. मिनी शंट (Shunt) से LED/मल्टीमीटर प्रोटेक्शन डेमो', mat: '1 छोटा तार (अल्प प्रतिरोध), 1 LED, 100 Ω प्रतिरोध, 9V बैटरी', steps: 'बैटरी से 100 Ω व LED जलाएँ। अब LED के समांतर एक बहुत कम प्रतिरोध वाला मोटा ताँबे का तार (Shunt) हल्का स्पर्श कराएँ — अधिकांश धारा शंट से बायपास हो जाएगी और LED सुरक्षित बुझ जाएगी।', rule: 'ऐमीटर में समांतर अल्प शंट S = I_gG/(I−I_g) मुख्य धारा को बायपास कर कोमल धारामापी कुंडली को जलने से बचाता है!', chal: 'आदर्श ऐमीटर (0 Ω) को गलती से समांतर में जोड़ दें तो क्या होगा — समझाओ (+2⭐)!' }
    ],
    'class12_ch5_matter_v1': [
      { ico: '🧲', title: '1. कागज़ + लौह चूर्ण से 3D चुंबकीय क्षेत्र रेखाएँ व बंद लूप', mat: '1 छड़ चुंबक, A4 सफेद शीट, थोड़ा लौह चूर्ण (या स्टील वूल के बारीक टुकड़े), 1 छोटा कंपास', steps: 'छड़ चुंबक के ऊपर सफेद कागज़ रखकर हल्का लौह चूर्ण छिड़कें और कागज़ को उँगली से हल्का थपथपाएँ — तुरंत ध्रुवों पर घनी व चारों ओर सुंदर बंद लूप रेखाएँ बन जाएँगी! कंपास को घुमाकर N→S दिशा सत्यापित करें।', rule: 'चुंबकीय क्षेत्र रेखाएँ ध्रुवों पर सर्वाधिक सघन होती हैं और कभी एक-दूसरे को नहीं काटतीं।', chal: 'मध्य भाग में चूर्ण क्यों नहीं चिपकता — गाउस व आंतरिक रेखाओं से समझाओ (+1⭐)!' },
      { ico: '💧', title: '2. अँगूर / टमाटर + शक्तिशाली चुंबक (Diamagnetism of Water!)', mat: '2 ताज़ा अँगूर (90% पानी), 1 पतली स्ट्रॉ, सिलाई का धागा, 1 नियोडिमियम चुंबक', steps: 'स्ट्रॉ के दोनों सिरों पर एक-एक अँगूर फँसाकर मध्य से धागे द्वारा लटकाएँ (संतुलित)। अब अँगूर के पास बिना छुए शक्तिशाली चुंबक लाएँ — अँगूर धीरे से चुंबक से दूर भागेगा!', rule: 'पानी (H₂O) प्रतिचुंबकीय (Diamagnetic, χ < 0) होता है, इसलिए प्रबल चुंबक इसे हल्का प्रतिकर्षित करता है!', chal: 'क्या पानी का ताप बढ़ाने से यह प्रतिकर्षण बदलेगा? कारण बताओ (+2⭐)!' },
      { ico: '🧭', title: '3. देसी तैरती सुई कंपास व पृथ्वी का क्षैतिज घटक (B_H)', mat: '1 स्टील की सिलाई सुई, 1 चुंबक, छोटा थर्मोकोल टुकड़ा, प्लास्टिक कटोरी में पानी', steps: 'सुई को एक ही दिशा में चुंबक से 20 बार रगड़कर चुंबकित करें। थर्मोकोल पर रखकर शांत पानी में तैराएँ — हर बार घुमाने पर भी सुई अपने आप भौगोलिक उत्तर–दक्षिण दिशा में आकर ठहरेगी!', rule: 'पृथ्वी के चुंबकीय क्षेत्र का क्षैतिज घटक B_H = B cosδ सुई पर प्रत्यानयन बल आघूर्ण τ = m B_H sinθ लगाकर उसे चुंबकीय याम्योत्तर में संरेखित करता है।', chal: 'अगर यही प्रयोग चुंबकीय उत्तरी ध्रुव (δ = 90°) पर करें तो सुई किधर रुकेगी (+1⭐)?' },
      { ico: '🔥', title: '4. मोमबत्ती + लटकता स्टील पिन / सिक्का (Curie Temperature Demo!)', mat: '1 छोटा लोहे/निकल का तार या पिन (ताँबे के तार से लटका), 1 चुंबक, 1 मोमबत्ती (केवल शिक्षक द्वारा सावधानी से!)', steps: 'लटकी हुई पिन को चुंबक की ओर खिंचा हुआ सेट करें ताकि हल्का गैप रहे। अब नीचे मोमबत्ती की लौ से पिन को लाल-गर्म करें — क्यूरी ताप (T_c) पहुँचते ही पिन तुरंत चुंबक से छूटकर झूल जाएगी और ठंडी होते ही फिर चिपक जाएगी!', rule: 'T > T_c पर ऊष्मीय ऊर्जा लौहचुंबकीय डोमेन को तोड़ देती है और पदार्थ अनुचुंबकीय बन जाता है!', chal: 'लोहे (1043 K) और निकल (631 K) में किसकी पिन जल्दी छूटेगी (+1⭐)?' },
      { ico: '✂️', title: '5. स्टील ब्लेड / कील चुंबक बनाना व नर्म लोहा बनाम स्टील टेस्ट', mat: '1 नर्म लोहे की कील, 1 स्टील का स्क्रूड्राइवर, 1 छड़ चुंबक, 10 आलपिन', steps: 'दोनों को चुंबक से सटाकर आलपिन उठाएँ — नर्म लोहे की कील तुरंत ज़्यादा पिन उठाएगी पर चुंबक हटाते ही लगभग सब छोड़ देगी। स्टील का पेचकस चुंबक हटने के बाद भी पिन चिपकाए रखेगा!', rule: 'नर्म लोहे की पारगम्यता (μ_r) अधिक व निग्राहिता (H_c) कम होती है, जबकि स्टील की धारणशीलता व निग्राहिता उच्च होती है।', chal: 'ट्रांसफ़ॉर्मर क्रोड के लिए कौन-सा चुनेंगे और क्यों (+2⭐)?' }
    ],
    'class12_ch6_emi_v1': [
      { ico: '🪶', title: '1. कॉपर/एल्युमिनियम पाइप में चुंबक का स्लो-मोशन जादू (Eddy Braking)', mat: '1 ताँबे या ऐल्युमिनियम का खाली पाइप (~40 cm), 1 नियोडिमियम चुंबक, 1 समान साइज का अचुंबकीय टुकड़ा', steps: 'पहले अचुंबकीय टुकड़ा पाइप में गिराएँ — 0.3 सेकंड में नीचे आ गिरेगा। अब चुंबक गिराएँ — पूरा क्लास हैरान रह जाएगा जब चुंबक पंख की तरह 4–5 सेकंड में धीरे-धीरे नीचे उतरेगा!', rule: 'गिरते चुंबक से पाइप की दीवार में भँवर धाराएँ (Eddy Currents) बनती हैं जो लेंज़ के नियम से गति का विरोध करती हैं!', chal: 'क्या पाइप में ऊपर से नीचे लंबा चीरा (Slit) लगाने पर चुंबक तेज़ गिरेगा? समझाओ (+2⭐)!' },
      { ico: '💡', title: '2. बिना बैटरी के LED जलाना (Faraday Shake Torch Demo)', mat: '1 प्लास्टिक नली पर लपेटे 150–200 फेरे पतले ताँबे के तार, 1 लाल LED, 1 प्रबल छड़/नियोडिमियम चुंबक', steps: 'कुंडली के दोनों सिरे सीधे LED से जोड़ें। अब चुंबक को नली के भीतर तेज़ी से आगे-पीछे हिलाएँ — हर झटके पर LED चमक उठेगी! चुंबक रोकते ही बुझ जाएगी।', rule: 'फैराडे के नियम (ε = −N dΦ/dt) से केवल बदलता हुआ फ्लक्स ही विद्युत धारा उत्पन्न करता है!', chal: 'धीमे बनाम तेज़ हिलाने पर LED की चमक में अंतर क्यों आता है (+1⭐)?' },
      { ico: '⚖️', title: '3. ठोस बनाम कंघी-कटा फ़ॉइल पेंडुलम (Slotted Core Proof)', mat: 'एल्युमिनियम फ़ॉइल की 2 मोटी चौकोर पट्टियाँ (एक ठोस, एक कैंची से खाँचेदार कटी), 2 प्रबल चुंबक, धागा', steps: 'दोनों पट्टियों को बारी-बारी चुंबकों के बीच झुलाएँ — ठोस पट्टी 1–2 झूलों में रुक जाती है जबकि खाँचेदार पट्टी लंबे समय तक झूलती रहती है।', rule: 'खाँचे काटने से भँवर धारा का पथ टूटकर प्रतिरोध बढ़ जाता है — यही पटलित क्रोड (Laminated Core) का रहस्य है!', chal: 'ट्रांसफ़ॉर्मर के क्रोड में वार्निश क्यों लगाई जाती है (+1⭐)?' },
      { ico: '🔌', title: '4. बिना तार छुए द्वितीयक LED जलाना (Mutual Induction / Wireless Charging)', mat: '2 ताँबे की कुंडलियाँ (प्राथमिक व द्वितीयक), 1.5V–9V बैटरी, 1 पुश-बटन स्विच, 1 LED / मल्टीमीटर', steps: 'दोनों कुंडलियों को पास-पास समाक्षीय रखें (तार आपस में न जुड़ें)। प्राथमिक कुंडली का स्विच तेज़ी से ON-OFF दबाएँ — द्वितीयक कुंडली में जुड़ा मीटर/LED तुरंत झटका देगा! बीच में लोहे की कील डालते ही झटका कई गुना बढ़ जाएगा।', rule: 'प्राथमिक धारा परिवर्तन से द्वितीयक में ε₂ = −M dI₁/dt प्रेरित होता है और लोहे का क्रोड M को μ_r गुना बढ़ा देता है!', chal: 'स्विच लगातार ON रखने पर द्वितीयक में धारा शून्य क्यों हो जाती है (+1⭐)?' },
      { ico: '⚙️', title: '5. मिनी DC मोटर को उल्टा चलाकर हैंड-क्रैंक जनित्र बनाना (Dynamo Demo)', mat: '1 छोटा 3V खिलौना मोटर, 1 LED, 2 तार', steps: 'मोटर के दोनों तार सीधे LED से जोड़ें और उँगलियों से मोटर की धुरी (Shaft) तेज़ी से घुमाएँ — बिना किसी बैटरी के LED चमक उठेगी!', rule: 'चुंबकीय क्षेत्र में कुंडली घुमाने पर फ्लक्स बदलता है और यांत्रिक ऊर्जा विद्युत ऊर्जा में बदलती है (ε = NBAω sinωt)!', chal: 'धुरी उल्टी दिशा में घुमाने पर LED क्यों नहीं जलती — डायोड ध्रुवता से समझाओ (+2⭐)!' }
    ],
    'class12_ch7_ac_v1': [
      { ico: '📱', title: '1. मोबाइल स्लो-मोशन कैमरे से 50 Hz AC का 100 बार झिलमिलाना पकड़ना!', mat: '1 स्मार्टफोन (Slow-Motion कैमरा मोड 240fps), क्लासरूम की ट्यूबलाइट या साधारण LED बल्ब', steps: 'स्लो-मोशन वीडियो मोड में ट्यूबलाइट या बल्ब की 3 सेकंड की क्लिप रिकॉर्ड करें और प्ले करें — बच्चे अपनी आँखों से लाइट को तेज़ी से ऑन–ऑफ़ (झिलमिलाते) देखेंगे!', rule: 'भारत की 50 Hz AC धारा प्रति सेकंड 100 बार शून्य होती है; हमारी आँख 1/16 सेकंड के दृष्टि-स्थायित्व के कारण इसे लगातार जलता देखती है!', chal: 'बताओ कि अमेरिका (60 Hz) में बल्ब प्रति सेकंड कितनी बार शून्य होगा (+1⭐)?' },
      { ico: '🔋', title: '2. संधारित्र DC रोकता है पर AC गुज़ारता है (Live Safe 9V + Speaker Test)', mat: '1 पुराना 100 μF कैपेसिटर, 9V बैटरी, 1 LED + 470 Ω प्रतिरोधक, 1 छोटा मोबाइल ऑडियो जैक/बज़र', steps: '9V DC बैटरी के श्रेणीक्रम में कैपेसिटर व LED जोड़ें — LED बस एक पल चमककर पूरी तरह बुझ जाएगी (DC Blocked!)। अब ऑडियो सिग्नल (AC) के रास्ते में वही कैपेसिटर लगाएँ — आवाज़ लगातार साफ़ आती रहेगी (AC Passes)!', rule: 'DC के लिए f = 0 ⇒ X_C = ∞ (ब्लॉक), जबकि ऑडियो AC के लिए f > 0 ⇒ X_C सीमित (आसान मार्ग)!', chal: 'अगर कैपेसिटर की धारिता बढ़ाकर 1000 μF कर दें तो X_C घटेगा या बढ़ेगा (+1⭐)?' },
      { ico: '🔌', title: '3. खराब मोबाइल चार्जर / एडाप्टर खोलकर असली Step-Down ट्रांसफ़ॉर्मर देखना', mat: '1 पुराना खराब 5V/12V एडाप्टर (बिना प्लग में लगाए!), छोटा पेचकस', steps: 'सुरक्षित रूप से एडाप्टर का कवर खोलकर छात्रों को पीली टेप में लिपटा छोटा Step-Down ट्रांसफ़ॉर्मर, उसकी पतली-पतली पटलित लोहे की पत्तियाँ (Laminations) और फ़िल्टर कैपेसिटर दिखाएँ।', rule: 'Step-Down ट्रांसफ़ॉर्मर 220 V AC को सुरक्षित 12 V / 5 V AC में बदलता है और पटलित क्रोड भँवर धारा ऊष्मा रोकता है!', chal: 'यदि इनपुट 220 V और आउटपुट 11 V हो, तो फेरों का अनुपात N_p : N_s क्या होगा (+1⭐)?' },
      { ico: '📻', title: '4. FM रेडियो ट्यूनिंग से LCR अनुनाद (Resonance) का लाइव अनुभव', mat: '1 साधारण पोर्टेबल FM रेडियो या मोबाइल FM ऐप (इयरफ़ोन एंटीना सहित)', steps: '93.5 MHz से धीरे-धीरे 93.4 या 93.6 MHz पर खिसकाएँ — आवाज़ तुरंत खरखराकर गायब हो जाएगी, और ठीक 93.5 MHz पर एकदम साफ़ तेज़ बजने लगेगी!', rule: 'ट्यूनिंग नॉब C बदलकर परिपथ की अनुनादी आवृत्ति f₀ = 1/(2π√LC) को ठीक स्टेशन आवृत्ति से मिलाती है (उच्च Q-Factor ⇒ तीक्ष्ण चयन)!', chal: 'अगर रेडियो सर्किट का प्रतिरोध R बहुत ज़्यादा हो जाए तो दो पास के स्टेशन आपस में क्यों मिल जाएँगे (+2⭐)?' },
      { ico: '💡', title: '5. पुरानी ट्यूबलाइट चोक कुंडली का निरीक्षण (Wattless Current Demo)', mat: 'स्कूल स्टोर से 1 पुरानी निष्क्रिय ट्यूबलाइट चोक (Ballast Coil — बिना सप्लाई के!)', steps: 'बच्चों को भारी पटलित लोहे के क्रोड पर लिपटी मोटी ताँबे की कॉइल हाथ में लेकर देखने दें और साधारण पतले हीटर प्रतिरोधक से तुलना कराएँ।', rule: 'उच्च L व नगण्य R होने से चोक का शक्ति गुणांक cos φ ≈ 0 होता है, जिससे यह बिना ऊष्मा बर्बाद किए धारा नियंत्रित करती है!', chal: 'चोक कुंडली को DC परिपथ में क्यों नहीं उपयोग किया जा सकता (+2⭐)?' }
    ],
    'class12_ch8_emwaves_v1': [
      { ico: '📱', title: '1. मोबाइल कैमरे से अदृश्य अवरक्त (IR) रिमोट लाइट देखना! (Class Favorite!)', mat: '1 TV / AC / Smart Board का IR रिमोट, 1 स्मार्टफोन कैमरा (फ्रंट/रियर)', steps: 'बच्चों को पहले नंगी आँख से रिमोट का बल्ब दिखाएँ और बटन दबाएँ — कुछ नहीं दिखेगा। अब रिमोट को मोबाइल कैमरे के सामने रखकर बटन दबाएँ — कैमरे की स्क्रीन पर बैंगनी-सफ़ेद चमकती IR लाइट साफ़ दिखेगी!', rule: 'रिमोट से 940 nm की अवरक्त (IR) EM तरंगें निकलती हैं जिन्हें मानव आँख (400–700 nm) नहीं देख सकती, पर फ़ोन का सिलिकॉन CMOS सेंसर पकड़ लेता है!', chal: 'रिमोट के आगे पतला कागज़, काँच और हाथ रखकर देखें कौन IR को रोकता है (+1⭐)!' },
      { ico: '📻', title: '2. रेडियो पर बैटरी स्पार्क से हर्ट्ज़ का ऐतिहासिक 1887 प्रयोग दोहराना!', mat: '1 छोटा AM रेडियो (या मोबाइल के पास पुराना AM रिसीवर, खाली फ्रीक्वेंसी पर ट्यून), 1.5V सेल व 1 तार', steps: 'AM रेडियो को दो स्टेशनों के बीच खाली स्थान पर सेट करें। अब पास में बैटरी के सिरों पर तार को हल्का रगड़कर छोटी चिंगारी पैदा करें — हर स्पार्क पर रेडियो में तेज़ "कड़क-कड़क" आवाज़ सुनाई देगी!', rule: 'स्पार्क में तेज़ी से त्वरित होते इलेक्ट्रॉन रेडियो EM तरंगें विकिरित करते हैं जिन्हें रेडियो एंटीना बिना तार के पकड़ लेता है — ठीक हर्ट्ज़ के प्रयोग की तरह!', chal: 'क्या बैटरी से तार को स्थिर जोड़े रखने पर भी आवाज़ आती है? कारण बताओ (+2⭐)!' },
      { ico: '🧊', title: '3. माइक्रोवेव ओवन में कागज़/चीनी प्लेट ठंडी पर पानी गरम क्यों? (H₂O Resonance)', mat: 'माइक्रोवेव ओवन (होम डेमो वीडियो/क्लास चर्चा), 1 सूखा सिरेमिक कप व 1 पानी भरा कप', steps: 'ओवन में 30 सेकंड चलाने पर पानी खौलने लगता है जबकि सूखा चीनी मिट्टी का हैंडल ठंडा रहता है — बच्चों से कारण पूछें।', rule: '2.45 GHz सूक्ष्म तरंगें ध्रुवीय जल अणुओं (H₂O) के साथ अनुनाद कर उन्हें कंपित करती हैं, जबकि अध्रुवीय काँच/सिरेमिक को प्रभावित नहीं करतीं!', chal: 'माइक्रोवेव ओवन में धातु का चम्मच या फ़ॉइल क्यों नहीं रखना चाहिए (+2⭐)?' },
      { ico: '🕶️', title: '4. मोबाइल स्क्रीन + ध्रुवक चश्मे से EM तरंग की अनुप्रस्थ प्रकृति (Polarisation)', mat: '1 स्मार्टफोन/LCD टीवी स्क्रीन, 1 पोलराइज्ड धूप का चश्मा', steps: 'मोबाइल की चमकती स्क्रीन के सामने पोलराइज्ड चश्मा रखकर उसे धीरे-धीरे 90° घुमाएँ — एक कोण पर पूरी स्क्रीन काली (ब्लैकआउट!) हो जाएगी।', rule: 'केवल अनुप्रस्थ तरंगों (E⃗ ⊥ c⃗) का ही ध्रुवण (Polarisation) हो सकता है — यह सिद्ध करता है कि प्रकाश एक अनुप्रस्थ EM तरंग है!', chal: 'ध्वनि तरंगों (अनुदैर्ध्य) का ध्रुवण क्यों नहीं हो सकता (+1⭐)?' },
      { ico: '💵', title: '5. UV टॉर्च से नोट की सुरक्षा पट्टी व फ्लोरोसेंट स्याही जाँच (UV Science)', mat: '1 छोटा UV-A कीचेन टॉर्च, ₹100 या ₹500 का भारतीय नोट, सफेद हाइलाइटर पेपर', steps: 'क्लास की लाइट हल्की कम करके नोट पर UV टॉर्च डालें — नोट के अंदर छिपे चमकते सुरक्षा रेशे व संख्या तुरंत दमक उठेंगे!', rule: 'उच्च आवृत्ति की पराबैंगनी (UV) फोटॉन ऊर्जा (E = hν) नोट के विशेष फॉस्फर रेशों को उत्तेजित कर दृश्य प्रकाश में चमका देती है!', chal: 'ओज़ोन परत में छेद किस गैस (CFC) के कारण होता है और इससे कौन-सी बीमारी बढ़ती है (+1⭐)?' }
    ],
    'class12_ch9_rayoptics_v1': [
      { ico: '💧', title: '1. पानी की धार में मुड़ता हुआ लेज़र (DIY Optical Fibre TIR Magic!)', mat: '1 पारदर्शी प्लास्टिक बोतल (नीचे किनारे पर छोटा छेद), पानी, 1 लाल/हरा लेज़र पॉइंटर, बाल्टी', steps: 'बोतल में पानी भरकर छेद से पानी की घुमावदार धार गिरने दें। ठीक छेद के विपरीत दिशा से बोतल के आर-पार लेज़र किरण छेद पर डालें — पूरा क्लास दंग रह जाएगा जब लेज़र की चमकती रोशनी मुड़ी हुई पानी की धार के साथ नीचे बाल्टी तक जाएगी!', rule: 'पानी की धार के भीतर लेज़र किरण बार-बार क्रांतिक कोण (48.8°) से अधिक कोण पर टकराकर पूर्ण आंतरिक परावर्तन (TIR) करती है — ठीक Optical Fibre की तरह!', chal: 'क्या पानी में 2 बूँद दूध (Dettol/साबुन) डालने से लेज़र पथ और साफ़ दिखेगा? क्यों (+1⭐)?' },
      { ico: '👻', title: '2. गायब होने वाला काँच (Pyrex Glass Disappearing in Oil: n₁ = n₂)', mat: '1 छोटा काँच का बीकर/टेस्ट-ट्यूब, 1 बड़ा गिलास, खाना पकाने का साफ़ रिफ़ाइंड तेल / ग्लिसरीन (n ≈ 1.47)', steps: 'छोटी काँच की नली को खाली गिलास में रखें (साफ़ दिखेगी)। अब गिलास और नली दोनों में धीरे-धीरे ग्लिसरीन/तेल भर दें — काँच की नली जादू से आँखों के सामने गायब हो जाएगी!', rule: 'जब बाहरी द्रव और काँच का अपवर्तनांक बराबर (n₁ = n₂) हो जाता है, तो सीमा पर परावर्तन/अपवर्तन शून्य और लेंस की f = ∞ हो जाती है!', chal: 'यदि पानी (1.33) भरें तो नली पूरी तरह गायब क्यों नहीं होती (+1⭐)?' },
      { ico: '📄', title: '3. आधा ढँका लेंस — पूरा प्रतिबिंब (Half-Covered Lens Proof!)', mat: '1 उत्तल लेंस (आवर्धक काँच), मोमबत्ती या क्लासरूम की खिड़की, सफेद कागज़ पर्दा, काला कार्डबोर्ड टुकड़ा', steps: 'उत्तल लेंस से दीवार/पर्दे पर बाहर की खिड़की या मोमबत्ती का स्पष्ट उल्टा प्रतिबिंब बनाएँ। अब काले कागज़ से लेंस का ठीक आधा हिस्सा ढँक दें — बच्चों को दिखाएँ कि प्रतिबिंब आधा नहीं कटता, पूरा बना रहता है (बस थोड़ा हल्का हो जाता है)!', rule: 'वस्तु के हर बिंदु से किरणें लेंस के पूरे क्षेत्रफल पर जाती हैं; खुले आधे भाग से भी पूरा प्रतिबिंब बनता है, केवल तीव्रता घटती है!', chal: 'अगर लेंस के बीच में गोल काला सिक्का चिपका दें तो क्या होगा (+2⭐)?' },
      { ico: '🔭', title: '4. दो लेंसों से 2-मिनट में क्लासरूम खगोलीय दूरदर्शी (DIY Telescope)', mat: '1 लंबी फोकस दूरी का उत्तल लेंस (f_o ≈ 25–30 cm, चश्मे का +3D/+4D लेंस), 1 छोटी फोकस दूरी का मैग्नीफ़ाइंग ग्लास (f_e ≈ 5 cm), 2 चार्ट पेपर नलियाँ', steps: 'दोनों लेंसों को करीब (f_o + f_e ≈ 32 cm) दूरी पर समाक्षीय रखकर दूर के पेड़ या बोर्ड के अक्षर देखें — उल्टा पर 5–6 गुना बड़ा व स्पष्ट दिखेगा!', rule: 'खगोलीय दूरदर्शी में M = −f_o / f_e तथा नली की लंबाई L = f_o + f_e होती है!', chal: 'दोनों लेंसों की जगह आपस में बदल देने (आँख के पास बड़ा f_o) पर चीज़ें बड़ी दिखेंगी या छोटी (+2⭐)?' },
      { ico: '🪙', title: '5. काँच के गिलास के किनारे से गायब सिक्का (TIR Coin Trick)', mat: '1 साफ़ काँच का गिलास, 1 सिक्का, पानी, 1 छोटी प्लेट', steps: 'सिक्के के ऊपर पानी से भरा गिलास रखें और ऊपर प्लेट ढँक दें। गिलास की साइड से तिरछा देखने पर सिक्का पूरी तरह गायब हो जाएगा — जबकि प्लेट हटाकर ठीक ऊपर से देखने पर दिखेगा!', rule: 'सिक्के से निकली किरणें पानी–काँच–हवा सीमा पर क्रांतिक कोण से बड़े कोण पर पड़कर TIR हो जाती हैं और साइड में आँख तक नहीं पहुँचतीं!', chal: 'गिलास की तली और सिक्के के बीच थोड़ा पानी डाल देने पर सिक्का फिर क्यों दिखने लगता है (+2⭐)?' }
    ],
    'class12_ch10_waveoptics_v1': [
      { ico: '✂️', title: '1. दो पेंसिल या ब्लेड के बीच से प्रकाश का विवर्तन (2-Second Single-Slit Diffraction!)', mat: '2 पेंसिलें (या 2 शेविंग ब्लेड) और कक्षा की ट्यूबलाइट / मोबाइल फ़्लैशलाइट', steps: 'दोनों पेंसिलों को आँख के बिल्कुल पास लाकर उनके बीच बाल जितनी पतली झिरी (slit) बनाएँ और उससे दूर जलती ट्यूबलाइट या मोबाइल लाइट को देखें।', rule: 'झिरी के अंदर सीधी रोशनी के बजाय बारीक काली-सफेद समांतर धारियाँ (विवर्तन फ्रिंजें) दिखेंगी — पेंसिल और पास लाने पर धारियाँ और चौड़ी (W₀ ∝ 1/a) हो जाती हैं!', chal: 'क्लास के सभी 40 बच्चे अपनी 2 उँगलियों/पेंसिलों से एक साथ 10 सेकंड में यह प्रयोग खुद देखें (+1⭐)!' },
      { ico: '💿', title: '2. पुरानी CD/DVD + लेज़र पॉइंटर से इंद्रधनुषी विवर्तन ग्रेटिंग', mat: '1 पुरानी CD या DVD डिस्क, 1 लाल/हरा लेज़र पॉइंटर, सफेद दीवार', steps: 'CD की चमकदार सतह पर लेज़र किरण डालें और परावर्तित किरणों को क्लासरूम की दीवार या स्मार्ट बोर्ड पर गिराएँ।', rule: 'CD के सूक्ष्म ट्रैक (~1.6 μm दूरी) एक Diffraction Grating का काम करते हैं, जिससे एक ही लेज़र बिंदु 3–5 चमकीले बिंदुओं में बंट जाता है; टॉर्च की सफेद रोशनी डालने पर सुंदर इंद्रधनुष बनता है!', chal: 'CD बनाम DVD से बिंदुओं की दूरी तुलना करें — DVD के ट्रैक ज़्यादा पास (d छोटा) होने से बिंदु ज़्यादा दूर बनते हैं (+1⭐)!' },
      { ico: '🕶️', title: '3. मोबाइल/लैपटॉप LCD स्क्रीन + पोलराइज्ड चश्मे से 90° ब्लैकआउट (Live Malus Law!)', mat: '1 स्मार्टफोन या कैलकुलेटर की LCD स्क्रीन, 1 पोलराइज्ड धूप का चश्मा (या पुराना कैलकुलेटर फ़िल्म)', steps: 'पोलराइज्ड चश्मे के लेंस से चमकती मोबाइल स्क्रीन देखें और धीरे-धीरे चश्मे को 0° से 90° तक घुमाएँ।', rule: 'LCD स्क्रीन से निकलने वाला प्रकाश पहले से ही 100% समतल-ध्रुवित होता है! चश्मे को 90° घुमाते ही I = I₀ cos²90° = 0 ⇒ पूरी स्क्रीन अचानक काली (Blackout) हो जाती है!', chal: 'दो पोलराइज्ड चश्मे क्रॉस्ड (काला) रखकर बीच में पारदर्शी सेलो टेप चिपका प्लास्टिक डालें — रंगीन Stress Birefringence देखकर बच्चे दंग रह जाएँगे (+2⭐)!' },
      { ico: '🫧', title: '4. साबुन के बुलबुले में चमकते रंग (Thin-Film Interference Live!)', mat: 'थोड़ा डिशवॉश साबुन + पानी, 1 प्लास्टिक स्ट्रॉ या तार का छल्ला, खिड़की की रोशनी', steps: 'तार के छल्ले पर साबुन की पतली झिल्ली या बड़ा बुलबुला बनाएँ और उसे प्रकाश में बच्चों के सामने रखें।', rule: 'बुलबुले की ऊपरी व निचली सतह से परावर्तित प्रकाश तरंगों में व्यतिकरण (Thin-Film Interference) होने से बदलते इंद्रधनुषी रंग दिखते हैं; ठीक फूटने से पहले सबसे पतला ऊपरी भाग काला (विनाशी) दिखता है!', chal: 'क्या कोई छात्र बुलबुले के फूटने से ठीक पहले ऊपर दिखने वाला "ब्लैक स्पॉट" पकड़ सकता है (+1⭐)?' },
      { ico: '🔬', title: '5. काली पेंटेड काँच स्लाइड + 2 ब्लेड से देसी YDSE (Laser Double-Slit)', mat: '1 काँच की स्लाइड (या साफ़ प्लास्टिक), काला मार्कर, 2 सटे हुए ब्लेड, लाल लेज़र पॉइंटर', steps: 'स्लाइड को काले मार्कर से पूरा रंग दें, फिर 2 ब्लेड एक साथ सटाकर उस पर दो अत्यंत पास-पास महीन खरोंच (S₁, S₂) खींचें और लेज़र से दीवार पर प्रोजेक्ट करें।', rule: 'अँधेरे कमरे में दीवार पर यंग के प्रयोग जैसी बराबर दूरी की चमकीली-काली डॉट्स (β = λD/d) की स्पष्ट पंक्ति दिखेगी!', chal: 'दीवार से दूरी D दोगुनी करके स्केल से नापें कि फ्रिंज चौड़ाई β भी ठीक दोगुनी हुई या नहीं (+2⭐)!' }
    ],
    'class12_ch11_dualnature_v1': [
      { ico: '🔴', title: '1. लाल बनाम बैंगनी LED + ग्लो-इन-द-डार्क स्टीकर (Live Threshold Frequency Demo!)', mat: '1 चमकने वाला (Glow-in-the-dark) रेडियम स्टीकर, 1 लाल लेज़र/LED टॉर्च और 1 बैंगनी/UV नोट-चेकर टॉर्च', steps: 'अँधेरे में पहले चमकदार लाल लेज़र स्टीकर पर 10 सेकंड मारें — स्टीकर बिल्कुल नहीं चमकेगा! अब हल्की-सी बैंगनी/UV लाइट 1 सेकंड मारें — स्टीकर तुरंत तेज़ हरा चमक उठेगा!', rule: 'लाल फोटॉन की ऊर्जा (hν ≈ 1.9 eV) उत्तेजन देहली से कम है, चाहे तीव्रता कितनी भी हो; जबकि बैंगनी/UV फोटॉन (3.1+ eV) तुरंत इलेक्ट्रॉन को उत्तेजित कर देता है — ठीक प्रकाश-विद्युत देहली आवृत्ति जैसा!', chal: 'क्लास से पूछें: अगर 100 लाल लेज़र एक साथ मारें तो क्या स्टीकर चमकेगा? सही कारण बताने पर +1⭐!' },
      { ico: '☀️', title: '2. पॉकेट कैलकुलेटर सोलर सेल + रंगीन सेलोफेन पेपर टेस्ट (Photoelectric Current Lab)', mat: '1 पुराना सोलर पॉकेट कैलकुलेटर, लाल व नीला पारदर्शी सेलोफेन पेपर, मोबाइल फ़्लैशलाइट', steps: 'कैलकुलेटर के सोलर पैनल पर टॉर्च की दूरी बढ़ाकर/घटाकर अंकों की चमक देखें, फिर उस पर पहले नीला और फिर लाल सेलोफेन ढँककर तुलना करें।', rule: 'सोलर सेल में प्रकाश की तीव्रता (दूरी कम करने पर) सीधे प्रकाश-विद्युत धारा बढ़ाती है; सिलिकॉन बैंडगैप (~1.1 eV) के कारण दृश्य व नीले फोटॉन अधिक प्रभावी धारा देते हैं।', chal: 'सोलर पैनल को आधा अँगूठे से ढँकने पर धारा आधी क्यों हो जाती है? सही उत्तर पर +1⭐!' },
      { ico: '🚨', title: '3. मोबाइल फ़्लैशलाइट + LDR/ऑटो-ब्राइटनेस सेंसर से देसी Burglar Alarm', mat: 'स्मार्टफोन का ऑटो-ब्राइटनेस सेंसर (या ₹10 का LDR + LED + 9V बैटरी)', steps: 'क्लासरूम में फ़ोन के ऊपर लगे लाइट सेंसर पर हाथ रखकर/हटाकर स्क्रीन ब्राइटनेस में तुरंत बदलाव दिखाएँ या LDR-LED सर्किट के बीच पेन लाकर अलार्म/LED ट्रिगर करें।', rule: 'यही फोटोसेल (Electric Eye) का असली सिद्धांत है — प्रकाश किरण टूटते ही प्रकाश-विद्युत धारा बंद होती है और रिले तुरंत अलार्म बजा देता है!', chal: 'मॉल के ऑटोमेटिक दरवाज़े और स्ट्रीट लाइट में फोटोसेल कैसे काम करता है — 30 सेकंड में समझाने पर +2⭐!' },
      { ico: '🪢', title: '4. रस्सी के गोले से 3D बोर अप्रगामी तरंग (2πr = nλ Human Ring Challenge!)', mat: '1 लंबी रंगीन रस्सी (या 6 छात्रों का गोल घेरा हाथ पकड़कर)', steps: '6 छात्रों को गोले में खड़ा करें और उनसे एक साथ लहर (ऊपर-नीचे हाथ) बनाकर n = 3 या n = 4 पूर्ण तरंगें पूरी करने को कहें; फिर n = 3.5 बनाने की कोशिश करें — शुरू और अंत का हाथ कभी नहीं मिलेगा!', rule: 'ठीक इसी कारण बोर की कक्षा में केवल पूर्णांक n = 1, 2, 3... (2πr = nλ) ही स्थायी रहते हैं; भिन्नात्मक तरंग स्वयं को नष्ट (Destructive) कर देती है!', chal: 'सबसे कम समय में n = 3 पूर्ण स्थायी तरंग बनाकर दिखाने वाली टीम को +2⭐!' },
      { ico: '🏏', title: '5. क्रिकेट बॉल बनाम इलेक्ट्रॉन λ कैलकुलेशन रेस (Macro vs Micro Reality Check)', mat: 'ब्लैकबोर्ड/स्मार्टबोर्ड, चॉक या पेन', steps: 'एक टीम को 0.15 kg की 30 m/s से उड़ती क्रिकेट गेंद की दे-ब्रॉगली λ निकालने को कहें और दूसरी टीम को 100 V के इलेक्ट्रॉन की λ (12.27/√100 Å) निकालने को कहें।', rule: 'क्रिकेट गेंद की λ ≈ 1.47×10⁻³⁴ m (परमाणु नाभिक से भी 10¹⁹ गुना छोटी — अदृश्य!), जबकि इलेक्ट्रॉन की λ = 1.227 Å (क्रिस्टल परमाणु दूरी के ठीक बराबर — स्पष्ट विवर्तन!)।', chal: 'सबसे तेज़ सही घात (10⁻³⁴ m बनाम 1.227 Å) निकालने वाले 2 छात्रों को +1⭐!' }
    ],
    'class12_ch12_atoms_v1': [
      { ico: '🎱', title: '1. कंचे और चुंबक से क्लासरूम रदरफोर्ड α-प्रकीर्णन (Live 180° Bounce!)', mat: '1 मजबूत डिस्क चुंबक (टेबल के बीच टेप से चिपकाएँ — +Ze नाभिक), 5–6 छोटे चुंबकीय छर्रे या प्रतिकर्षी चुंबक (α-कण) और स्केल', steps: 'टेबल के किनारे से अलग-अलग लंबवत दूरी (संघट्ट प्राचल b) पर प्रतिकर्षी चुंबक को लुढ़काएँ। दूर वाले सीधे निकल जाएँगे, पास वाले मुड़ेंगे, और ठीक b = 0 पर छोड़ा गया चुंबक बिना छुए ही 180° वापस लौट आएगा!', concept: 'कूलॉम प्रतिकर्षण, संघट्ट प्राचल (b) तथा निकटतम पहुँच दूरी (r₀) का जीवंत 3D प्रदर्शन!', challenge: 'क्लास से अनुमान लगवाएँ कि कितने प्रयासों में से कितनी बार 180° सीधी वापसी होती है (+2⭐)!' },
      { ico: '🌈', title: '2. पुरानी CD + ट्यूबलाइट/बल्ब स्पेक्ट्रोस्कोप (Continuous vs Line Spectrum!)', mat: '1 पुरानी खाली CD/DVD, काला चार्ट पेपर और स्कूल की CFL/ट्यूबलाइट बनाम सामान्य बल्ब या धूप', steps: 'CD की चमकदार सतह पर पहले सूर्य/सामान्य बल्ब का प्रकाश देखें — पूरा सतत इंद्रधनुष (Continuous Spectrum) दिखेगा। अब ठीक उसी CD में CFL ट्यूबलाइट या मर्करी स्ट्रीट-लैम्प देखें — अलग-अलग स्पष्ट रंगीन रेखाएँ (Discrete Line Spectrum) दिखाई देंगी!', concept: 'गैस के परमाणुओं में ऊर्जा स्तर क्वांटित (Quantized) होते हैं, इसलिए विविक्त रेखा स्पेक्ट्रम मिलता है!', challenge: 'छात्रों से CFL की सबसे चमकीली हरी व नीली रेखाएँ गिनवाएँ (+2⭐)!' },
      { ico: '🪢', title: '3. रस्सी/स्लिंकी से 2πr = nλ बोर अप्रगामी तरंग (Standing Wave Ring!)', mat: '1 लचीली रस्सी या 2 मीटर प्लास्टिक स्प्रिंग (Slinky)', steps: 'दो छात्र स्लिंकी को हिलाकर पहले 1 लूप (n=1), फिर तेज हिलाकर 2 लूप (n=2), 3 लूप (n=3) बनाएँ। अब बीच की अनियमित चाल (n=2.5) पर हिलाएँ — तरंग तुरंत टूटकर बैठ जाएगी!', concept: 'ठीक यही दे-ब्रॉगली की शर्त (2πr = nλ ⇒ mvr = nh/2π) है: केवल पूर्णांक n कक्षाएँ ही स्थायी होती हैं!', challenge: 'जो जोड़ी सबसे साफ n = 4 अप्रगामी तरंग बना दे, उसे +2⭐!' },
      { ico: '🪜', title: '4. क्लासरूम "एनर्जी-लेवल जंप" गेम (Lyman–Balmer–Paschen!)', mat: 'क्लासरूम के फर्श पर चॉक से 5 समांतर रेखाएँ (n=1 से n=5, अंतर घटते हुए: 10.2, 1.9, 0.66, 0.31 के अनुपात में!)', steps: 'एक छात्र को "इलेक्ट्रॉन" बनाकर n=4 रेखा पर खड़ा करें। जब सर बोलें "Lyman-β!" तो वह n=3→1 कूदे, "Balmer Hα!" पर n=3→2 कूदे, और हर छलांग पर फोटॉन कार्ड (UV / लाल / IR) दिखाए!', concept: 'ऊर्जा स्तरों के बीच की दूरी ऊपर जाते ही तेजी से घटती है और श्रेणी केवल अंतिम कक्षा n₁ से तय होती है!', challenge: 'बिना गलती लगातार 5 संक्रमण सही कूदने वाले छात्र को "Quantum Champion +3⭐"!' },
      { ico: '🏟️', title: '5. परमाणु का 99.9999999999999% खालीपन (Cricket Stadium Analogy!)', mat: '1 छोटी राई का दाना (1 mm नाभिक) और स्कूल का खेल मैदान (100 m परमाणु)', steps: 'मैदान के ठीक बीच में एक राई का दाना रखें और समझाएँ कि यदि यह सोने का नाभिक (10⁻¹⁵ m) है, तो सबसे बाहरी इलेक्ट्रॉन पूरे 100 मीटर दूर बाउंड्री पर घूम रहा है — बीच की पूरी जगह खाली है!', concept: 'रदरफोर्ड प्रयोग में 99.86% α-कण बिना टकराए सीधे पार क्यों हो गए, यह बात बच्चे जीवन भर नहीं भूलेंगे!', challenge: 'परमाणु और नाभिक के आयतन का अनुपात (10¹⁵ गुना!) बोर्ड पर सिद्ध करने वाले को +2⭐!' }
    ],
    'class12_ch13_nuclei_v1': [
      { ico: '🪙', title: '1. 100 सिक्कों से लाइव रेडियोधर्मी अर्ध-आयु प्रयोग (Coin-Flip Half-Life Lab!)', mat: 'कक्षा के 40–100 छात्रों के पास 1–1 सिक्का (या 64 कागज़ की पर्चियाँ जिनके एक तरफ़ X लिखा हो)', steps: 'सभी छात्र खड़े हो जाएँ (N₀ = 100%)। सर की 1 ताली (1 अर्ध-आयु T₁/₂) पर हर छात्र सिक्का उछाले — जिनका "Tail" आए वे "क्षयित नाभिक" बनकर बैठ जाएँ! 2री, 3री, 4थी ताली पर खड़े छात्रों की संख्या गिनकर बोर्ड पर घातीय क्षय वक्र N = N₀(1/2)ⁿ बनाएँ!', concept: 'कोई एक सिक्का कब गिरेगा यह अनिश्चित है, पर बड़ी संख्या में हर चक्र में ठीक 50% क्षय होते हैं — यही रेडियोधर्मिता का सांख्यिकीय नियम है!', challenge: 'लगातार 5 उछाल तक बिना क्षय हुए खड़े रहने वाले "Super-Stable Isotope" छात्र को +2⭐!' },
      { ico: '🧱', title: '2. माचिस-डिब्बी डोमिनो श्रृंखला अभिक्रिया व Cd नियंत्रक छड़ डेमो (Chain Reaction!)', mat: '25–30 माचिस की डिब्बियाँ (²³⁵U नाभिक), 1 प्लास्टिक स्केल (कैडमियम नियंत्रक छड़)', steps: 'डिब्बियों को त्रिभुज (1 → 2 → 4 → 8) में खड़ा करें। पहली डिब्बी गिराने पर 1 सेकंड में पूरी श्रृंखला गिर जाएगी (अनियंत्रित k > 1)! अब बीच में स्केल (Cd छड़) अड़ाकर फिर गिराएँ — आगे की श्रृंखला तुरंत रुक जाएगी (नियंत्रित रिएक्टर)!', concept: 'बच्चे अपनी आँखों से देखते हैं कि 1 न्यूट्रॉन से 3 न्यूट्रॉन कैसे विस्फोटक श्रृंखला बनाते हैं और कैडमियम छड़ें कैसे k = 1 नियंत्रित करती हैं।', challenge: 'सबसे सटीक 4-पीढ़ी त्रिभुज सजाकर k = 1 समझाने वाली टीम को +2⭐!' },
      { ico: '⚖️', title: '3. कंचे और मिट्टी की गेंद से नियत नाभिकीय घनत्व व R ∝ A¹/³ प्रमाण', mat: 'समान आकार के 8 तथा 27 कंचे या क्ले बॉल्स (न्यूक्लियॉन) और एक धागा/स्केल', steps: 'पहले 1 कंचे का व्यास मापें (R₀)। अब 8 कंचों को मिलाकर एक गोला बनाएँ (व्यास ठीक 2× होगा क्योंकि 8¹/³ = 2!) और 27 कंचों से गोला बनाएँ (व्यास 3× होगा क्योंकि 27¹/³ = 3!) — जबकि प्रति इकाई आयतन में कंचों का घनापन (घनत्व) बिल्कुल समान रहेगा!', concept: 'चूँकि आयतन और द्रव्यमान दोनों A के साथ समान अनुपात में बढ़ते हैं, घनत्व ρ हमेशा नियत (1 : 1) रहता है।', challenge: '64 और 125 न्यूक्लियॉन की त्रिज्या का अनुपात 5 सेकंड में बताने वाले छात्र को +1⭐!' },
      { ico: '🧲', title: '4. चुंबक प्रतिकर्षण प्राचीर से नाभिकीय संलयन (10⁷ K क्यों आवश्यक?)', mat: 'दो समान ध्रुव (N–N) वाले मजबूत डिस्क चुंबक और थोड़ा-सा डबल-साइडेड टेप (प्रबल नाभिकीय बल!)', steps: 'टेबल पर दोनों चुंबकों के N-ध्रुव सामने रखकर धीरे से धकेलें — वे दूर भागेंगे (कूलॉम प्रतिकर्षण)! अब दोनों के बीच टेप लगाकर बहुत तेज़ी (उच्च गतिज ऊर्जा = 10⁷ K!) से टकराएँ — पास आते ही टेप (अल्प-परास नाभिकीय बल) उन्हें चिपकाकर जोड़ देगा!', concept: 'संलयन के लिए करोड़ों केल्विन ताप इसलिए चाहिए ताकि धनावेशित नाभिक कूलॉम प्राचीर पार कर ~2 fm की नाभिकीय बल सीमा में प्रवेश कर सकें।', challenge: 'सूर्य के p–p चक्र का समीकरण व 26.7 MeV बोर्ड पर बिना देखे लिखने वाले को +2⭐!' },
      { ico: '🃏', title: '5. "समस्थानिक–समभारिक–समन्यूट्रॉनिक" 60-सेकंड फ़्लैशकार्ड रेस', mat: 'कागज़ के 12 कार्ड जिन पर ¹H, ²H, ³H, ³He, ⁴He, ¹²C, ¹⁴C, ¹⁴N, ¹⁶O, ⁴⁰Ar, ⁴⁰Ca, ²³⁵U लिखा हो', steps: 'कक्षा को 3 टीमों (Isotopes, Isobars, Isotones) में बाँटें। 60 सेकंड में हर टीम को बोर्ड पर चिपके कार्ड्स में से अपनी श्रेणी की अधिकतम सही जोड़ियाँ चुनकर Z, A और N = A−Z सिद्ध करना है!', concept: 'तीनों परिभाषाओं का भ्रम हमेशा के लिए समाप्त होता है और विद्यार्थी मिरर नाभिक भी तुरंत पहचानने लगते हैं।', challenge: '100% सटीक जोड़ी बनाने वाली विजेता टीम के सभी सदस्यों को +2⭐!' }
    ],
    'class12_ch14_semiconductors_v1': [
      { ico: '💡', title: '1. 9V बैटरी + लाल LED से अग्र व पश्च बायस का लाइव 10-सेकंड जादू!', mat: 'एक 9V बैटरी (या 3V कॉइन सेल CR2032), 1 लाल/नीली LED और 330 Ω प्रतिरोधक', steps: 'LED के लंबे पैर (p-सिरा / एनोड) को बैटरी के (+) व छोटे पैर (n-सिरा / कैथोड) को (−) से लगाएँ — LED चमक उठेगी (अग्र बायस)! अब बस LED को उल्टा पलटकर लगाएँ — बिल्कुल नहीं जलेगी (पश्च बायस = खुला स्विच)!', concept: 'p-n संधि डायोड का एकदिशीय चालन (Unidirectional Conduction) जो दिष्टकारी (Rectifier) का मूल सिद्धांत है!', challenge: 'नीली LED (3 V) और लाल LED (1.8 V) में किसका बैंड अंतराल E_g बड़ा है, तुरंत बताने वाले को +1⭐!' },
      { ico: '🔌', title: '2. खराब मोबाइल चार्जर खोलकर लाइव "पूर्ण-तरंग दिष्टकारी + संधारित्र फ़िल्टर" दर्शन', mat: 'कोई पुराना खराब 5V मोबाइल चार्जर (बिजली से बिल्कुल डिस्कनेक्ट!) और स्क्रूड्राइवर', steps: 'चार्जर का प्लास्टिक कवर खोलकर कक्षा को अंदर मौजूद छोटा स्टेप-डाउन ट्रांसफ़ॉर्मर, 4 काले ब्रिज डायोड (Rectifier) और बड़ा बेलनाकार इलेक्ट्रोलाइटिक संधारित्र (Capacitor Filter) दिखाएँ!', concept: 'छात्र किताब के Full-Wave Rectifier + Filter आरेख को अपने रोज़ के मोबाइल चार्जर में असलियत में देखते हैं!', challenge: 'चार्जर के बोर्ड पर चारों डायोड व फ़िल्टर कैपेसिटर सही पहचानने वाली टीम को +2⭐!' },
      { ico: '🪑', title: '3. "कुर्सी-खेल (Musical Chair)" से कोटर (Hole) की गति का जीवंत मॉडल!', mat: 'कक्षा की एक पंक्ति में 6 कुर्सियाँ और 5 छात्र (1 कुर्सी खाली = कोटर h⁺!)', steps: 'बाएँ से पहली कुर्सी खाली रखें। अब छात्र #2 बाएँ खिसककर कुर्सी #1 पर बैठे, फिर #3 → #2, फिर #4 → #3, फिर #5 → #4! कक्षा से पूछें: "छात्र किधर गए?" (बाएँ — इलेक्ट्रॉन प्रवाह!) और "खाली कुर्सी (कोटर) किधर गई?" (दाएँ — विपरीत दिशा में + आवेश प्रवाह!)', concept: 'कोटर वास्तव में कोई नया कण नहीं बल्कि संयोजी बंध के इलेक्ट्रॉनों के विपरीत खिसकने से चलने वाली धनावेशित रिक्तिका है!', challenge: 'विद्युत क्षेत्र E की दिशा में कोटर व इलेक्ट्रॉन की गति सही समझाने वाले को +2⭐!' },
      { ico: '🔦', title: '4. दो स्विच + टॉर्च बल्ब से लाइव "AND गेट" बनाम "OR गेट" मॉडल', mat: '1 छोटी बैटरी, 1 टॉर्च बल्ब और 2 साधारण स्विच (या 2 सेफ्टी पिन स्विच)', steps: 'पहले दोनों स्विचों को श्रेणीक्रम (Series) में जोड़ें — जब A=1 और B=1 दोनों बंद होंगे तभी बल्ब जलेगा (AND गेट)! फिर दोनों को समांतरक्रम (Parallel) में जोड़ें — कोई एक भी बंद हो तो बल्ब जल जाएगा (OR गेट)!', concept: 'बूलियन बीजगणित (A·B बनाम A+B) और सत्यता सारणी को छात्र हाथ से स्विच दबाकर सिद्ध करते हैं!', challenge: 'बल्ब के समांतर स्विच लगाकर NOT गेट का मॉडल सोचकर बताने वाले छात्र को +3⭐!' },
      { ico: '☀️', title: '5. सोलर कैलकुलेटर पर उँगली रखकर लाइव "शून्य बायस सौर सेल" परीक्षण', mat: 'स्कूल/घर का छोटा Solar-Powered कैलकुलेटर और मोबाइल की टॉर्च लाइट', steps: 'कैलकुलेटर ऑन करें और उसके ऊपरी छोटे सोलर पैनल पर उँगली रखकर प्रकाश 0%, 50% व 100% करें — स्क्रीन के अंक धीरे-धीरे धुँधले होकर गायब हो जाएँगे और टॉर्च डालते ही चमक उठेंगे!', concept: 'बिना किसी बैटरी (शून्य बायस) के सूर्य/टॉर्च फोटॉन (hν > E_g) सीधे विद्युत धारा उत्पन्न करते हैं!', challenge: 'सौर सेल का I–V ग्राफ चतुर्थ चतुर्थांश में ही क्यों होता है, सटीक उत्तर देने वाले को +2⭐!' }
    ]
  };
  function getDefaultActivitiesForPage() {
    if (CHAPTER_ACTIVITIES_LIB[PAGE_ID]) return CHAPTER_ACTIVITIES_LIB[PAGE_ID];
    const ch = detectChapterName();
    return [
      { ico: '🔬', title: `1. दैनिक जीवन में "${ch}" का अवलोकन`, mat: 'कॉपी, पेन, घर/कक्षा की सामान्य वस्तुएँ', steps: 'इस अध्याय के 3 सिद्धांतों को अपने घर या स्कूल के परिवेश में पहचानें और उदाहरण लिखें।', rule: 'भौतिकी के नियम हर जगह समान रूप से कार्य करते हैं।', chal: 'सबसे अनोखा वास्तविक उदाहरण खोजने वाले को +1⭐!' },
      { ico: '🎯', title: '2. 60-सेकंड कांसेप्ट रिले (Team Challenge)', mat: 'फ्लैश कार्ड / प्रश्न सूची + Class Timer', steps: 'कक्षा को 2 टीमों में बाँटें; प्रत्येक टीम 1 मिनट में मुख्य सूत्र व परिभाषा बताए।', rule: 'सक्रिय चर्चा व पुनरावृत्ति से दीर्घकालिक स्मृति मजबूत होती है।', chal: 'विजेता टीम के उत्तरदाताओं को Live Star Drawer से स्टार दें!' },
      { ico: '📐', title: '3. चार्ट / मॉडल स्केच गतिविधि', mat: 'ड्राइंग शीट, रंगीन पेंसिल, स्केल', steps: 'अध्याय के किसी एक मुख्य चित्र या नियम को साफ-सुथरे पोस्टर के रूप में बनाएं।', rule: 'दृश्य चित्रण (Visual Diagram) से जटिल अवधारणाएँ सरल हो जाती हैं।', chal: 'बेहतरीन 3 चित्रों को 📷 से खींचकर Teacher\'s Corner में सेव करें!' }
    ];
  }
  function getCustomActivities() { return safeParse('sc_acts_' + PAGE_ID, []); }
  function saveCustomActivities(arr) {
    localStorage.setItem('sc_acts_' + PAGE_ID, JSON.stringify(arr));
    SmartDB.syncContent(PAGE_ID, 'custom_activities', arr);
  }
  function getTeacherCornerStore() { return safeParse('sc_tcorner_' + PAGE_ID, { notes: '', reminder: '', links: [], photos: [] }); }
  function saveTeacherCornerStore(st) {
    localStorage.setItem('sc_tcorner_' + PAGE_ID, JSON.stringify(st));
    SmartDB.syncContent(PAGE_ID, 'teacher_corner', st);
  }

  window._activeExtraTab = null;
  window.switchChapterExtraTab = function (which) {
    if (which === 'teachers' && !SmartDB.isAdmin()) { openTeacherModal(); return; }
    window._activeExtraTab = which;
    document.querySelectorAll('main > .slide').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('#slidePills .sp').forEach(p => p.classList.remove('active'));
    const actPane = document.getElementById('pane_ch_activities');
    const tcPane = document.getElementById('pane_ch_teachers');
    if (actPane) actPane.classList.toggle('active', which === 'activities');
    if (tcPane) tcPane.classList.toggle('active', which === 'teachers');
    const bAct = document.getElementById('pill_ch_act');
    const bTc = document.getElementById('pill_ch_tc');
    if (bAct) bAct.classList.toggle('active', which === 'activities');
    if (bTc) bTc.classList.toggle('active', which === 'teachers');
    if (which === 'activities') renderChapterActivitiesTab();
    if (which === 'teachers') renderTeacherCornerTab();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  function injectChapterExtraTabs() {
    if (!IS_CHAPTER) return;
    const mainEl = document.querySelector('main');
    const pillsWrap = document.getElementById('slidePills');
    if (!mainEl || !pillsWrap || document.getElementById('pane_ch_activities')) return;

    const actSec = document.createElement('section');
    actSec.className = 'chapter-extra-pane';
    actSec.id = 'pane_ch_activities';
    actSec.innerHTML = `
      <div class="slide-header">
        <div class="slide-heading">
          <h2>🧪 Creative Classroom Activities &amp; Experiments</h2>
          <div class="en-sub">Hands-on Low-Cost Activities • Concept Secrets • Class Challenges</div>
        </div>
        <div class="header-right-tools">
          <button type="button" class="sbtn amber admin-only" onclick="addCustomActivityPrompt()">➕ नई एक्टिविटी जोड़ें</button>
          <button type="button" class="sbtn" onclick="goSlide(0)">◀ स्लाइड्स पर लौटें</button>
        </div>
      </div>
      <div class="slide-body" id="chActivitiesBody"></div>`;

    const tcSec = document.createElement('section');
    tcSec.className = 'chapter-extra-pane';
    tcSec.id = 'pane_ch_teachers';
    tcSec.innerHTML = `
      <div class="slide-header">
        <div class="slide-heading">
          <h2>🔐 Teacher's Corner (Admin Only)</h2>
          <div class="en-sub">Private Teaching Notes • Camera Photo Capture • Reference Links • Lesson Reminder</div>
        </div>
        <div class="header-right-tools">
          <button type="button" class="sbtn" onclick="goSlide(0)">◀ स्लाइड्स पर लौटें</button>
        </div>
      </div>
      <div class="slide-body" id="chTeachersBody"></div>`;

    mainEl.appendChild(actSec);
    mainEl.appendChild(tcSec);

    // Extra tab pills are rendered inside buildPills() so they persist across slide changes.

    const origGoSlide = window.goSlide;
    window.goSlide = function (idx) {
      window._activeExtraTab = null;
      document.querySelectorAll('.chapter-extra-pane').forEach(p => p.classList.remove('active'));
      const bAct = document.getElementById('pill_ch_act'); if (bAct) bAct.classList.remove('active');
      const bTc = document.getElementById('pill_ch_tc'); if (bTc) bTc.classList.remove('active');
      origGoSlide(idx);
    };
  }

  function renderChapterActivitiesTab() {
    const body = document.getElementById('chActivitiesBody'); if (!body) return;
    const base = getDefaultActivitiesForPage();
    const custom = getCustomActivities();
    const all = base.map(x => ({ ...x, _custom: false })).concat(custom.map((x, i) => ({ ...x, _custom: true, _idx: i })));
    body.innerHTML = `<div class="act-grid">${all.map(a => `
      <div class="act-card">
        <div style="display:flex;justify-content:space-between;align-items:start;gap:6px;">
          <h3>${a.ico || '🧪'} ${a.title}</h3>
          ${a._custom ? `<button type="button" class="en-pill-btn admin-only" style="border-color:var(--coral);color:var(--coral);" onclick="deleteCustomActivity(${a._idx})">🗑️</button>` : ''}
        </div>
        <div class="act-meta"><strong>🧺 सामग्री:</strong> ${a.mat}</div>
        <div class="act-meta"><strong>🛠️ कैसे कराएँ:</strong> ${a.steps}</div>
        <div class="act-meta"><strong>💡 फिजिक्स का राज़:</strong> ${a.rule}</div>
        <div class="act-challenge"><strong>🏆 क्लास चैलेंज:</strong> ${a.chal}</div>
      </div>`).join('')}</div>`;
  }
  window.addCustomActivityPrompt = function () {
    if (!SmartDB.isAdmin()) return openTeacherModal();
    const title = prompt('गतिविधि का नाम लिखें:'); if (!title) return;
    const mat = prompt('आवश्यक सामग्री:', 'सामान्य कक्षा/घर की वस्तुएँ') || '';
    const steps = prompt('कैसे कराएँ (संक्षेप में):', '') || '';
    const rule = prompt('फिजिक्स का सिद्धांत/नियम:', '') || '';
    const chal = prompt('क्लास चैलेंज:', '+1⭐ विजेता को') || '';
    const arr = getCustomActivities();
    arr.push({ ico: '✨', title: title.trim(), mat, steps, rule, chal });
    saveCustomActivities(arr);
    renderChapterActivitiesTab();
  };
  window.deleteCustomActivity = function (idx) {
    if (!confirm('क्या इस कस्टम गतिविधि को हटाना है?')) return;
    const arr = getCustomActivities();
    arr.splice(idx, 1);
    saveCustomActivities(arr);
    renderChapterActivitiesTab();
  };

  function renderTeacherCornerTab() {
    const body = document.getElementById('chTeachersBody'); if (!body) return;
    if (!SmartDB.isAdmin()) {
      body.innerHTML = `<div class="tc-lock-card">
        <div style="font-size:2.6rem;">🔐</div>
        <h3 style="color:var(--yellow);margin:8px 0;">केवल शिक्षक (Admin) के लिए सुरक्षित</h3>
        <p style="color:var(--muted);margin-bottom:14px;">प्राइवेट टीचिंग नोट्स, कैमरा फ़ोटो/डायग्राम व लिंक्स देखने के लिए Admin लॉगिन करें।</p>
        <button type="button" class="sbtn primary" onclick="openTeacherModal()">🔑 Admin Login</button>
      </div>`;
      return;
    }
    const st = getTeacherCornerStore();
    const linksHtml = (st.links || []).map((lk, i) => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;border-radius:9px;background:var(--sub-bg);border:1px solid var(--border);margin-bottom:6px;">
        <a href="${lk.url}" target="_blank" style="color:var(--cyan);font-weight:700;text-decoration:none;word-break:break-all;">🔗 ${lk.label || lk.url}</a>
        <button type="button" class="en-pill-btn" style="border-color:var(--coral);color:var(--coral);" onclick="removeTcLink(${i})">✕</button>
      </div>`).join('') || '<div style="font-size:0.82rem;color:var(--muted);">अभी कोई लिंक सेव नहीं है।</div>';

    const photosHtml = (st.photos || []).map((ph, i) => `
      <div style="display:inline-flex;flex-direction:column;align-items:center;gap:4px;background:var(--sub-bg);padding:6px;border-radius:10px;border:1px solid var(--border);">
        <img class="tc-photo-thumb" src="${ph.src}" alt="${ph.title || 'Photo'}" onclick="openLightbox({type:'img',src:'${ph.src}',title:'${(ph.title||'Teacher Photo').replace(/'/g,"\\'")}'})">
        <div style="display:flex;gap:4px;align-items:center;">
          <small style="font-size:0.7rem;color:var(--muted);">${(ph.title||'Photo').slice(0,12)}</small>
          <button type="button" class="en-pill-btn" style="border-color:var(--coral);color:var(--coral);padding:1px 5px;" onclick="removeTcPhoto(${i})">✕</button>
        </div>
      </div>`).join('') || '<div style="font-size:0.82rem;color:var(--muted);">कैमरा या गैलरी से फ़ोटो जोड़ें।</div>';

    body.innerHTML = `
      <div class="tv-grid">
        <div class="notes-col">
          <div class="box">
            <span class="box-tag">📝 प्राइवेट टीचिंग नोट्स व पॉइंट्स</span>
            <textarea id="tcNotesInp" class="m-textarea" style="min-height:110px;margin-top:6px;" placeholder="अपने पढ़ाने के खास पॉइंट्स, उदाहरण या बोर्ड टिप्स लिखें...">${st.notes || ''}</textarea>
            <div class="m-label" style="margin-top:8px;"><span>📌 अगला पीरियड / रिवीजन रिमाइंडर</span></div>
            <input id="tcRemInp" class="m-input" placeholder="उदा: कल सीढ़ी पावर एक्टिविटी करानी है..." value="${(st.reminder || '').replace(/"/g, '&quot;')}">
            <button type="button" class="sbtn success" onclick="saveTcNotesReminder()">💾 नोट्स व रिमाइंडर सेव करें</button>
          </div>
          <div class="box formula">
            <span class="box-tag">🔗 रेफरेंस लिंक्स (PhET / Video / Notes)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
              <input id="tcLinkTitle" class="m-input" style="flex:1;min-width:120px;margin-bottom:0;" placeholder="शीर्षक (उदा: PhET Lab)">
              <input id="tcLinkUrl" class="m-input" style="flex:2;min-width:170px;margin-bottom:0;" placeholder="https://...">
              <button type="button" class="sbtn primary" onclick="addTcLink()">+ Add</button>
            </div>
            <div style="margin-top:10px;">${linksHtml}</div>
          </div>
        </div>
        <div class="sim-card">
          <div class="sim-head">
            <span class="sim-title">📷 कैमरा फ़ोटो / डायग्राम / नोट्स</span>
            <div class="btn-row">
              <label class="sbtn primary" style="cursor:pointer;">📸 Camera<input type="file" accept="image/*" capture="environment" style="display:none" onchange="handleTcPhoto(this)"></label>
              <label class="sbtn" style="cursor:pointer;">🖼️ Gallery<input type="file" accept="image/*" multiple style="display:none" onchange="handleTcPhoto(this)"></label>
            </div>
          </div>
          <div id="tcPhotoStatus" style="font-size:0.8rem;color:var(--yellow);margin-bottom:8px;"></div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">${photosHtml}</div>
        </div>
      </div>`;
  }
  window.saveTcNotesReminder = function () {
    if (!SmartDB.isAdmin()) return openTeacherModal();
    const st = getTeacherCornerStore();
    st.notes = document.getElementById('tcNotesInp').value;
    st.reminder = document.getElementById('tcRemInp').value.trim();
    saveTeacherCornerStore(st);
    showShabashBanner('✅ Teacher\'s Corner Saved!', '');
  };
  window.addTcLink = function () {
    if (!SmartDB.isAdmin()) return openTeacherModal();
    const label = document.getElementById('tcLinkTitle').value.trim();
    const url = document.getElementById('tcLinkUrl').value.trim();
    if (!url) return alert('कृपया लिंक URL लिखें।');
    const st = getTeacherCornerStore();
    st.links = st.links || [];
    st.links.push({ label: label || url, url });
    saveTeacherCornerStore(st);
    renderTeacherCornerTab();
  };
  window.removeTcLink = function (i) {
    const st = getTeacherCornerStore();
    st.links.splice(i, 1);
    saveTeacherCornerStore(st);
    renderTeacherCornerTab();
  };
  window.handleTcPhoto = async function (inp) {
    if (!SmartDB.isAdmin()) return openTeacherModal();
    const files = Array.from(inp.files || []);
    const stEl = document.getElementById('tcPhotoStatus');
    for (const file of files) {
      if (stEl) stEl.textContent = '⏳ Compressing photo...';
      const dataUrl = await new Promise((res) => {
        const r = new FileReader();
        r.onload = (ev) => {
          const img = new Image();
          img.onload = () => {
            const maxW = 1100; let w = img.width, h = img.height;
            if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
            const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
            cv.getContext('2d').drawImage(img, 0, 0, w, h);
            res(cv.toDataURL('image/jpeg', 0.76));
          };
          img.src = ev.target.result;
        };
        r.readAsDataURL(file);
      });
      let finalSrc = dataUrl;
      if (SmartDB.getUrl() && navigator.onLine) {
        try {
          const fname = `TC_${PAGE_ID}_${Date.now()}.jpg`;
          const up = await SmartDB.postAuthorized({ action: 'uploadMedia', fileName: fname, mimeType: 'image/jpeg', base64Data: dataUrl.split(',')[1] });
          if (up && up.ok && up.url) finalSrc = up.url;
        } catch (e) {}
      }
      const tc = getTeacherCornerStore();
      tc.photos = tc.photos || [];
      tc.photos.push({ title: file.name || 'Snap', src: finalSrc });
      saveTeacherCornerStore(tc);
    }
    inp.value = '';
    renderTeacherCornerTab();
    showShabashBanner('✅ Teacher Photo Saved!', '');
  };
  window.removeTcPhoto = function (i) {
    const tc = getTeacherCornerStore();
    tc.photos.splice(i, 1);
    saveTeacherCornerStore(tc);
    renderTeacherCornerTab();
  };

  // Boot Phase 1 Pro Features
  injectPhase1ToolsUI();
  initSimFitButtons();
  injectChapterExtraTabs();
  if (IS_CHAPTER && typeof window.renderSlides === 'function') window.renderSlides();
  upgradePlainQaCards();
  attachSymbolPalettes();
  formatPhysicsMath(document.querySelector('main'));

  // Auto-register / upgrade Service Worker (sw.js v5 Network-First)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then(reg => {
        try { reg.update(); } catch (e) {}
      }).catch(() => {});
    });
  }

  // Jump directly to #slide=N if opened from Resume or Revision Pin!
  if (IS_CHAPTER && /^#slide=\d+$/.test(window.location.hash)) {
    const targetIdx = parseInt(window.location.hash.replace('#slide=', ''), 10);
    if (!isNaN(targetIdx)) setTimeout(() => goSlide(targetIdx), 80);
  }
})();
