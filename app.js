'use strict';

var STORE_LEGACY = 'mudarris.v1';
var STORE_PREFIX = 'mudarris.db.';
var AUTH_KEY = 'mudarris.auth';
var PKCE_KEY = 'mudarris.pkce';
var STORE = STORE_LEGACY;

var SUPABASE_URL = 'https://jnlfjjhbwmalinkqhhqs.supabase.co';
var SUPABASE_KEY = 'sb_publishable_9VGBgJVJrih3nIFyzG7ZTQ_P6hYhNg_';
var TABLES = ['groups', 'students', 'sessions', 'payments'];

var state = {
  db: { v: 1, groups: [], students: [], sessions: [], payments: [] },
  tomb: { groups: {}, students: {}, sessions: {}, payments: {} },
  snap: null,
  auth: null,
  authForm: { mode: 'login', email: '', error: '', busy: false, notice: '' },
  mode: '',
  sstate: null,
  sgroups: [],
  studentForm: { name: '', email: '', phone: '', guardian: '', grade: '', error: '', busy: false },
  studentAuth: { mode: 'signup', error: '', busy: false, notice: '' },
  editing: false,
  reqs: [],
  reqsAt: 0,
  studentAt: 0,
  month: '',
  sheet: null,
  sync: { state: 'idle', at: 0, msg: '' }
};

var I = {
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 6l6 6-6 6"/></svg>',
  chevL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6l-6 6 6 6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5.5v13M5.5 12h13"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 20v-1.6a3.9 3.9 0 0 0-3.9-3.9H7.4A3.9 3.9 0 0 0 3.5 18.4V20"/><circle cx="9.5" cy="8" r="3.6"/><path d="M20.5 20v-1.6a3.9 3.9 0 0 0-2.9-3.7M15.6 4.6a3.6 3.6 0 0 1 0 6.8"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.2V12a8 8 0 1 1-4.7-7.3"/><path d="M20.5 5.5L12 14l-2.6-2.6"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5h17v9.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 8.5V7a2 2 0 0 1 2-2h11"/><circle cx="16.5" cy="13.3" r="1.3"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 3.8h2.2l1.5 3.7-1.9 1.4a11 11 0 0 0 5 5l1.4-1.9 3.7 1.5v2.2a2.3 2.3 0 0 1-2.5 2.3A15.5 15.5 0 0 1 4.2 6.3 2.3 2.3 0 0 1 6.5 3.8z"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10.5M7.5 10.5L12 15l4.5-4.5"/><path d="M4.5 18.5h15"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15.5V5M7.5 9.5L12 5l4.5 4.5"/><path d="M4.5 18.5h15"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 12.2a2 2 0 0 0 2 1.8h5.4a2 2 0 0 0 2-1.8L17.5 7"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3.5v3.5M16 3.5v3.5"/></svg>'
};

function pad(n) { return n < 10 ? '0' + n : '' + n; }
function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function today() { return isoDate(new Date()); }
function monthKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
function shiftMonth(key, delta) {
  var p = key.split('-');
  return monthKey(new Date(Number(p[0]), Number(p[1]) - 1 + delta, 1));
}
function monthDate(key) {
  var p = key.split('-');
  return new Date(Number(p[0]), Number(p[1]) - 1, 1);
}
function dateOf(iso) {
  var p = String(iso).split('-');
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}
function fmtMonth(key) {
  return monthDate(key).toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' });
}
function fmtDate(iso) {
  return dateOf(iso).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });
}
function fmtDateShort(iso) {
  return dateOf(iso).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' });
}
function money(v) {
  var n = Math.round((Number(v) || 0) * 100) / 100;
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n) + ' ج.م';
}
function numText(v) {
  return new Intl.NumberFormat('en-US').format(Number(v) || 0);
}
function latinDigits(s) {
  return String(s == null ? '' : s)
    .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
    .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); });
}
function toNumber(s) {
  var v = parseFloat(latinDigits(s).replace(/[^0-9.]/g, ''));
  return isNaN(v) ? 0 : v;
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function uid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}
function initial(name) {
  var t = String(name || '').trim();
  return t ? t.charAt(0) : '؟';
}

var toastTimer = null;
function toast(text) {
  var el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.classList.remove('on'); }, 2200);
}

function load() {
  try {
    var raw = localStorage.getItem(STORE);
    if (raw) {
      var d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        state.db = {
          v: 1,
          groups: Array.isArray(d.groups) ? d.groups : [],
          students: Array.isArray(d.students) ? d.students : [],
          sessions: Array.isArray(d.sessions) ? d.sessions : [],
          payments: Array.isArray(d.payments) ? d.payments : []
        };
        if (d.mode === 'teacher' || d.mode === 'student') state.mode = d.mode;
        if (d.sstate && typeof d.sstate === 'object') state.sstate = d.sstate;
        if (d.studentAt) state.studentAt = d.studentAt;
        if (d.tomb && typeof d.tomb === 'object') {
          TABLES.forEach(function (t) {
            if (d.tomb[t] && typeof d.tomb[t] === 'object') state.tomb[t] = d.tomb[t];
          });
        }
      }
    }
  } catch (e) { }

  var now = new Date().toISOString();
  TABLES.forEach(function (t) {
    state.db[t].forEach(function (r) {
      if (!r.createdAt) r.createdAt = now;
      if (!r.updatedAt) r.updatedAt = r.createdAt;
    });
  });

  state.snap = snapshot();
}

function snapshot() {
  var s = {};
  TABLES.forEach(function (t) {
    s[t] = {};
    state.db[t].forEach(function (r) { s[t][r.id] = JSON.stringify(r); });
  });
  return s;
}

function writeStore() {
  try {
    localStorage.setItem(STORE, JSON.stringify({
      v: 1,
      groups: state.db.groups,
      students: state.db.students,
      sessions: state.db.sessions,
      payments: state.db.payments,
      tomb: state.tomb,
      mode: state.mode,
      sstate: state.sstate,
      studentAt: state.studentAt
    }));
  } catch (e) {
    toast('مساحة التخزين على الموبايل اتملّت');
  }
}

// أي تعديل بياخد وقت، والمحذوف بيتسجل في قائمة الحذف علشان يتمسح من السيرفر كمان
function persist() {
  var now = new Date().toISOString();
  var prev = state.snap || {};

  TABLES.forEach(function (t) {
    var before = prev[t] || {};
    var seen = {};
    state.db[t].forEach(function (r) {
      seen[r.id] = true;
      if (before[r.id] !== JSON.stringify(r)) {
        if (!r.createdAt) r.createdAt = now;
        r.updatedAt = now;
        delete state.tomb[t][r.id];
      }
    });
    Object.keys(before).forEach(function (id) {
      if (!seen[id]) state.tomb[t][id] = { row: toRow(t, JSON.parse(before[id])), at: now };
    });
  });

  state.snap = snapshot();
  writeStore();
  queueSync();
}

function group(id) {
  return state.db.groups.filter(function (g) { return g.id === id; })[0];
}
function student(id) {
  return state.db.students.filter(function (s) { return s.id === id; })[0];
}
function studentsOf(gid) {
  return state.db.students
    .filter(function (s) { return s.groupId === gid; })
    .sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });
}
function sessionOn(gid, date) {
  return state.db.sessions.filter(function (s) { return s.groupId === gid && s.date === date; })[0];
}
function sessionsToday() {
  return state.db.sessions.filter(function (s) { return s.date === today(); });
}
function paymentOf(sid, month) {
  return state.db.payments.filter(function (p) { return p.studentId === sid && p.month === month; })[0];
}
function paymentsOf(sid) {
  return state.db.payments
    .filter(function (p) { return p.studentId === sid; })
    .sort(function (a, b) { return a.month < b.month ? 1 : -1; });
}
function attendanceOf(sid) {
  var present = 0, absent = 0;
  state.db.sessions.forEach(function (s) {
    var r = s.records ? s.records[sid] : null;
    if (r === 'p') present++;
    else if (r === 'a') absent++;
  });
  return { present: present, absent: absent, total: present + absent };
}
function countSession(s) {
  var present = 0, absent = 0;
  Object.keys(s.records || {}).forEach(function (k) {
    if (s.records[k] === 'a') absent++;
    else present++;
  });
  return { present: present, absent: absent };
}
function groupPay(gid, month) {
  var g = group(gid);
  var fee = g ? Number(g.fee) || 0 : 0;
  var list = studentsOf(gid);
  var paid = 0, collected = 0;
  list.forEach(function (s) {
    var p = paymentOf(s.id, month);
    if (p) { paid++; collected += Number(p.amount) || 0; }
  });
  return { count: list.length, paid: paid, collected: collected, expected: fee * list.length };
}
function monthTotals(month) {
  var t = { expected: 0, collected: 0, paid: 0, students: 0 };
  state.db.groups.forEach(function (g) {
    var r = groupPay(g.id, month);
    t.expected += r.expected;
    t.collected += r.collected;
    t.paid += r.paid;
    t.students += r.count;
  });
  return t;
}
function absencesToday() {
  var out = [];
  sessionsToday().forEach(function (s) {
    var g = group(s.groupId);
    if (!g) return;
    Object.keys(s.records || {}).forEach(function (sid) {
      if (s.records[sid] !== 'a') return;
      var st = student(sid);
      if (st) out.push({ name: st.name, group: g.name });
    });
  });
  return out;
}

function parseHash() {
  var h = String(location.hash || '').replace(/^#\/?/, '');
  var p = h.split('/').filter(Boolean);
  if (p[0] === 'group' && p[1]) return { name: 'group', id: p[1] };
  if (p[0] === 'student' && p[1]) return { name: 'student', id: p[1] };
  if (p[0] === 'session' && p[1]) return { name: 'session', id: p[1] };
  if (p[0] === 'attendance') return { name: 'attendance' };
  if (p[0] === 'payments') return { name: 'payments', id: p[1] || null };
  if (p[0] === 'requests') return { name: 'requests' };
  if (p[0] === 'signup') return { name: 'signup' };
  if (p[0] === 'groups') return { name: 'groups' };
  return { name: 'home' };
}
function nav(hash) {
  if (location.hash === hash) draw();
  else location.hash = hash;
}

var lastSheetKey = '';
function draw() {
  var v = parseHash();
  var side = (v.name === 'home' || v.name === 'signup') ? 'student' : 'teacher';

  if (!state.auth) {
    document.getElementById('app').innerHTML = v.name === 'signup' ? viewStudentAuth()
      : (side === 'teacher' ? viewAuth() : viewStart());
    if (lastSheetKey !== '') {
      document.getElementById('sheet').innerHTML = '';
      lastSheetKey = '';
    }
    return;
  }

  if (state.mode === 'student') {
    document.getElementById('app').innerHTML = viewStudentSide();
    renderSheet();
    return;
  }

  if (state.mode === 'teacher') {
    if (side === 'student') { nav('#/groups'); return; }
    var html;
    if (v.name === 'group') html = viewGroup(v.id);
    else if (v.name === 'student') html = viewStudent(v.id);
    else if (v.name === 'session') html = viewSession(v.id);
    else if (v.name === 'attendance') html = viewAttendance();
    else if (v.name === 'payments') html = v.id ? viewGroupPayments(v.id) : viewPayments();
    else if (v.name === 'requests') html = viewRequests();
    else html = viewGroups();
    document.getElementById('app').innerHTML = html + tabbar(v.name);
    renderSheet();
    return;
  }

  document.getElementById('app').innerHTML = '<div class="topbar"><div class="grow"><h1>لحظة…</h1></div></div>';
  renderSheet();
}

function renderSheet() {
  var key = state.sheet ? JSON.stringify(state.sheet) : '';
  if (key !== lastSheetKey) {
    document.getElementById('sheet').innerHTML = state.sheet ? sheetHTML(state.sheet) : '';
    lastSheetKey = key;
  }
}

function openSheet(sheet) {
  state.sheet = sheet;
  if (history.state && history.state.sheet) history.replaceState({ sheet: 1 }, '', location.hash);
  else history.pushState({ sheet: 1 }, '', location.hash);
  draw();
  if (sheet.type === 'group' || sheet.type === 'student') {
    setTimeout(function () {
      var f = document.querySelector('#sheet input');
      if (f) f.focus();
    }, 80);
  }
}
function closeSheet() {
  if (!state.sheet) return;
  state.sheet = null;
  if (history.state && history.state.sheet) history.back();
  else draw();
}
function finishSheet(hash) {
  state.sheet = null;
  if (hash && hash !== location.hash) history.replaceState(null, '', hash);
  else history.replaceState(null, '', location.hash);
  draw();
}

function topbar(title, sub, backHash, actionAct, actionIcon, actionData) {
  var html = '<div class="topbar">';
  if (backHash) html += '<button class="icon-btn" data-act="nav" data-hash="' + backHash + '">' + I.back + '</button>';
  html += '<div class="grow"><h1>' + esc(title) + '</h1>' + (sub ? '<div class="sub">' + esc(sub) + '</div>' : '') + '</div>';
  if (actionAct) {
    html += '<button class="icon-btn" data-act="' + actionAct + '"' + (actionData || '') + '>' + (actionIcon || I.more) + '</button>';
  }
  return html + '</div>';
}

function tabbar(viewName) {
  var active = 'groups';
  if (viewName === 'attendance') active = 'attendance';
  if (viewName === 'payments') active = 'payments';
  if (viewName === 'requests') active = 'requests';

  var pend = (state.reqs || []).length;
  var items = [
    { key: 'groups', label: 'المجموعات', icon: I.users, hash: '#/groups' },
    { key: 'requests', label: pend ? 'طلبات ' + numText(pend) : 'الطلبات', icon: I.check, hash: '#/requests' },
    { key: 'attendance', label: 'الحضور', icon: I.cal, hash: '#/attendance' },
    { key: 'payments', label: 'المدفوعات', icon: I.wallet, hash: '#/payments' }
  ];
  var html = '<div class="tabbar">';
  items.forEach(function (it) {
    html += '<button class="' + (it.key === active ? 'on' : '') + '" data-act="nav" data-hash="' + it.hash + '">' +
      it.icon + '<span>' + it.label + '</span></button>';
  });
  return html + '</div>';
}

function statBlock(value, label, small) {
  return '<div class="hero-stat"><b class="' + (small ? 'sm' : '') + '">' + value + '</b><span>' + label + '</span></div>';
}
function miniBlock(value, label) {
  return '<div><b>' + value + '</b><span>' + label + '</span></div>';
}
function monthNav() {
  return '<div class="month-nav">' +
    '<button data-act="month" data-dir="-1">' + I.back + '</button>' +
    '<b>' + fmtMonth(state.month) + '</b>' +
    '<button data-act="month" data-dir="1">' + I.chevL + '</button>' +
    '</div>';
}
function emptyBox(icon, title, text, act, label, data) {
  return '<div class="empty"><div class="ico">' + icon + '</div><h3>' + title + '</h3><p>' + text + '</p>' +
    (act ? '<button class="btn primary" data-act="' + act + '"' + (data || '') + '>' + label + '</button>' : '') + '</div>';
}
function notFound() {
  return topbar('مش موجود', '', '#/groups') +
    emptyBox(I.users, 'الصفحة مش موجودة', 'يمكن الحاجة دي اتشالت.', 'nav', 'رجوع للمجموعات', ' data-hash="#/groups"');
}

function viewGroups() {
  var gs = state.db.groups.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });
  var abs = absencesToday().length;
  var totals = monthTotals(state.month);

  var html = topbar('دفتر المدرس', fmtDate(today()), null, 'sheet-settings', I.more);
  html += '<div id="syncbar">' + syncBarHTML() + '</div>';
  html += '<div class="hero"><div class="hero-stats">' +
    statBlock(numText(gs.length), 'مجموعة') +
    statBlock(numText(state.db.students.length), 'طالب') +
    statBlock(numText(abs), 'غياب النهاردة') +
    '</div><div class="hero-note"><span>اتحصل في ' + esc(fmtMonth(state.month)) + '</span><b>' + money(totals.collected) + '</b></div></div>';

  if (!gs.length) {
    html += emptyBox(I.users, 'ابدأ بأول مجموعة',
      'اعمل مجموعة، ضيف فيها الطلاب، وبعدها سجّل الحضور والمدفوعات في ثواني.',
      'sheet-group', 'إضافة مجموعة');
    return html;
  }

  html += '<div class="section-title">المجموعات <span>' + numText(gs.length) + '</span></div>';
  html += gs.map(function (g) {
    var n = studentsOf(g.id).length;
    var cap = Number(g.capacity) || 0;
    var full = cap > 0 && n >= cap;
    return '<button class="row-card" data-act="nav" data-hash="#/group/' + g.id + '">' +
      '<div class="avatar">' + esc(initial(g.name)) + '</div>' +
      '<div class="row-main"><div class="row-title">' + esc(g.name) + '</div>' +
      '<div class="row-sub">' + numText(n) + ' من ' + numText(cap) + ' · ' + money(g.fee) + ' في الشهر' +
      (g.grade ? ' · ' + esc(g.grade) : '') + '</div></div>' +
      (full ? '<span class="pill bad">ممتلئ</span>' : '') +
      '<span class="chev">' + I.chevL + '</span></button>';
  }).join('');

  html += '<button class="fab" data-act="sheet-group">' + I.plus + 'إضافة مجموعة</button>';
  return html;
}

function viewGroup(id) {
  var g = group(id);
  if (!g) return notFound();
  var list = studentsOf(id);
  var paid = groupPay(id, state.month);
  var todays = sessionOn(id, today());

  var cap = Number(g.capacity) || 0;
  var sub = numText(list.length) + ' من ' + numText(cap) + ' · ' + money(g.fee) + ' في الشهر' + (g.grade ? ' · ' + g.grade : '');
  var html = topbar(g.name, sub, '#/groups', 'sheet-group', I.more, ' data-id="' + g.id + '"');

  html += '<div class="actions">' +
    '<button class="action-card primary" data-act="start-session" data-id="' + g.id + '">' +
    '<span class="ico">' + I.check + '</span><b>' + (todays ? 'حصة النهاردة' : 'حصة جديدة') + '</b>' +
    '<small>' + (todays ? 'مفتوحة · كمّل الحضور' : 'تسجيل الحضور') + '</small></button>' +
    '<button class="action-card" data-act="nav" data-hash="#/payments/' + g.id + '">' +
    '<span class="ico">' + I.wallet + '</span><b>المدفوعات</b>' +
    '<small>' + numText(paid.paid) + ' من ' + numText(paid.count) + ' دفعوا</small></button>' +
    '</div>';

  html += '<div class="section-title">الطلاب <span>' + numText(list.length) + '</span></div>';

  if (!list.length) {
    html += '<div class="card" style="padding:20px;text-align:center;color:#6B7C79;font-size:14px">لسه مفيش طلاب في المجموعة دي</div>';
  } else {
    html += list.map(function (s) {
      var a = attendanceOf(s.id);
      return '<button class="row-card" data-act="nav" data-hash="#/student/' + s.id + '">' +
        '<div class="avatar">' + esc(initial(s.name)) + '</div>' +
        '<div class="row-main"><div class="row-title">' + esc(s.name) + '</div>' +
        '<div class="row-sub">' + (s.phone ? esc(s.phone) : 'من غير رقم') + '</div></div>' +
        (a.absent ? '<span class="pill bad">غاب ' + numText(a.absent) + '</span>' : '') +
        '<span class="chev">' + I.chevL + '</span></button>';
    }).join('');
  }

  html += '<button class="btn ghost block mt" data-act="sheet-student" data-group="' + g.id + '">' + I.plus + 'إضافة طالب</button>';
  return html;
}

function viewStudent(id) {
  var s = student(id);
  if (!s) return notFound();
  var g = group(s.groupId) || { name: '', fee: 0 };
  var a = attendanceOf(id);
  var pct = a.total ? Math.round(a.present * 100 / a.total) : 0;
  var pays = paymentsOf(id);

  var html = topbar(s.name, g.name, '#/group/' + s.groupId, 'sheet-student', I.more, ' data-id="' + s.id + '"');

  html += '<div class="card" style="padding:16px">' +
    '<div style="display:flex;align-items:center;gap:12px">' +
    '<div class="avatar" style="width:54px;height:54px;font-size:22px;border-radius:17px">' + esc(initial(s.name)) + '</div>' +
    '<div class="grow"><div class="row-title" style="font-size:17px">' + esc(s.name) + '</div>' +
    '<div class="row-sub">' + (s.phone ? esc(s.phone) : 'من غير رقم تليفون') + (s.grade ? ' · ' + esc(s.grade) : '') + '</div>' +
    (s.guardianPhone ? '<div class="row-sub" dir="ltr" style="text-align:right">ولي الأمر: ' + esc(s.guardianPhone) + '</div>' : '') + '</div>' +
    (s.phone ? '<a class="icon-btn" href="tel:' + esc(s.phone) + '">' + I.phone + '</a>' : '') +
    '</div>' +
    '<div class="stat-grid">' +
    '<div><b>' + numText(a.present) + '</b><span>حضر</span></div>' +
    '<div><b>' + numText(a.absent) + '</b><span>غاب</span></div>' +
    '<div><b>' + numText(pct) + '%</b><span>نسبة الحضور</span></div>' +
    '</div></div>';

  html += '<div class="section-title">حساب الطالب</div>';
  if (s.joinedAt || s.studentUserId) {
    html += '<div class="card" style="padding:14px 16px;display:flex;align-items:center;gap:10px">' +
      '<span class="pill ok">دخل التطبيق</span>' +
      '<div class="row-sub" style="margin:0">' + fmtDate(String(s.joinedAt || '').slice(0, 10)) + '</div></div>';
  } else {
    html += '<div class="card" style="padding:14px 16px">' +
      '<div class="row-sub" style="margin:0;white-space:normal">الطالب لسه مسجلش. لما يعمل حساب بجوجل ويبعت طلب انضمام، هيظهر هنا "دخل التطبيق".</div></div>';
  }

  var sess = state.db.sessions.filter(function (x) { return x.records && x.records[s.id]; })
    .sort(function (x, y) { return x.date < y.date ? 1 : -1; });

  html += '<div class="section-title">سجل الحضور <span>' + numText(sess.length) + ' حصة</span></div>';
  if (!sess.length) {
    html += '<div class="card" style="padding:16px;text-align:center;color:#6B7C79;font-size:14px">لسه محضرش ولا حصة</div>';
  } else {
    html += sess.slice(0, 30).map(function (x) {
      var ok = x.records[s.id] === 'p';
      return '<div class="hist"><div><div class="h-date">' + fmtDate(x.date) + '</div></div>' +
        '<span class="pill ' + (ok ? 'ok' : 'bad') + '">' + (ok ? 'حاضر' : 'غايب') + '</span></div>';
    }).join('');
  }

  html += '<div class="section-title">المدفوعات <span>' + numText(pays.length) + '</span></div>';
  if (!pays.length) {
    html += '<div class="card" style="padding:16px;text-align:center;color:#6B7C79;font-size:14px">لسه مدفعش حاجة</div>';
  } else {
    html += pays.map(function (p) {
      return '<div class="hist"><div><div class="h-date">' + fmtMonth(p.month) + '</div>' +
        '<div class="h-sub">' + fmtDateShort(p.date) + '</div></div>' +
        '<span class="pill ok">' + money(p.amount) + '</span></div>';
    }).join('');
  }

  return html;
}

function viewRequests() {
  var list = state.reqs || [];
  var html = topbar('طلبات الانضمام', list.length ? numText(list.length) + ' طلب مستني' : '', null, 'req-refresh', I.upload);

  if (!list.length) {
    html += emptyBox(I.check, 'مفيش طلبات جديدة',
      'لما طالب يبعت طلب انضمام لمجموعة، هيظهر هنا وتقدر تقبله أو ترفضه.',
      'req-refresh', 'تحديث');
    return html;
  }

  html += '<div class="section-title">مستني موافقتك <span>' + numText(list.length) + '</span></div>';
  html += list.map(function (r) {
    return '<div class="card" style="padding:16px;margin-bottom:10px">' +
      '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">' +
      '<div class="grow"><div class="row-title">' + esc(r.name || 'طالب') + '</div>' +
      '<div class="row-sub">' + esc(r.group || '') + (r.grade ? ' · ' + esc(r.grade) : '') + '</div>' +
      '<div class="row-sub" dir="ltr" style="text-align:right">' + esc(r.phone || '') + '</div>' +
      (r.guardian_phone ? '<div class="row-sub" dir="ltr" style="text-align:right">ولي الأمر: ' + esc(r.guardian_phone) + '</div>' : '') + '</div>' +
      '<div class="row-sub" style="margin:0">' + fmtDate(String(r.created_at || '').slice(0, 10)) + '</div></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px">' +
      '<button class="btn primary grow" data-act="req-accept" data-id="' + r.id + '">قبول</button>' +
      '<button class="btn ghost grow" data-act="req-decline" data-id="' + r.id + '">رفض</button>' +
      '</div></div>';
  }).join('');
  return html;
}

function viewAttendance() {
  var todays = sessionsToday();
  var html = topbar('الحضور', fmtDate(today()), null, null);

  if (!todays.length) {
    html += emptyBox(I.check, 'لسه مفيش حصص النهاردة',
      'اختار المجموعة وابدأ حصة، وكل الطلاب هيتحطوا حاضرين وتغيّر اللي غاب.',
      null, null);
    var gs = state.db.groups.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });
    if (gs.length) {
      html += '<div class="section-title">ابدأ حصة</div>';
      html += gs.map(function (g) {
        return '<button class="row-card" data-act="start-session" data-id="' + g.id + '">' +
          '<div class="avatar">' + esc(initial(g.name)) + '</div>' +
          '<div class="row-main"><div class="row-title">' + esc(g.name) + '</div>' +
          '<div class="row-sub">' + numText(studentsOf(g.id).length) + ' طالب</div></div>' +
          '<span class="pill mut">حصة جديدة</span></button>';
      }).join('');
    } else {
      html += '<button class="btn primary block" data-act="sheet-group">' + I.plus + 'إضافة مجموعة</button>';
    }
    return html;
  }

  html += '<div class="section-title">حصص النهاردة <span>' + numText(todays.length) + '</span></div>';
  html += todays.map(function (s) {
    var g = group(s.groupId);
    if (!g) return '';
    var c = countSession(s);
    return '<button class="row-card" data-act="nav" data-hash="#/session/' + s.id + '">' +
      '<div class="avatar">' + esc(initial(g.name)) + '</div>' +
      '<div class="row-main"><div class="row-title">' + esc(g.name) + '</div>' +
      '<div class="row-sub">حضر ' + numText(c.present) + ' · غاب ' + numText(c.absent) + '</div></div>' +
      '<span class="chev">' + I.chevL + '</span></button>';
  }).join('');

  var abs = absencesToday();
  html += '<div class="section-title">غياب النهاردة <span>' + numText(abs.length) + '</span></div>';
  if (!abs.length) {
    html += '<div class="card" style="padding:18px;text-align:center;color:#127A4B;font-size:14.5px;font-weight:600">مفيش غياب النهاردة</div>';
  } else {
    var byGroup = {};
    abs.forEach(function (a) { (byGroup[a.group] = byGroup[a.group] || []).push(a.name); });
    Object.keys(byGroup).forEach(function (gname) {
      html += '<div class="card" style="padding:14px;margin-bottom:10px">' +
        '<div class="row-title" style="margin-bottom:9px">' + esc(gname) + '</div>' +
        '<div class="chips">' + byGroup[gname].map(function (n) {
          return '<span class="pill bad">' + esc(n) + '</span>';
        }).join('') + '</div></div>';
    });
  }
  return html;
}

function viewPayments() {
  var t = monthTotals(state.month);
  var remain = Math.max(0, t.expected - t.collected);
  var html = topbar('المدفوعات', 'متابعة الاشتراك الشهري', null, null);
  html += monthNav();
  html += '<div class="hero"><div class="hero-stats">' +
    statBlock(money(t.collected), 'اتحصل', true) +
    statBlock(money(t.expected), 'المتوقع', true) +
    statBlock(money(remain), 'الباقي', true) +
    '</div><div class="hero-note"><span>دفعوا</span><b>' + numText(t.paid) + ' من ' + numText(t.students) + ' طالب</b></div></div>';

  if (!state.db.groups.length) {
    html += emptyBox(I.wallet, 'مفيش مجموعات',
      'ضيف مجموعة الأول علشان تتابع مدفوعاتها.', 'sheet-group', 'إضافة مجموعة');
    return html;
  }

  html += '<div class="section-title">بالنسبة لكل مجموعة</div>';
  html += state.db.groups.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); }).map(function (g) {
    var r = groupPay(g.id, state.month);
    var pct = r.count ? Math.round(r.paid * 100 / r.count) : 0;
    return '<button class="row-card" style="display:block;padding:14px" data-act="nav" data-hash="#/payments/' + g.id + '">' +
      '<div style="display:flex;align-items:center;gap:10px">' +
      '<div class="avatar">' + esc(initial(g.name)) + '</div>' +
      '<div class="row-main"><div class="row-title">' + esc(g.name) + '</div>' +
      '<div class="row-sub">' + numText(r.paid) + ' من ' + numText(r.count) + ' دفعوا · ' + money(r.collected) + ' من ' + money(r.expected) + '</div></div>' +
      '<span class="pill ' + (r.paid === r.count && r.count ? 'ok' : 'mut') + '">' + numText(pct) + '%</span></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div></button>';
  }).join('');
  return html;
}

function viewGroupPayments(gid) {
  var g = group(gid);
  if (!g) return notFound();
  var r = groupPay(gid, state.month);
  var list = studentsOf(gid);
  var pct = r.count ? Math.round(r.paid * 100 / r.count) : 0;

  var html = topbar(g.name, 'مدفوعات ' + fmtMonth(state.month), '#/group/' + gid, null);
  html += monthNav();
  html += '<div class="card" style="padding:15px;margin-bottom:14px">' +
    '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px">' +
    '<b style="font-size:19px">' + money(r.collected) + '</b>' +
    '<span class="row-sub" style="margin:0">من ' + money(r.expected) + '</span></div>' +
    '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
    '<div class="row-sub" style="margin-top:8px">' + numText(r.paid) + ' دفعوا · ' + numText(r.count - r.paid) + ' لسه</div></div>';

  if (!list.length) {
    html += emptyBox(I.users, 'مفيش طلاب', 'ضيف طلاب للمجموعة الأول.', 'sheet-student', 'إضافة طالب', ' data-group="' + gid + '"');
    return html;
  }

  html += '<div class="section-title">الطلاب <span>' + numText(list.length) + '</span></div>';
  html += list.map(function (s) {
    var p = paymentOf(s.id, state.month);
    return '<button class="row-card" data-act="sheet-payment" data-student="' + s.id + '">' +
      '<div class="avatar">' + esc(initial(s.name)) + '</div>' +
      '<div class="row-main"><div class="row-title">' + esc(s.name) + '</div>' +
      '<div class="row-sub">' + (p ? money(p.amount) + ' · ' + fmtDateShort(p.date) : 'لسه مدفعش') + '</div></div>' +
      '<span class="pill ' + (p ? 'ok' : 'bad') + '">' + (p ? 'مدفوع' : 'لم يدفع') + '</span></button>';
  }).join('');
  return html;
}

function viewSession(id) {
  var s = state.db.sessions.filter(function (x) { return x.id === id; })[0];
  if (!s) return notFound();
  var g = group(s.groupId) || { name: '', id: s.groupId };
  var list = studentsOf(s.groupId);
  var c = countSession(s);

  var html = topbar(g.name, fmtDate(s.date), '#/group/' + s.groupId, 'ask-delete-session', I.trash, ' data-id="' + s.id + '"');
  html += '<div class="card" style="padding:14px;display:flex;align-items:center;gap:10px;margin-bottom:14px">' +
    '<div style="flex:1;text-align:center"><div class="row-sub">حاضر</div><b style="font-size:21px;color:#127A4B">' + numText(c.present) + '</b></div>' +
    '<div style="flex:1;text-align:center"><div class="row-sub">غايب</div><b style="font-size:21px;color:#B42318">' + numText(c.absent) + '</b></div>' +
    '<button class="btn ghost small" data-act="all-present" data-session="' + s.id + '">الكل حاضر</button>' +
    '</div>';

  if (!list.length) {
    html += emptyBox(I.users, 'مفيش طلاب في المجموعة', 'ضيف طلاب الأول علشان تسجل حضورهم.', 'sheet-student', 'إضافة طالب', ' data-group="' + s.groupId + '"');
    return html;
  }

  html += '<div class="hint">دوس على الطالب علشان تحوّله بين حاضر وغايب. الحفظ بيحصل لوحده.</div>';
  html += list.map(function (st) {
    var absent = s.records && s.records[st.id] === 'a';
    return '<button class="att ' + (absent ? 'absent' : 'present') + '" data-act="toggle-att" data-session="' + s.id + '" data-student="' + st.id + '">' +
      '<span class="avatar av">' + esc(initial(st.name)) + '</span>' +
      '<span class="name">' + esc(st.name) + '</span>' +
      '<span class="state">' + (absent ? 'غايب' : 'حاضر') + '</span></button>';
  }).join('');

  return html;
}

function sheetWrap(title, body) {
  return '<div class="overlay" data-act="overlay-close"><div class="sheet">' +
    '<div class="handle"></div><h3>' + title + '</h3>' + body + '</div></div>';
}

function sheetGroup(sh) {
  var g = sh.id ? group(sh.id) : null;
  var body = '<label class="field"><span>اسم المجموعة</span>' +
    '<input id="f-name" type="text" placeholder="مثال: الصف الثالث الثانوي - السبت" value="' + (g ? esc(g.name) : '') + '"></label>' +
    '<label class="field"><span>المرحلة الدراسية</span><select id="f-grade">' + gradeOptions(g ? g.grade : '') + '</select></label>' +
    '<label class="field"><span>الاشتراك الشهري للطالب (ج.م)</span>' +
    '<input id="f-fee" type="text" inputmode="decimal" placeholder="200" value="' + (g ? esc(g.fee) : '') + '"></label>' +
    '<label class="field"><span>عدد الأماكن</span>' +
    '<input id="f-capacity" type="text" inputmode="numeric" placeholder="20" value="' + (g ? esc(g.capacity) : '20') + '"></label>' +
    '<button class="btn primary block" data-act="save-group">حفظ</button>' +
    (g ? '<button class="btn danger block mt" data-act="ask-delete-group" data-id="' + g.id + '">حذف المجموعة</button>' : '');
  return sheetWrap(g ? 'تعديل المجموعة' : 'مجموعة جديدة', body);
}

function sheetStudent(sh) {
  var s = sh.id ? student(sh.id) : null;
  var body = '<label class="field"><span>اسم الطالب</span>' +
    '<input id="f-name" type="text" placeholder="اسم الطالب" value="' + (s ? esc(s.name) : '') + '"></label>' +
    '<label class="field"><span>رقم التليفون (اختياري)</span>' +
    '<input id="f-phone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" value="' + (s ? esc(s.phone || '') : '') + '"></label>' +
    '<label class="field"><span>رقم ولي الأمر (اختياري)</span>' +
    '<input id="f-guardian" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" value="' + (s ? esc(s.guardianPhone || '') : '') + '"></label>' +
    '<button class="btn primary block" data-act="save-student">حفظ</button>' +
    (s ? '<button class="btn danger block mt" data-act="ask-delete-student" data-id="' + s.id + '">حذف الطالب</button>' : '');
  return sheetWrap(s ? 'تعديل بيانات الطالب' : 'طالب جديد', body);
}

function sheetSession(sh) {
  var g = group(sh.groupId);
  var body = '<div class="row-sub" style="margin-bottom:14px;white-space:normal">' + esc(g ? g.name : '') + '</div>' +
    '<label class="field"><span>تاريخ الحصة</span><input id="f-date" type="date" value="' + today() + '"></label>' +
    '<div class="hint">هيتفتح الحضور وكل الطلاب حاضرين، وتغيّر اللي غاب بضغطة.</div>' +
    '<button class="btn primary block" data-act="save-session">ابدأ الحصة</button>';
  return sheetWrap('حصة جديدة', body);
}

function sheetPayment(sh) {
  var s = student(sh.studentId);
  if (!s) return '';
  var g = group(s.groupId) || { fee: 0 };
  var p = paymentOf(s.id, sh.month);
  var amount = p ? p.amount : (Number(g.fee) || '');
  var body = '<div class="row-sub" style="margin-bottom:14px">' + esc(s.name) + ' · ' + fmtMonth(sh.month) + '</div>' +
    '<label class="field"><span>المبلغ (ج.م)</span>' +
    '<input id="f-amount" type="text" inputmode="decimal" value="' + esc(amount) + '"></label>' +
    '<label class="field"><span>تاريخ الدفع</span>' +
    '<input id="f-date" type="date" value="' + (p ? p.date : today()) + '"></label>' +
    '<label class="field"><span>ملاحظة (اختياري)</span>' +
    '<input id="f-note" type="text" value="' + (p ? esc(p.note || '') : '') + '"></label>' +
    '<button class="btn primary block" data-act="save-payment">' + (p ? 'تحديث الدفع' : 'تسجيل الدفع') + '</button>' +
    (p ? '<button class="btn danger block mt" data-act="ask-delete-payment" data-id="' + p.id + '">حذف الدفع</button>' : '');
  return sheetWrap(p ? 'تعديل دفع' : 'تسجيل دفع', body);
}

function sheetSettings() {
  var d = state.db;
  var body = '';

  body += '<div class="codebox">' +
    '<div class="row-sub">الحساب</div>' +
    '<div class="account-mail" dir="ltr">' + esc((state.auth && state.auth.email) || '') + '</div></div>' +
    '<div class="row-sub" style="margin:4px 0 10px;white-space:normal">' + syncLineHTML() + '</div>' +
    '<button class="btn primary block" data-act="sync-now">' + I.upload + 'مزامنة الآن</button>';

  body += '<div class="section-title">النسخة الاحتياطية <span>ملف على الموبايل</span></div>' +
    '<div class="mini">' +
    miniBlock(numText(d.groups.length), 'مجموعة') +
    miniBlock(numText(d.students.length), 'طالب') +
    miniBlock(numText(d.sessions.length), 'حصة') +
    miniBlock(numText(d.payments.length), 'دفعة') + '</div>' +
    '<button class="btn ghost block" data-act="export">' + I.download + 'تصدير نسخة بملف</button>' +
    '<button class="btn ghost block mt" data-act="import">' + I.upload + 'استيراد من ملف</button>' +
    '<div class="hint" style="margin-top:12px">الاستيراد بيضيف اللي مش موجود، ومش بيمسح أي حاجة عندك.</div>' +
    '<button class="btn ghost block" style="margin-top:14px" data-act="ask-signout">تسجيل الخروج</button>' +
    '<button class="btn danger block mt" data-act="ask-clear">مسح كل البيانات</button>' +
    '<button class="btn danger block mt" data-act="ask-delete-account">حذف الحساب</button>' +
    '<input id="f-import" type="file" accept="application/json,.json" hidden>';

  return sheetWrap('الإعدادات', body);
}

// ===== واجهة الطالب =====

var GRADES = [
  'الأول الابتدائي', 'الثاني الابتدائي', 'الثالث الابتدائي', 'الرابع الابتدائي', 'الخامس الابتدائي', 'السادس الابتدائي',
  'الأول الإعدادي', 'الثاني الإعدادي', 'الثالث الإعدادي',
  'الأول الثانوي', 'الثاني الثانوي', 'الثالث الثانوي'
];

function gradeOptions(sel) {
  var html = '<option value="">اختار مرحلتك</option>';
  GRADES.forEach(function (g) {
    html += '<option value="' + esc(g) + '"' + (g === sel ? ' selected' : '') + '>' + esc(g) + '</option>';
  });
  return html;
}

function copyText(t, okMsg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(t).then(function () { toast(okMsg); }, function () { toast(t); });
  } else {
    toast(t);
  }
}

function studentBarHTML() {
  var at = state.studentAt;
  if (!online()) {
    return '<button class="syncbar" data-act="student-refresh"><span class="dot"></span>من غير إنترنت · آخر تحديث ' + timeAgo(at) + '</button>';
  }
  var st = state.sync.state;
  if (st === 'busy') return '<div class="syncbar"><span class="dot"></span>بيحدّث...</div>';
  if (st === 'error') return '<button class="syncbar err" data-act="student-refresh"><span class="dot"></span>مش قادر يحدّث · دوس للمحاولة</button>';
  return '<button class="syncbar ok" data-act="student-refresh"><span class="dot"></span>آخر تحديث ' + timeAgo(at) + '</button>';
}

function studentSyncLine() {
  if (!online()) return 'من غير إنترنت · آخر تحديث ' + timeAgo(state.studentAt);
  if (state.sync.state === 'busy') return 'بيحدّث دلوقتي...';
  if (state.sync.state === 'error') return 'آخر محاولة فشلت: ' + esc(state.sync.msg);
  return 'آخر تحديث ' + timeAgo(state.studentAt);
}

function viewStart() {
  var html = '<div class="topbar"><div class="grow"><h1>دفتر المدرس</h1>' +
    '<div class="sub">مجموعات · حضور · مدفوعات</div></div></div>';
  html += '<div class="hero auth-hero"><div class="auth-title">انت مين؟</div>' +
    '<div class="auth-sub">اختار مرة واحدة، وكل واحد هيدخل على واجهته.</div></div>';
  html += '<button class="btn primary block" data-act="nav" data-hash="#/signup">تسجيل كطالب</button>';
  html += '<button class="btn ghost block mt" data-act="nav" data-hash="#/groups">تسجيل كمدرس</button>';
  return html;
}

function viewStudentAuth() {
  var f = state.studentAuth || { mode: 'signup', error: '', busy: false, notice: '' };
  var sf = state.studentForm || {};
  var login = f.mode === 'login';
  var html = '<div class="topbar">' +
    '<button class="icon-btn" data-act="nav" data-hash="#/">' + I.back + '</button>' +
    '<div class="grow"><h1>' + (login ? 'دخول الطالب' : 'تسجيل كطالب') + '</h1>' +
    '<div class="sub">' + (login ? 'ادخل بالإيميل والباسورد' : 'املا البيانات دي بالترتيب') + '</div></div></div>';

  if (!login) {
    html += '<label class="field"><span>الاسم رباعي</span>' +
      '<input id="f-sname" type="text" placeholder="الاسم الأول - اسم الأب - اسم الجد - اسم العائلة" value="' + esc(sf.name || '') + '"></label>';
  }
  html += '<label class="field"><span>البريد الإلكتروني</span>' +
    '<input id="f-semail" type="email" dir="ltr" inputmode="email" autocomplete="email" spellcheck="false" value="' + esc(sf.email || '') + '"></label>';
  if (!login) {
    html += '<label class="field"><span>رقم تليفونك</span>' +
      '<input id="f-sphone" type="tel" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" value="' + esc(sf.phone || '') + '"></label>';
    html += '<label class="field"><span>رقم ولي الأمر</span>' +
      '<input id="f-sguardian" type="tel" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" value="' + esc(sf.guardian || '') + '"></label>';
  }
  html += '<label class="field"><span>باسورد للحساب</span>' +
    '<input id="f-spass" type="password" dir="ltr" autocomplete="' + (login ? 'current-password' : 'new-password') + '"' +
    (login ? '' : ' placeholder="٦ حروف أو أرقام على الأقل"') + '></label>';
  if (!login) {
    html += '<label class="field"><span>تأكيد الباسورد</span>' +
      '<input id="f-spass2" type="password" dir="ltr" autocomplete="new-password"></label>';
  }

  if (f.error) html += '<div class="note">' + esc(f.error) + '</div>';
  if (f.notice) html += '<div class="note ok">' + esc(f.notice) + '</div>';

  html += '<button class="btn primary block" data-act="student-auth-submit">' +
    (f.busy ? 'لحظة...' : (login ? 'دخول' : 'إنشاء الحساب')) + '</button>';
  html += '<button class="btn ghost block mt" data-act="student-auth-mode" data-mode="' + (login ? 'signup' : 'login') + '">' +
    (login ? 'معندكش حساب؟ اعمل حساب' : 'عندك حساب؟ سجّل الدخول') + '</button>';
  return html;
}

function submitStudentAuth() {
  var f = state.studentAuth || { mode: 'signup', error: '', busy: false, notice: '' };
  var login = f.mode === 'login';
  var val = function (id) { var e = document.getElementById(id); return e ? String(e.value || '') : ''; };

  var email = val('f-semail').trim().toLowerCase();
  var pass = val('f-spass');
  var form = {
    name: val('f-sname').trim().replace(/\s+/g, ' '),
    email: email,
    phone: val('f-sphone').trim(),
    guardian: val('f-sguardian').trim(),
    grade: (state.studentForm && state.studentForm.grade) || ''
  };

  var bad = function (msg) {
    state.studentForm = form;
    state.studentAuth = { mode: f.mode, error: msg, busy: false, notice: '' };
    draw();
  };

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return bad('اكتب بريد إلكتروني صحيح');
  if (pass.length < 6) return bad('الباسورد لازم ٦ حروف أو أرقام على الأقل');
  if (!login) {
    if (form.name.split(' ').filter(Boolean).length < 4) return bad('اكتب اسمك رباعي (٤ أسماء)');
    if (form.phone.replace(/\D/g, '').length < 8) return bad('اكتب رقم تليفون صحيح');
    if (form.guardian.replace(/\D/g, '').length < 8) return bad('اكتب رقم ولي الأمر');
    if (pass !== val('f-spass2')) return bad('تأكيد الباسورد مش زي الباسورد');
  }
  if (!online()) return bad('محتاج نت مرة واحدة');

  state.studentForm = form;
  state.studentAuth = { mode: f.mode, error: '', busy: true, notice: '' };
  draw();

  var go = login ? signIn(email, pass) : signUp(email, pass);

  go.then(function (r) {
    if (r && r.confirm) {
      state.studentAuth = {
        mode: 'login', error: '', busy: false,
        notice: 'بعتنا رسالة تأكيد على ' + email + '. افتحها، وبعدها سجّل الدخول من هنا.'
      };
      draw();
      return;
    }
    if (login) {
      return refreshStudent().then(function () { toast('أهلاً بيك'); });
    }
    return rpc('student_profile_save', { p_name: form.name, p_phone: form.phone, p_guardian: form.guardian, p_grade: '' })
      .then(function () { return refreshStudent(); })
      .then(function () { toast('تم إنشاء الحساب · اختار مرحلتك'); });
  }).catch(function (err) {
    var msg = (err && err.message) || 'حصلت مشكلة';
    state.studentAuth = { mode: f.mode, error: msg, busy: false, notice: '' };
    state.studentForm = { name: form.name, email: form.email, phone: form.phone, guardian: form.guardian, grade: form.grade, error: serverErrorText(err), busy: false };
    draw();
  });
}

function viewStudentSide() {
  var st = state.sstate;
  if (!st) {
    return '<div class="topbar"><div class="grow"><h1>حساب الطالب</h1></div></div>' +
      '<div class="card" style="padding:22px;text-align:center;color:#6B7C79;font-size:14px">بيحمّل بياناتك...</div>';
  }
  if (st.serverError) {
    return '<div class="topbar"><div class="grow"><h1>حساب الطالب</h1></div></div>' +
      '<div class="note">السيرفر لسه مش متظبط للجزء ده. كلّم المدرس يشغّل ملف SQL الجديد، وبعدها اضغط تحديث.</div>' +
      '<button class="btn primary block" data-act="student-refresh">تحديث</button>';
  }
  if (!st.profile || !st.profile.grade || state.editing) return viewStudentSetup();
  if (st.member) return viewStudentHome(st.member);
  return viewStudentGroups();
}

function viewStudentSetup() {
  var f = state.studentForm;
  var pr = (state.sstate && state.sstate.profile) || null;
  var gradeOnly = !!(pr && pr.name) && !state.editing;
  var html = '<div class="topbar"><div class="grow"><h1>' + (gradeOnly ? 'مرحلتك الدراسية' : 'بياناتك') + '</h1>' +
    '<div class="sub">' + (gradeOnly ? 'فاضل خطوة واحدة ونعرضلك المجموعات' : 'خطوتين صغيرين ونعرضلك مجموعات مرحلتك') + '</div></div>' +
    '<button class="icon-btn" data-act="sheet-student-account">' + I.more + '</button></div>';
  if (!gradeOnly) {
    html += '<label class="field"><span>اسمك رباعي</span>' +
      '<input id="f-sname" type="text" placeholder="الاسم الأول - اسم الأب - اسم الجد - اسم العائلة" value="' + esc(f.name || '') + '"></label>';
    html += '<label class="field"><span>رقم تليفونك</span>' +
      '<input id="f-sphone" type="tel" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" value="' + esc(f.phone || '') + '"></label>';
    html += '<label class="field"><span>رقم ولي الأمر</span>' +
      '<input id="f-sguardian" type="tel" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" value="' + esc(f.guardian || '') + '"></label>';
  } else {
    html += '<div class="card" style="padding:14px 16px;margin-bottom:14px"><div class="row-title">' + esc(pr.name) + '</div>' +
      '<div class="row-sub" dir="ltr" style="text-align:right">' + esc(pr.phone || '') + '</div></div>';
  }
  html += '<label class="field"><span>مرحلتك الدراسية</span><select id="f-sgrade">' + gradeOptions(gradeOnly ? (pr.grade || '') : f.grade) + '</select></label>';
  if (f.error) html += '<div class="note">' + esc(f.error) + '</div>';
  html += '<button class="btn primary block" data-act="student-save-profile">' + (f.busy ? 'لحظة...' : 'كمّل') + '</button>';
  if (state.editing) {
    html += '<button class="btn ghost block mt" data-act="student-cancel-edit">رجوع</button>';
  } else {
    html += '<button class="btn ghost block mt" data-act="ask-signout">تسجيل الخروج</button>';
  }
  return html;
}

function viewStudentGroups() {
  var st = state.sstate || {};
  var req = st.request;
  if (req && req.status === 'pending') return viewStudentPending(req);

  var list = state.sgroups || [];
  var grade = (st.profile && st.profile.grade) || '';
  var html = '<div class="topbar"><div class="grow"><h1>المجموعات</h1><div class="sub">' + esc(grade) + '</div></div>' +
    '<button class="icon-btn" data-act="student-refresh">' + I.upload + '</button>' +
    '<button class="icon-btn" data-act="sheet-student-account">' + I.more + '</button></div>';
  html += studentBarHTML();

  if (req && req.status === 'declined') {
    html += '<div class="note">طلبك في ' + esc(req.group || 'المجموعة') + ' اترفض. تقدر تختار مجموعة تانية من اللي تحت.</div>';
  }

  if (!list.length) {
    html += emptyBox(I.users, 'مفيش مجموعات لمرحلتك',
      'لسه مفيش مجموعة مفتوحة في ' + esc(grade) + '. جرّب تحديث بعد شوية، أو كلّم مدرسك.',
      'student-refresh', 'تحديث');
    return html;
  }

  html += '<div class="section-title">المتاح في ' + esc(grade) + ' <span>' + numText(list.length) + '</span></div>';
  html += list.map(function (g) {
    var free = Number(g.capacity || 0) - Number(g.taken || 0);
    var full = free <= 0;
    return '<div class="card" style="padding:16px;margin-bottom:10px">' +
      '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">' +
      '<div class="grow"><div class="row-title">' + esc(g.name) + '</div>' +
      '<div class="row-sub">' + (g.teacher ? esc(g.teacher) + ' · ' : '') + money(g.fee) + ' في الشهر</div></div>' +
      '<span class="pill ' + (full ? 'bad' : 'ok') + '">' + (full ? 'ممتلئ' : 'فاضل ' + numText(free)) + '</span></div>' +
      (full
        ? '<div class="hint" style="margin-top:10px">المجموعة دي مليانة. اختار مجموعة تانية.</div>'
        : '<button class="btn primary block mt" data-act="student-join" data-id="' + g.id + '">انضمام</button>') +
      '</div>';
  }).join('');
  return html;
}

function viewStudentPending(req) {
  var html = '<div class="topbar"><div class="grow"><h1>طلبك</h1><div class="sub">قيد المراجعة</div></div>' +
    '<button class="icon-btn" data-act="student-refresh">' + I.upload + '</button>' +
    '<button class="icon-btn" data-act="sheet-student-account">' + I.more + '</button></div>';
  html += studentBarHTML();
  html += '<div class="hero auth-hero"><div class="auth-title">طلبك قيد المراجعة</div>' +
    '<div class="auth-sub">طلبك وصل للمدرس، وهو هيراجعه ويوافق أو يرفض. أول ما يوافق هتلاقي هنا حضورك ومدفوعاتك.</div></div>';
  html += '<div class="card" style="padding:16px;display:flex;align-items:center;justify-content:space-between;gap:10px">' +
    '<div><div class="row-title">' + esc(req.group || '') + '</div>' +
    '<div class="row-sub">' + fmtDate(String(req.created_at || '').slice(0, 10)) + '</div></div>' +
    '<span class="pill warn">قيد المراجعة</span></div>';
  html += '<div class="hint" style="margin-top:12px">مش محتاج تعمل حاجة. دوس تحديث بعد شوية، أو استنى لحد ما المدرس يوافق.</div>';
  return html;
}

function viewStudentHome(m) {
  var st = m.student || {};
  var g = m.group || {};
  var att = m.attendance || [];
  var present = 0, absent = 0;
  att.forEach(function (x) { if (x.status === 'absent') absent++; else present++; });
  var pct = (present + absent) ? Math.round(present * 100 / (present + absent)) : 0;
  var month = state.month;
  var paid = null;
  (m.payments || []).forEach(function (p) { if (p.month === month) paid = p; });
  var fee = Number(g.fee) || 0;

  var html = '<div class="topbar"><div class="grow"><h1>' + esc(st.name || '') + '</h1>' +
    '<div class="sub">' + esc(g.name || '') + '</div></div>' +
    '<button class="icon-btn" data-act="sheet-student-account">' + I.more + '</button></div>';

  html += studentBarHTML();

  html += '<div class="hero"><div class="hero-stats">' +
    '<div class="hero-stat"><b>' + numText(present) + '</b><span>حضرت</span></div>' +
    '<div class="hero-stat"><b>' + numText(absent) + '</b><span>غيبت</span></div>' +
    '<div class="hero-stat"><b>' + numText(pct) + '%</b><span>نسبة الحضور</span></div>' +
    '</div></div>';

  html += '<div class="section-title">اشتراك ' + fmtMonth(month) + '</div>';
  if (paid) {
    html += '<div class="card" style="padding:16px;display:flex;align-items:center;justify-content:space-between;gap:10px">' +
      '<div><div class="row-title">مدفوع</div><div class="row-sub">' + fmtDateShort(paid.date) + '</div></div>' +
      '<span class="pill ok">' + money(paid.amount) + '</span></div>';
  } else {
    html += '<div class="card" style="padding:16px;display:flex;align-items:center;justify-content:space-between;gap:10px">' +
      '<div><div class="row-title">لسه متدفعش</div><div class="row-sub">الاشتراك ' + money(fee) + ' في الشهر</div></div>' +
      '<span class="pill bad">مستحق</span></div>';
  }

  html += '<div class="section-title">سجل الحضور <span>' + numText(att.length) + ' حصة</span></div>';
  if (!att.length) {
    html += '<div class="card" style="padding:16px;text-align:center;color:#6B7C79;font-size:14px">لسه محضرة ولا حصة</div>';
  } else {
    html += att.slice(0, 30).map(function (x) {
      var ok = x.status !== 'absent';
      return '<div class="hist"><div><div class="h-date">' + fmtDate(x.date) + '</div></div>' +
        '<span class="pill ' + (ok ? 'ok' : 'bad') + '">' + (ok ? 'حاضر' : 'غايب') + '</span></div>';
    }).join('');
  }
  return html;
}

function sheetStudentAccount() {
  var st = state.sstate || {};
  var pr = st.profile || {};
  var body = '<div class="codebox"><div class="row-sub">الحساب</div>' +
    '<div class="account-mail" dir="ltr">' + esc((state.auth && state.auth.email) || '') + '</div></div>';
  if (pr.phone || pr.grade) {
    body += '<div class="mini" style="margin-bottom:12px">' +
      miniBlock(esc(pr.grade || '—'), 'المرحلة') +
      miniBlock('<span dir="ltr">' + esc(pr.phone || '—') + '</span>', 'التليفون') +
      miniBlock('<span dir="ltr">' + esc(pr.guardian_phone || '—') + '</span>', 'ولي الأمر') + '</div>';
  }
  body += '<div class="row-sub" style="margin:4px 0 10px;white-space:normal">' + studentSyncLine() + '</div>';
  body += '<button class="btn primary block" data-act="student-refresh">' + I.upload + 'تحديث البيانات</button>';
  if (pr.phone) body += '<button class="btn ghost block mt" data-act="student-edit-profile">تعديل بياناتي</button>';
  body += '<button class="btn ghost block mt" data-act="ask-signout">تسجيل الخروج</button>';
  body += '<button class="btn danger block mt" data-act="ask-delete-account">حذف الحساب</button>';
  return sheetWrap('الحساب', body);
}

function studentNameFromGoogle() {
  try {
    var c = jwtClaims((state.auth && state.auth.access_token) || '');
    var m = c.user_metadata || {};
    return String(m.name || m.full_name || '').trim();
  } catch (e) { return ''; }
}

function fillStudentForm(force) {
  var pr = (state.sstate && state.sstate.profile) || null;
  if (pr && !force) {
    state.studentForm = { name: pr.name || '', phone: pr.phone || '', guardian: pr.guardian_phone || '', grade: pr.grade || '', error: '', busy: false };
    return;
  }
  if (!state.studentForm || force) {
    state.studentForm = {
      name: (pr && pr.name) || studentNameFromGoogle(),
      phone: (pr && pr.phone) || '',
      guardian: (pr && pr.guardian_phone) || '',
      grade: (pr && pr.grade) || '',
      error: '', busy: false
    };
  }
}

function submitProfile() {
  var pr = (state.sstate && state.sstate.profile) || null;
  var gradeOnly = !!(pr && pr.name) && !state.editing;
  var pick = function (id) { var e = document.getElementById(id); return e ? String(e.value || '') : ''; };
  var name = gradeOnly ? pr.name : pick('f-sname').trim().replace(/\s+/g, ' ');
  var phone = gradeOnly ? (pr.phone || '') : pick('f-sphone').trim();
  var guardian = gradeOnly ? (pr.guardian_phone || '') : pick('f-sguardian').trim();
  var grade = pick('f-sgrade').trim();
  var form = { name: name, phone: phone, guardian: guardian, grade: grade, error: '', busy: false };

  if (!gradeOnly && name.split(' ').filter(Boolean).length < 4) { form.error = 'اكتب اسمك رباعي (٤ أسماء)'; state.studentForm = form; draw(); return; }
  if (!gradeOnly && phone.replace(/\D/g, '').length < 8) { form.error = 'اكتب رقم تليفون صحيح'; state.studentForm = form; draw(); return; }
  if (!gradeOnly && guardian.replace(/\D/g, '').length < 8) { form.error = 'اكتب رقم ولي الأمر'; state.studentForm = form; draw(); return; }
  if (!grade) { form.error = 'اختار مرحلتك الدراسية'; state.studentForm = form; draw(); return; }
  if (!online()) { form.error = 'محتاج نت مرة واحدة'; state.studentForm = form; draw(); return; }

  form.busy = true;
  state.studentForm = form;
  draw();

  rpc('student_profile_save', { p_name: name, p_phone: phone, p_guardian: guardian, p_grade: grade }).then(function (res) {
    if (!res || !res.ok) throw new Error('save');
    state.editing = false;
    state.studentForm = { name: name, phone: phone, guardian: guardian, grade: grade, error: '', busy: false };
    return refreshStudent();
  }).then(function () {
    toast('تم · اختار مجموعتك');
  }).catch(function (err) {
    state.studentForm = { name: name, phone: phone, guardian: guardian, grade: grade, error: serverErrorText(err), busy: false };
    draw();
  });
}

function submitRequest(gid) {
  if (!online()) { toast('محتاج نت علشان تبعت الطلب'); return; }
  var g = (state.sgroups || []).filter(function (x) { return x.id === gid; })[0];
  if (g && Number(g.taken) >= Number(g.capacity)) { toast('المجموعة دي مليانة'); refreshStudent(); return; }
  toast('بنبعت طلبك...');
  rpc('student_request', { p_group_id: gid }).then(function (res) {
    if (!res || !res.ok) {
      var e = (res && res.error) || '';
      var msg = e === 'full' ? 'المجموعة امتلت قبل ما تبعت، اختار مجموعة تانية'
        : e === 'pending' ? 'عندك طلب مستني بالفعل'
          : e === 'member' ? 'انت مسجل في مجموعة بالفعل'
            : 'مش قادر أبعت الطلب، جرب تاني';
      toast(msg);
      refreshStudent();
      return;
    }
    return refreshStudent().then(function () { toast('تم · طلبك وصل للمدرس'); });
  }).catch(function (err) { toast(serverErrorText(err)); });
}

function refreshStudent() {
  if (!state.auth) return Promise.resolve();
  if (!online()) {
    state.sync = { state: 'offline', at: state.studentAt, msg: '' };
    updateSyncBar();
    return Promise.resolve();
  }
  if (syncing) return Promise.resolve();
  syncing = true;
  state.sync = { state: 'busy', at: state.sync.at, msg: '' };
  updateSyncBar();

  return rpc('student_state', {}).then(function (data) {
    state.sstate = data || {};
    state.studentAt = Date.now();
    var st = state.sstate;
    if (st.profile && !st.member) {
      return rpc('student_groups', {}).then(function (gs) { state.sgroups = gs || []; });
    }
    state.sgroups = [];
  }).then(function () {
    state.sync = { state: 'ok', at: Date.now(), msg: '' };
  }).catch(function (err) {
    state.sync = { state: 'error', at: state.sync.at, msg: serverErrorText(err) };
    var m = String((err && err.message) || '');
    if (m.indexOf('Could not find the function') >= 0 || m.indexOf('does not exist') >= 0) {
      state.sstate = { profile: null, member: null, request: null, serverError: true };
    }
  }).then(function () {
    syncing = false;
    updateSyncBar();
    draw();
  });
}

function refreshRequests() {
  if (!state.auth || !online()) return Promise.resolve();
  return rpc('teacher_requests', {}).then(function (list) {
    state.reqs = list || [];
    state.reqsAt = Date.now();
  }).catch(function () { });
}

function decideRequest(id, accept) {
  if (!online()) { toast('محتاج نت'); return; }
  rpc('teacher_decide', { p_request_id: id, p_accept: !!accept }).then(function (res) {
    if (!res || !res.ok) {
      var e = (res && res.error) || '';
      toast(e === 'full' ? 'المجموعة اتملت، مش هينفع تقبله' : 'مش قادر أنفّذ الطلب، جرب تاني');
      return refreshRequests().then(draw);
    }
    state.reqs = (state.reqs || []).filter(function (r) { return r.id !== id; });
    toast(accept ? 'تم القبول · الطالب بقى في المجموعة' : 'تم الرفض');
    if (accept) return pullAll().then(function () { draw(); });
    draw();
  }).catch(function (err) { toast(serverErrorText(err)); });
}

function detectMode() {
  if (!state.auth || !online()) return Promise.resolve();
  var v = parseHash();
  var side = (v.name === 'home' || v.name === 'signup') ? 'student' : 'teacher';

  return rpc('student_state', {}).then(function (data) {
    var st = data || {};
    if (st.member || st.request || st.profile) {
      state.mode = 'student';
      state.sstate = st;
      state.studentAt = Date.now();
      fillStudentForm();
      writeStore();
      draw();
      if (st.profile && !st.member) {
        return rpc('student_groups', {}).then(function (gs) { state.sgroups = gs || []; draw(); });
      }
      return;
    }
    return rpc('teacher_me', {}).then(function (t) {
      if ((t && t.teacher) || side === 'teacher') {
        state.mode = 'teacher';
        writeStore();
        draw();
        return refreshRequests().then(draw);
      }
      state.mode = 'student';
      state.sstate = st;
      state.studentAt = Date.now();
      fillStudentForm();
      writeStore();
      draw();
    });
  }).catch(function (err) {
    var m = String((err && err.message) || '');
    var missing = m.indexOf('Could not find the function') >= 0 || m.indexOf('does not exist') >= 0;
    if (side === 'teacher') { state.mode = 'teacher'; draw(); return; }
    state.mode = 'student';
    state.sstate = { profile: null, member: null, request: null, serverError: missing };
    draw();
  });
}

function viewAuth() {
  var f = state.authForm;
  var login = f.mode !== 'signup';
  var html = '<div class="topbar"><div class="grow"><h1>دفتر المدرس</h1>' +
    '<div class="sub">مجموعات · حضور · مدفوعات</div></div></div>';

  html += '<div class="hero auth-hero">' +
    '<div class="auth-title">' + (login ? 'تسجيل الدخول' : 'حساب جديد') + '</div>' +
    '<div class="auth-sub">' + (login
      ? 'ادخل بإيميلك وكلمة السر، وهتلاقي كل بياناتك زي ما سيبتها.'
      : 'اعمل حساب بإيميلك. بياناتك هتتحفظ على النت وتفتح من أي موبايل بنفس الحساب.') + '</div>' +
    '</div>';

  html += '<div class="seg">' +
    '<button class="' + (login ? 'on' : '') + '" data-act="auth-mode" data-mode="login">تسجيل الدخول</button>' +
    '<button class="' + (login ? '' : 'on') + '" data-act="auth-mode" data-mode="signup">حساب جديد</button>' +
    '</div>';

  html += '<label class="field"><span>الإيميل</span>' +
    '<input id="f-email" type="email" dir="ltr" inputmode="email" autocomplete="email" spellcheck="false" value="' + esc(f.email || '') + '"></label>' +
    '<label class="field"><span>كلمة السر</span>' +
    '<input id="f-password" type="password" dir="ltr" autocomplete="' + (login ? 'current-password' : 'new-password') + '"' +
    (login ? '' : ' placeholder="6 حروف أو أرقام على الأقل"') + '></label>';

  if (f.error) html += '<div class="note">' + esc(f.error) + '</div>';
  if (f.notice) html += '<div class="note ok">' + esc(f.notice) + '</div>';

  html += '<button class="btn primary block" data-act="auth-submit">' +
    (f.busy ? 'لحظة...' : (login ? 'دخول' : 'إنشاء الحساب')) + '</button>';

  html += '<div class="or"><span>أو</span></div>' +
    '<button class="btn ghost block google-btn" data-act="auth-google">' +
    '<span class="gicon">G</span>الدخول بجوجل</button>' +
    '<div class="hint" style="margin-top:8px">لو أول مرة، جوجل بيعمل الحساب على طول بنفس الإيميل.</div>';

  html += '<div class="hint" style="margin-top:14px">بياناتك بتتحفظ على السيرفر وبتفتح من أي موبايل بنفس الحساب. ولو النت قطع، التطبيق بيكمل شغل عادي ويزامن لوحده لما يرجع.</div>';
  html += '<button class="btn ghost block mt" data-act="nav" data-hash="#/">رجوع</button>';
  return html;
}

function askDeleteAccount() {
  var student = state.mode === 'student';
  var text = student
    ? 'متأكد؟ الحذف نهائي. هيتشال حسابك، وهتتشال من مجموعة مدرسك، وكل بياناتك هتتمسح. مفيش رجوع بعد كده.'
    : 'متأكد؟ الحذف نهائي. هيتشال حسابك، ومعاه كل مجموعاتك وطلابك وحضورهم ومدفوعاتهم. مفيش رجوع بعد كده.';
  openSheet({
    type: 'confirm',
    title: 'حذف الحساب',
    text: text,
    label: 'حذف نهائي',
    act: 'do-delete-account'
  });
}

function deleteAccount() {
  if (!online()) { toast('محتاج نت'); return; }
  var a = state.auth;
  rpc('delete_my_account', {}).then(function (res) {
    if (!res || !res.ok) throw new Error('مش قادر أحذف الحساب');
    try {
      if (a && a.user_id) localStorage.removeItem(STORE_PREFIX + a.user_id);
      localStorage.removeItem(AUTH_KEY);
    } catch (e) { }
    dropAuth();
    STORE = STORE_LEGACY;
    resetDb();
    state.mode = '';
    state.sstate = null;
    state.sgroups = [];
    state.reqs = [];
    state.studentAt = 0;
    state.editing = false;
    state.sheet = null;
    state.sync = { state: 'idle', at: 0, msg: '' };
    state.authForm = { mode: 'login', email: '', error: '', busy: false, notice: '' };
    state.studentAuth = { mode: 'signup', error: '', busy: false, notice: '' };
    state.studentForm = { name: '', email: '', phone: '', guardian: '', grade: '', error: '', busy: false };
    try { history.replaceState(null, '', location.pathname); } catch (e) { }
    draw();
    toast('تم حذف الحساب');
  }).catch(function (err) {
    state.sheet = null;
    draw();
    toast(serverErrorText(err));
  });
}

function sheetSignOut(sh) {
  var body = '<p style="font-size:14.5px;color:#43524F;margin-bottom:18px;line-height:1.65">' + esc(sh.text) + '</p>' +
    '<button class="btn danger block" data-act="signout">تسجيل الخروج</button>' +
    '<button class="btn ghost block mt" data-act="close-sheet">إلغاء</button>';
  return sheetWrap(sh.title, body);
}

function sheetConfirm(sh) {
  var body = '<p style="font-size:14.5px;color:#43524F;margin-bottom:18px;line-height:1.65">' + sh.text + '</p>' +
    '<button class="btn danger block" data-act="' + sh.act + '"' + (sh.data || '') + '>' + sh.label + '</button>' +
    '<button class="btn ghost block mt" data-act="close-sheet">إلغاء</button>';
  return sheetWrap(sh.title, body);
}

function sheetHTML(sh) {
  if (sh.type === 'group') return sheetGroup(sh);
  if (sh.type === 'student') return sheetStudent(sh);
  if (sh.type === 'session') return sheetSession(sh);
  if (sh.type === 'payment') return sheetPayment(sh);
  if (sh.type === 'settings') return sheetSettings(sh);
  if (sh.type === 'signout') return sheetSignOut(sh);
  if (sh.type === 'student-account') return sheetStudentAccount(sh);
  if (sh.type === 'confirm') return sheetConfirm(sh);
  return '';
}

function saveGroup() {
  var name = (document.getElementById('f-name').value || '').trim();
  var fee = toNumber(document.getElementById('f-fee').value);
  var gradeEl = document.getElementById('f-grade');
  var capEl = document.getElementById('f-capacity');
  var grade = gradeEl ? String(gradeEl.value || '') : '';
  var capacity = capEl ? Math.max(1, Math.round(toNumber(capEl.value) || 0)) : 20;
  if (!name) { toast('اكتب اسم المجموعة'); return; }
  if (!grade) { toast('اختار المرحلة الدراسية'); return; }
  var sh = state.sheet;
  if (sh.id) {
    var g = group(sh.id);
    if (g) { g.name = name; g.fee = fee; g.grade = grade; g.capacity = capacity; }
    persist();
    finishSheet(null);
    toast('تم التعديل');
  } else {
    var ng = { id: uid(), name: name, fee: fee, grade: grade, capacity: capacity, createdAt: new Date().toISOString() };
    state.db.groups.push(ng);
    persist();
    finishSheet('#/group/' + ng.id);
    toast('تمت إضافة المجموعة');
  }
}

function saveStudent() {
  var name = (document.getElementById('f-name').value || '').trim();
  var phone = (document.getElementById('f-phone').value || '').trim();
  var gEl = document.getElementById('f-guardian');
  var guardian = gEl ? String(gEl.value || '').trim() : '';
  if (!name) { toast('اكتب اسم الطالب'); return; }
  var sh = state.sheet;
  if (sh.id) {
    var s = student(sh.id);
    if (s) { s.name = name; s.phone = phone; s.guardianPhone = guardian; }
    persist();
    finishSheet(null);
    toast('تم التعديل');
  } else {
    if (!sh.groupId || !group(sh.groupId)) { toast('مش لاقي المجموعة'); return; }
    var gg = group(sh.groupId);
    var ns = { id: uid(), groupId: sh.groupId, name: name, phone: phone, guardianPhone: guardian, grade: (gg && gg.grade) || '', createdAt: new Date().toISOString() };
    state.db.students.push(ns);
    state.db.sessions.forEach(function (x) {
      if (x.groupId === ns.groupId && x.date === today()) {
        x.records = x.records || {};
        x.records[ns.id] = 'p';
      }
    });
    persist();
    finishSheet(null);
    toast('تمت إضافة الطالب');
  }
}

function saveSession() {
  var sh = state.sheet;
  var date = document.getElementById('f-date').value || today();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { toast('اختار تاريخ الحصة'); return; }
  var existing = sessionOn(sh.groupId, date);
  if (existing) {
    finishSheet('#/session/' + existing.id);
    toast('في حصة مسجلة في اليوم ده');
    return;
  }
  var records = {};
  studentsOf(sh.groupId).forEach(function (st) { records[st.id] = 'p'; });
  var s = { id: uid(), groupId: sh.groupId, date: date, records: records, createdAt: new Date().toISOString() };
  state.db.sessions.push(s);
  persist();
  finishSheet('#/session/' + s.id);
  toast('الحصة بدأت · كل الطلاب حاضرين');
}

function savePayment() {
  var sh = state.sheet;
  var amount = toNumber(document.getElementById('f-amount').value);
  var date = document.getElementById('f-date').value || today();
  var note = (document.getElementById('f-note').value || '').trim();
  if (!(amount > 0)) { toast('اكتب المبلغ'); return; }
  var s = student(sh.studentId);
  if (!s) { toast('مش لاقي الطالب'); return; }
  var p = paymentOf(s.id, sh.month);
  if (p) {
    p.amount = amount;
    p.date = date;
    p.note = note;
  } else {
    state.db.payments.push({
      id: uid(), studentId: s.id, groupId: s.groupId, month: sh.month,
      amount: amount, date: date, note: note, createdAt: new Date().toISOString()
    });
  }
  persist();
  finishSheet(null);
  toast(p ? 'تم تحديث الدفع' : 'تم تسجيل الدفع');
}

function startSession(gid) {
  var s = sessionOn(gid, today());
  if (s) { nav('#/session/' + s.id); return; }
  if (!studentsOf(gid).length) { toast('ضيف طلاب للمجموعة الأول'); return; }
  openSheet({ type: 'session', groupId: gid });
}

function toggleAtt(sid, stid) {
  var s = state.db.sessions.filter(function (x) { return x.id === sid; })[0];
  if (!s) return;
  s.records = s.records || {};
  s.records[stid] = s.records[stid] === 'a' ? 'p' : 'a';
  persist();
  draw();
}

function allPresent(sid) {
  var s = state.db.sessions.filter(function (x) { return x.id === sid; })[0];
  if (!s) return;
  studentsOf(s.groupId).forEach(function (st) { s.records[st.id] = 'p'; });
  persist();
  draw();
  toast('كل الطلاب حاضرين');
}

var DELETE_TEXT = {
  group: { title: 'حذف المجموعة', text: 'هتتشال المجموعة وكل طلابها وحضورهم ومدفوعاتهم، ومش هينفع نرجّعهم.', label: 'حذف المجموعة' },
  student: { title: 'حذف الطالب', text: 'هيتشال الطالب مع سجل حضوره ومدفوعاته.', label: 'حذف الطالب' },
  session: { title: 'حذف الحصة', text: 'هيتشال تسجيل الحضور في الحصة دي.', label: 'حذف الحصة' },
  payment: { title: 'حذف الدفع', text: 'هيتشال الدفع ده من الشهر ده.', label: 'حذف الدفع' }
};

function askDelete(kind, id) {
  var m = DELETE_TEXT[kind];
  if (!m) return;
  openSheet({
    type: 'confirm', title: m.title, text: m.text, label: m.label,
    act: 'do-delete', data: ' data-kind="' + kind + '" data-id="' + id + '"'
  });
}

function doDelete(kind, id) {
  if (kind === 'group') {
    var gid = id;
    var sids = state.db.students.filter(function (s) { return s.groupId === gid; }).map(function (s) { return s.id; });
    state.db.groups = state.db.groups.filter(function (g) { return g.id !== gid; });
    state.db.students = state.db.students.filter(function (s) { return s.groupId !== gid; });
    state.db.sessions = state.db.sessions.filter(function (x) { return x.groupId !== gid; });
    state.db.payments = state.db.payments.filter(function (p) { return sids.indexOf(p.studentId) < 0; });
    persist();
    finishSheet('#/groups');
  } else if (kind === 'student') {
    var st = student(id);
    var backTo = st ? '#/group/' + st.groupId : '#/groups';
    state.db.students = state.db.students.filter(function (s) { return s.id !== id; });
    state.db.payments = state.db.payments.filter(function (p) { return p.studentId !== id; });
    state.db.sessions.forEach(function (x) { if (x.records) delete x.records[id]; });
    persist();
    finishSheet(backTo);
  } else if (kind === 'session') {
    var s0 = state.db.sessions.filter(function (x) { return x.id === id; })[0];
    var back = s0 ? '#/group/' + s0.groupId : '#/attendance';
    state.db.sessions = state.db.sessions.filter(function (x) { return x.id !== id; });
    persist();
    finishSheet(back);
  } else if (kind === 'payment') {
    state.db.payments = state.db.payments.filter(function (p) { return p.id !== id; });
    persist();
    finishSheet(null);
  }
  toast('تم الحذف');
}

function exportBackup() {
  var payload = {
    app: 'mudarris', version: 1, exportedAt: new Date().toISOString(),
    groups: state.db.groups, students: state.db.students,
    sessions: state.db.sessions, payments: state.db.payments
  };
  var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'daftar-almudarris-' + today() + '.json';
  document.body.appendChild(a);
  a.click();
  setTimeout(function () {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
  toast('الملف بينزل في مجلد التنزيلات');
}

function pickImport() {
  var el = document.getElementById('f-import');
  if (el) el.click();
}

function mergeList(key, incoming, added) {
  if (!Array.isArray(incoming)) return;
  var have = {};
  state.db[key].forEach(function (x) { if (x && x.id) have[x.id] = 1; });
  incoming.forEach(function (x) {
    if (!x || !x.id || have[x.id]) return;
    if ((key === 'groups' || key === 'students') && !x.name) return;
    state.db[key].push(x);
    have[x.id] = 1;
    added[key]++;
  });
}

function importFile(file) {
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function () {
    var d = null;
    try { d = JSON.parse(String(reader.result)); } catch (err) { toast('الملف مش مقروء'); return; }
    if (!d || typeof d !== 'object') { toast('الملف مش نسخة احتياطية صحيحة'); return; }
    var added = { groups: 0, students: 0, sessions: 0, payments: 0 };
    mergeList('groups', d.groups, added);
    mergeList('students', d.students, added);
    mergeList('sessions', d.sessions, added);
    mergeList('payments', d.payments, added);
    persist();
    finishSheet(null);
    var total = added.groups + added.students + added.sessions + added.payments;
    toast(total ? 'تم الاستيراد · ' + numText(total) + ' سجل جديد' : 'مفيش حاجة جديدة في الملف');
  };
  reader.onerror = function () { toast('حصلت مشكلة في قراءة الملف'); };
  reader.readAsText(file);
}

function clearAll() {
  var now = new Date().toISOString();
  TABLES.forEach(function (t) {
    state.db[t].forEach(function (r) { state.tomb[t][r.id] = { row: toRow(t, r), at: now }; });
    state.db[t] = [];
  });
  state.snap = snapshot();
  writeStore();
  finishSheet('#/groups');
  toast('تم مسح كل البيانات');
  syncNow();
}

document.addEventListener('change', function (e) {
  if (e.target && e.target.id === 'f-import' && e.target.files && e.target.files[0]) {
    importFile(e.target.files[0]);
  }
});

document.addEventListener('click', function (e) {
  var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
  if (!el) return;
  var act = el.getAttribute('data-act');

  if (act === 'overlay-close') {
    if (e.target.classList && e.target.classList.contains('overlay')) closeSheet();
    return;
  }
  if (act === 'nav') { nav(el.getAttribute('data-hash')); return; }
  if (act === 'close-sheet') { closeSheet(); return; }

  if (act === 'sheet-group') { openSheet({ type: 'group', id: el.getAttribute('data-id') || null }); return; }
  if (act === 'sheet-student') {
    openSheet({ type: 'student', id: el.getAttribute('data-id') || null, groupId: el.getAttribute('data-group') || null });
    return;
  }
  if (act === 'sheet-session') { openSheet({ type: 'session', groupId: el.getAttribute('data-group') }); return; }
  if (act === 'sheet-payment') {
    openSheet({ type: 'payment', studentId: el.getAttribute('data-student'), month: state.month });
    return;
  }
  if (act === 'sheet-settings') { openSheet({ type: 'settings' }); return; }
  if (act === 'sheet-student-account') { openSheet({ type: 'student-account' }); return; }
  if (act === 'auth-mode') {
    state.authForm = { mode: el.getAttribute('data-mode'), email: state.authForm.email, error: '', busy: false, notice: '' };
    draw();
    return;
  }
  if (act === 'auth-submit') { submitAuth(); return; }
  if (act === 'auth-google') { startGoogle(); return; }
  if (act === 'ask-delete-account') { askDeleteAccount(); return; }
  if (act === 'do-delete-account') { deleteAccount(); return; }
  if (act === 'ask-signout') {
    openSheet({
      type: 'signout', title: 'تسجيل الخروج',
      text: 'هتخرج من حسابك على الموبايل ده. بياناتك هتفضل على السيرفر، وتقدر ترجع بنفس الإيميل وكلمة السر.'
    });
    return;
  }
  if (act === 'signout') { signOut(); return; }
  if (act === 'sync-now') { syncNow(); return; }
  if (act === 'student-auth-submit') { submitStudentAuth(); return; }
  if (act === 'student-auth-mode') {
    state.studentAuth = { mode: el.getAttribute('data-mode') || 'signup', error: '', busy: false, notice: '' };
    draw();
    return;
  }
  if (act === 'student-save-profile') { submitProfile(); return; }
  if (act === 'student-join') { submitRequest(el.getAttribute('data-id')); return; }
  if (act === 'student-edit-profile') { state.editing = true; fillStudentForm(true); closeSheet(); draw(); return; }
  if (act === 'student-cancel-edit') { state.editing = false; draw(); return; }
  if (act === 'student-refresh') { refreshStudent().then(function () { toast('تم التحديث'); }); return; }
  if (act === 'req-accept') { decideRequest(el.getAttribute('data-id'), true); return; }
  if (act === 'req-decline') { decideRequest(el.getAttribute('data-id'), false); return; }
  if (act === 'req-refresh') { refreshRequests().then(function () { draw(); toast('تم التحديث'); }); return; }

  if (act === 'save-group') { saveGroup(); return; }
  if (act === 'save-student') { saveStudent(); return; }
  if (act === 'save-session') { saveSession(); return; }
  if (act === 'save-payment') { savePayment(); return; }

  if (act === 'start-session') { startSession(el.getAttribute('data-id')); return; }
  if (act === 'toggle-att') { toggleAtt(el.getAttribute('data-session'), el.getAttribute('data-student')); return; }
  if (act === 'all-present') { allPresent(el.getAttribute('data-session')); return; }

  if (act === 'month') {
    state.month = shiftMonth(state.month, Number(el.getAttribute('data-dir')));
    draw();
    return;
  }

  if (act === 'ask-delete-group') { askDelete('group', el.getAttribute('data-id')); return; }
  if (act === 'ask-delete-student') { askDelete('student', el.getAttribute('data-id')); return; }
  if (act === 'ask-delete-session') { askDelete('session', el.getAttribute('data-id')); return; }
  if (act === 'ask-delete-payment') { askDelete('payment', el.getAttribute('data-id')); return; }
  if (act === 'do-delete') { doDelete(el.getAttribute('data-kind'), el.getAttribute('data-id')); return; }

  if (act === 'ask-clear') {
    openSheet({
      type: 'confirm', title: 'مسح كل البيانات',
      text: 'هيتشال كل حاجة: المجموعات والطلاب والحضور والمدفوعات. لو محتاج تحتفظ بحاجة، اعمل نسخة احتياطية الأول.',
      label: 'مسح كل حاجة', act: 'clear-all'
    });
    return;
  }
  if (act === 'clear-all') { clearAll(); return; }

  if (act === 'export') { exportBackup(); return; }
  if (act === 'import') { pickImport(); return; }
});

function init() {
  state.month = monthKey(new Date());
  var back = oauthReturn();
  state.auth = loadAuth();
  if (state.auth) STORE = STORE_PREFIX + state.auth.user_id;
  load();

  window.addEventListener('hashchange', draw);
  window.addEventListener('popstate', function () {
    if (state.sheet) {
      state.sheet = null;
      draw();
    }
  });

  window.addEventListener('online', function () {
    updateSyncBar();
    syncNow();
  });
  window.addEventListener('offline', updateSyncBar);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') syncNow();
  });
  setInterval(function () {
    if (document.visibilityState === 'visible') syncNow();
  }, 60000);

  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(function () { });
  }
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () { });
    });
  }

  draw();

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || state.auth) return;
    var t = e.target;
    if (t && (t.id === 'f-email' || t.id === 'f-password')) {
      e.preventDefault();
      submitAuth();
    }
  });

  if (back && back.error) {
    state.authForm = { mode: 'login', email: '', error: back.error, busy: false, notice: '' };
    draw();
  }
  if (back && back.pkce) { finishPkce(back.pkce, back.verifier); return; }
  if (state.auth) { syncNow(); detectMode(); }
}

// ===== السيرفر والمزامنة =====

// ===== الحساب: إيميل وكلمة سر =====

function resetDb() {
  state.db = { v: 1, groups: [], students: [], sessions: [], payments: [] };
  state.tomb = { groups: {}, students: {}, sessions: {}, payments: {} };
  state.snap = null;
}

function loadAuth() {
  try {
    var raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    var a = JSON.parse(raw);
    if (a && a.access_token && a.user_id) return a;
  } catch (e) { }
  return null;
}

function saveAuth(a) {
  state.auth = a;
  try { localStorage.setItem(AUTH_KEY, JSON.stringify(a)); } catch (e) { }
}

function dropAuth() {
  state.auth = null;
  try { localStorage.removeItem(AUTH_KEY); } catch (e) { }
}

function authCall(path, body) {
  return fetch(SUPABASE_URL + '/auth/v1' + path, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store'
  }).then(function (res) {
    var ct = res.headers.get('content-type') || '';
    var read = ct.indexOf('json') >= 0 ? res.json() : res.text();
    return read.then(function (data) {
      if (!res.ok) {
        var err = new Error(authErrorText(data, res.status));
        err.status = res.status;
        err.data = data;
        throw err;
      }
      return data;
    }, function () {
      var err2 = new Error('حصلت مشكلة (' + res.status + ')');
      err2.status = res.status;
      throw err2;
    });
  });
}

function authErrorText(data, status) {
  var m = '';
  if (data && typeof data === 'object') m = data.msg || data.error_description || data.message || data.error || '';
  else if (typeof data === 'string') m = data;
  m = String(m || '');
  if (m.indexOf('Invalid login credentials') >= 0) return 'الإيميل أو كلمة السر غلط';
  if (m.indexOf('already registered') >= 0) return 'الإيميل ده متسجل قبل كده، سجّل الدخول';
  if (m.indexOf('Password should be') >= 0) return 'كلمة السر لازم 6 حروف أو أرقام على الأقل';
  if (m.indexOf('Unable to validate email') >= 0 || m.indexOf('invalid format') >= 0) return 'اكتب إيميل صحيح';
  if (m.indexOf('is invalid') >= 0) return 'الإيميل ده مش مقبول، اكتب إيميل حقيقي زي name@gmail.com';
  if (m.indexOf('Email not confirmed') >= 0) return 'لازم تأكد الإيميل من الرسالة اللي بعتناها الأول';
  if (m.indexOf('For security purposes') >= 0 || status === 429) return 'محاولات كتير، استنى شوية وجرب تاني';
  if (m.toLowerCase().indexOf('signups not allowed') >= 0) return 'التسجيل مقفول على السيرفر';
  return m || ('حصلت مشكلة (' + status + ')');
}

function sessionFrom(data) {
  if (!data || !data.access_token || !data.user) return null;
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token || '',
    expires_at: Math.floor(Date.now() / 1000) + (Number(data.expires_in) || 3600),
    user_id: data.user.id,
    email: data.user.email || ''
  };
}

function enterApp(s) {
  saveAuth(s);
  STORE = STORE_PREFIX + s.user_id;
  var hadBucket = false;
  try { hadBucket = !!localStorage.getItem(STORE); } catch (e) { }
  if (!hadBucket) {
    try {
      var legacy = localStorage.getItem(STORE_LEGACY);
      if (legacy) {
        localStorage.setItem(STORE, legacy);
        localStorage.removeItem(STORE_LEGACY);
        localStorage.removeItem('mudarris.code');
      }
    } catch (e) { }
  }
  resetDb();
  load();
  state.sheet = null;
  state.sync = { state: 'idle', at: 0, msg: '' };
  state.authForm = { mode: 'login', email: s.email || '', error: '', busy: false, notice: '' };
  draw();
  return syncNow().then(function () { return detectMode(); });
}

function signUp(email, password) {
  return authCall('/signup', { email: email, password: password }).then(function (data) {
    var s = sessionFrom(data);
    if (s) return enterApp(s);
    return { confirm: true };
  });
}

function signIn(email, password) {
  return authCall('/token?grant_type=password', { email: email, password: password }).then(function (data) {
    var s = sessionFrom(data);
    if (!s) throw new Error('مش قادر أفتح الجلسة');
    return enterApp(s);
  });
}

// ===== الدخول بجوجل =====

function jwtClaims(t) {
  try {
    var part = String(t).split('.')[1];
    if (!part) return {};
    part = part.replace(/-/g, '+').replace(/_/g, '/');
    while (part.length % 4) part += '=';
    var bin = atob(part);
    var json = decodeURIComponent(Array.prototype.map.call(bin, function (c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(json) || {};
  } catch (e) { return {}; }
}

function b64url(bytes) {
  var bin = '';
  new Uint8Array(bytes).forEach(function (b) { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randHex(n) {
  var a = new Uint8Array(n);
  if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
  else for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
  return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
}

function appRedirect() {
  return location.origin + location.pathname;
}

function startGoogle() {
  if (!online()) { setAuthError('محتاج نت علشان تسجل بجوجل', state.authForm.email); return; }
  try { localStorage.setItem('mudarris.back', location.hash || ''); } catch (e) { }
  var url = SUPABASE_URL + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(appRedirect());
  var verifier = randHex(32);
  try { localStorage.setItem(PKCE_KEY, verifier); } catch (e) { }
  state.authForm = { mode: state.authForm.mode, email: state.authForm.email, error: '', busy: true, notice: 'بيفتح جوجل...' };
  draw();
  if (window.crypto && crypto.subtle && crypto.subtle.digest) {
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(function (d) {
      location.href = url + '&code_challenge=' + b64url(d) + '&code_challenge_method=s256';
    }).catch(function () { location.href = url; });
  } else {
    location.href = url;
  }
}

function oauthBackHash() {
  var back = '';
  try {
    back = localStorage.getItem('mudarris.back') || '';
    localStorage.removeItem('mudarris.back');
  } catch (e) { }
  return back.indexOf('#/') === 0 ? back : '';
}

function oauthReturn() {
  var hash = location.hash || '';
  var search = location.search || '';
  var backHash = oauthBackHash();
  var p = {};

  if (hash.indexOf('access_token=') >= 0 || hash.indexOf('error=') >= 0) {
    hash.replace(/^#/, '').split('&').forEach(function (part) {
      var k = part.indexOf('=');
      if (k > 0) p[decodeURIComponent(part.slice(0, k))] = decodeURIComponent(part.slice(k + 1).replace(/\+/g, ' '));
    });
    history.replaceState(null, '', location.pathname + search + backHash);
    if (p.error) return { error: p.error_description || p.error };
    if (p.access_token) {
      var claims = jwtClaims(p.access_token);
      if (!claims.sub) return { error: 'الدخول بجوجل رجع من غير بيانات، جرب تاني' };
      saveAuth({
        access_token: p.access_token,
        refresh_token: p.refresh_token || '',
        expires_at: Math.floor(Date.now() / 1000) + (Number(p.expires_in) || 3600),
        user_id: claims.sub,
        email: claims.email || ''
      });
      return { ok: true };
    }
  }

  var errInQuery = /[?&]error=([^&]+)/.exec(search);
  if (errInQuery) {
    history.replaceState(null, '', location.pathname + backHash);
    return { error: 'الدخول بجوجل مكمّلش. جرب تاني، أو ادخل بالإيميل وكلمة السر.' };
  }

  var m = /[?&]code=([^&]+)/.exec(search);
  if (m) {
    var verifier = '';
    try { verifier = localStorage.getItem(PKCE_KEY) || ''; } catch (e) { }
    history.replaceState(null, '', location.pathname + backHash);
    if (!verifier) return { error: 'الدخول بجوجل بدأ من مكان تاني. لو التطبيق مفتوح من الأيقونة على الآيفون، افتحه من المتصفح وجرب تاني، أو ادخل بالإيميل وكلمة السر.' };
    return { pkce: decodeURIComponent(m[1]), verifier: verifier };
  }
  return null;
}

function finishPkce(code, verifier) {
  state.authForm = { mode: 'login', email: '', error: '', busy: true, notice: 'بنجيب حساب جوجل...' };
  draw();
  authCall('/token?grant_type=pkce', { auth_code: code, code_verifier: verifier }).then(function (data) {
    try { localStorage.removeItem(PKCE_KEY); } catch (e) { }
    var s = sessionFrom(data);
    if (!s) throw new Error('مش قادر أفتح الجلسة');
    return enterApp(s);
  }).then(function () {
    toast('أهلاً بيك');
  }).catch(function () {
    setAuthError('الدخول بجوجل مكمّلش، جرب تاني', '');
  });
}

function refreshSession() {
  var a = state.auth;
  if (!a || !a.refresh_token) return Promise.reject(new Error('الجلسة خلصت'));
  return authCall('/token?grant_type=refresh_token', { refresh_token: a.refresh_token }).then(function (data) {
    var s = sessionFrom(data);
    if (!s) throw new Error('الجلسة خلصت');
    s.email = s.email || a.email || '';
    saveAuth(s);
    return s;
  });
}

function onAuthLost(msg) {
  dropAuth();
  STORE = STORE_LEGACY;
  resetDb();
  state.sheet = null;
  state.sync = { state: 'idle', at: 0, msg: '' };
  state.authForm = { mode: 'login', email: '', error: msg || 'الجلسة خلصت، سجّل الدخول تاني', busy: false, notice: '' };
  draw();
}

function signOut() {
  var a = state.auth;
  dropAuth();
  STORE = STORE_LEGACY;
  resetDb();
  state.mode = '';
  state.sstate = null;
  state.sgroups = [];
  state.reqs = [];
  state.editing = false;
  state.studentForm = { name: '', phone: '', grade: '', error: '', busy: false };
  state.studentAt = 0;
  state.sheet = null;
  state.sync = { state: 'idle', at: 0, msg: '' };
  state.authForm = { mode: 'login', email: (a && a.email) || '', error: '', busy: false, notice: 'خرجت من حسابك. بياناتك محفوظة، وتقدر ترجع بنفس الإيميل.' };
  draw();
  if (a && a.access_token) {
    fetch(SUPABASE_URL + '/auth/v1/logout', {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + a.access_token },
      cache: 'no-store'
    }).catch(function () { });
  }
}

function setAuthError(msg, email) {
  state.authForm = { mode: state.authForm.mode, email: email || state.authForm.email, error: msg, busy: false, notice: '' };
  draw();
}

function submitAuth() {
  var emailEl = document.getElementById('f-email');
  var passEl = document.getElementById('f-password');
  var email = String((emailEl && emailEl.value) || '').trim().toLowerCase();
  var pass = String((passEl && passEl.value) || '');
  var mode = state.authForm.mode;

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setAuthError('اكتب إيميل صحيح', email); return; }
  if (pass.length < 6) { setAuthError('كلمة السر لازم 6 حروف أو أرقام على الأقل', email); return; }
  if (!online()) { setAuthError('محتاج نت مرة واحدة علشان تسجل الدخول', email); return; }

  state.authForm = { mode: mode, email: email, error: '', busy: true, notice: '' };
  draw();

  (mode === 'signup' ? signUp(email, pass) : signIn(email, pass)).then(function (r) {
    if (r && r.confirm) {
      state.authForm = {
        mode: 'login', email: email, error: '', busy: false,
        notice: 'بعتنا رسالة تأكيد على ' + email + '. افتحها واضغط على التأكيد، وبعدها سجّل الدخول من هنا.'
      };
      draw();
      return;
    }
    toast(mode === 'signup' ? 'تم إنشاء الحساب' : 'أهلاً بيك');
  }).catch(function (err) {
    setAuthError((err && err.message) || 'حصلت مشكلة', email);
  });
}

function online() {
  return navigator.onLine !== false;
}

// كل صف في نفس الجدول بيتطلع بنفس الأعمدة بالظبط، لأن السيرفر بيرفض الدفعة كلها لو الأعمدة مختلفة
function toRow(t, r) {
  var now = new Date().toISOString();
  var row = {
    id: r.id,
    created_at: r.created_at || r.createdAt || now,
    updated_at: r.updated_at || r.updatedAt || now,
    deleted: !!r.deleted
  };
  if (t === 'groups') {
    row.name = r.name || '';
    row.fee = Number(r.fee) || 0;
    row.grade = r.grade || '';
    row.capacity = Number(r.capacity) || 20;
  } else if (t === 'students') {
    row.group_id = r.group_id || r.groupId || null;
    row.name = r.name || '';
    row.phone = r.phone || '';
    row.guardian_phone = r.guardian_phone || r.guardianPhone || '';
    row.grade = r.grade || '';
    row.invite_code = r.invite_code || r.inviteCode || null;
  } else if (t === 'sessions') {
    row.group_id = r.group_id || r.groupId || null;
    row.date = r.date || null;
    row.records = r.records || {};
  } else {
    row.group_id = r.group_id || r.groupId || null;
    row.student_id = r.student_id || r.studentId || null;
    row.month = r.month || '';
    row.amount = Number(r.amount) || 0;
    row.date = r.date || null;
    row.note = r.note || '';
  }
  return row;
}

function fromRow(t, row) {
  if (t === 'groups') {
    return { id: row.id, name: row.name, fee: Number(row.fee) || 0, grade: row.grade || '', capacity: Number(row.capacity) || 20, createdAt: row.created_at, updatedAt: row.updated_at };
  }
  if (t === 'students') {
    return { id: row.id, groupId: row.group_id, name: row.name, phone: row.phone || '', guardianPhone: row.guardian_phone || '', grade: row.grade || '', inviteCode: row.invite_code || '', studentUserId: row.student_user_id || '', joinedAt: row.joined_at || null, createdAt: row.created_at, updatedAt: row.updated_at };
  }
  if (t === 'sessions') {
    return { id: row.id, groupId: row.group_id, date: row.date, records: row.records || {}, createdAt: row.created_at, updatedAt: row.updated_at };
  }
  return {
    id: row.id, groupId: row.group_id, studentId: row.student_id, month: row.month,
    amount: Number(row.amount) || 0, date: row.date, note: row.note || '',
    createdAt: row.created_at, updatedAt: row.updated_at
  };
}

function ensureToken() {
  var a = state.auth;
  if (!a) return Promise.reject(new Error('مش مسجل دخول'));
  if (!a.expires_at || a.expires_at - 90 > Math.floor(Date.now() / 1000)) return Promise.resolve();
  if (!online()) return Promise.resolve();
  return refreshSession().catch(function (err) {
    if (err && (err.status === 400 || err.status === 401)) {
      onAuthLost('الجلسة خلصت، سجّل الدخول تاني');
      throw err;
    }
    return null;
  });
}

function api(method, path, body, prefer, retried) {
  if (!state.auth) return Promise.reject(new Error('مش مسجل دخول'));

  return ensureToken().then(function () {
    var headers = {
      apikey: SUPABASE_KEY,
      Authorization: 'Bearer ' + state.auth.access_token
    };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (prefer) headers.Prefer = prefer;

    return fetch(SUPABASE_URL + '/rest/v1' + path, {
      method: method,
      headers: headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store'
    });
  }).then(function (res) {
    if (res.status === 401 && !retried) {
      return refreshSession().then(function () {
        return api(method, path, body, prefer, true);
      }, function (err) {
        if (err && (err.status === 400 || err.status === 401)) onAuthLost('الجلسة خلصت، سجّل الدخول تاني');
        throw err;
      });
    }
    if (!res.ok) {
      return res.text().then(function (txt) {
        var msg = 'HTTP ' + res.status;
        try { msg = JSON.parse(txt).message || msg; } catch (e) { }
        var err = new Error(msg);
        err.status = res.status;
        throw err;
      });
    }
    if (res.status === 204) return null;
    var ct = res.headers.get('content-type') || '';
    if (ct.indexOf('json') < 0) return null;
    return res.json();
  });
}

function rpc(fn, args) {
  return api('POST', '/rpc/' + fn, args || {});
}

function pushAll() {
  var jobs = TABLES.map(function (t) {
    var rows = state.db[t].map(function (r) { return toRow(t, r); });
    var live = {};
    state.db[t].forEach(function (r) { live[r.id] = true; });
    Object.keys(state.tomb[t]).forEach(function (id) {
      if (live[id]) { delete state.tomb[t][id]; return; }
      var item = state.tomb[t][id];
      var row = toRow(t, item.row || {});
      row.id = id;
      row.deleted = true;
      row.updated_at = item.at || row.updated_at;
      rows.push(row);
    });
    if (!rows.length) return Promise.resolve();
    return api('POST', '/' + t + '?on_conflict=id', rows, 'resolution=merge-duplicates,return=minimal');
  });
  return Promise.all(jobs);
}

function mergeTable(t, rows) {
  var changed = false;
  var byId = {};
  var serverById = {};
  state.db[t].forEach(function (r) { byId[r.id] = r; });
  rows.forEach(function (row) { serverById[row.id] = row; });

  var keep = [];
  state.db[t].forEach(function (rec) {
    var row = serverById[rec.id];
    if (!row) { keep.push(rec); return; }
    var sUp = Date.parse(row.updated_at) || 0;
    var lUp = Date.parse(rec.updatedAt) || 0;
    if (row.deleted) {
      if (sUp >= lUp) {
        state.tomb[t][rec.id] = { row: toRow(t, rec), at: row.updated_at };
        changed = true;
        return;
      }
      keep.push(rec);
      return;
    }
    if (sUp > lUp) {
      keep.push(fromRow(t, row));
      changed = true;
    } else {
      keep.push(rec);
    }
  });

  rows.forEach(function (row) {
    if (row.deleted) {
      if (!state.tomb[t][row.id]) {
        var copy = {};
        ['id', 'group_id', 'student_id', 'name', 'phone', 'fee', 'date', 'records', 'month', 'amount', 'note', 'created_at', 'updated_at'].forEach(function (k) {
          if (row[k] !== undefined && row[k] !== null) copy[k] = row[k];
        });
        copy.deleted = true;
        state.tomb[t][row.id] = { row: copy, at: row.updated_at };
      }
      return;
    }
    if (!byId[row.id]) {
      if (state.tomb[t][row.id]) delete state.tomb[t][row.id];
      keep.push(fromRow(t, row));
      changed = true;
    }
  });

  state.db[t] = keep;
  return changed;
}

function pullAll() {
  return Promise.all(TABLES.map(function (t) {
    return api('GET', '/' + t + '?select=*').then(function (rows) {
      return { table: t, rows: rows || [] };
    });
  })).then(function (all) {
    var changed = false;
    all.forEach(function (item) {
      if (mergeTable(item.table, item.rows)) changed = true;
    });
    if (changed) {
      state.snap = snapshot();
      writeStore();
      draw();
    }
  });
}

var syncTimer = null;
var syncing = false;

function queueSync() {
  if (!state.auth || !online()) {
    updateSyncBar();
    return;
  }
  clearTimeout(syncTimer);
  syncTimer = setTimeout(function () { syncNow(); }, 1500);
}

function syncNow() {
  if (!state.auth) {
    updateSyncBar();
    return Promise.resolve();
  }
  if (state.mode === 'student') return refreshStudent();
  if (!online()) {
    state.sync = { state: 'offline', at: state.sync.at, msg: '' };
    updateSyncBar();
    return Promise.resolve();
  }
  if (syncing) return Promise.resolve();

  syncing = true;
  state.sync = { state: 'busy', at: state.sync.at, msg: '' };
  updateSyncBar();

  var pushErr = null;
  return pushAll()
    .then(function () { pushErr = null; }, function (err) { pushErr = err; })
    .then(function () { return pullAll(); })
    .then(function () {
      if (pushErr) throw pushErr;
      state.sync = { state: 'ok', at: Date.now(), msg: '' };
    })
    .catch(function (err) {
      state.sync = { state: 'error', at: state.sync.at, msg: serverErrorText(err) };
    })
    .then(function () {
      syncing = false;
      updateSyncBar();
      if (state.mode === 'teacher') refreshRequests();
      if (state.sheet && state.sheet.type === 'settings') {
        lastSheetKey = '';
        draw();
      }
    });
}

function serverErrorText(err) {
  var m = String((err && err.message) || '');
  if (m.indexOf('Could not find the table') >= 0) return 'السيرفر لسه مش متظبط';
  if (m.indexOf('permission denied') >= 0) return 'السيرفر محتاج ملف SQL الجديد';
  if (m.indexOf('does not exist') >= 0 || m.indexOf('Could not find the function') >= 0) return 'السيرفر محتاج ملف SQL الجديد';
  if (err && err.status === 401) return 'الجلسة خلصت، سجّل الدخول تاني';
  if (m.indexOf('Failed to fetch') >= 0) return 'مش قادر أوصل للسيرفر';
  return m || 'حصلت مشكلة في المزامنة';
}

function timeAgo(ts) {
  if (!ts) return 'لسه';
  var d = Math.round((Date.now() - ts) / 1000);
  if (d < 40) return 'دلوقتي';
  if (d < 3600) return 'من ' + Math.round(d / 60) + ' دقيقة';
  return new Date(ts).toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' });
}

function syncBarHTML() {
  if (!state.auth) return '';
  var s = state.sync;
  if (s.state === 'busy') return '<div class="syncbar"><span class="dot"></span>بيحفظ على السيرفر...</div>';
  if (s.state === 'error') return '<button class="syncbar err" data-act="sheet-settings"><span class="dot"></span>مش متزامن · ' + esc(s.msg) + '</button>';
  if (!online()) return '<button class="syncbar" data-act="sheet-settings"><span class="dot"></span>من غير إنترنت · البيانات محفوظة على الموبايل</button>';
  if (s.state === 'ok') return '<button class="syncbar ok" data-act="sheet-settings"><span class="dot"></span>متزامن · ' + timeAgo(s.at) + '</button>';
  return '<button class="syncbar" data-act="sheet-settings"><span class="dot"></span>جاهز للمزامنة</button>';
}

function syncLineHTML() {
  var s = state.sync;
  if (!state.auth) return 'مش مسجل دخول';
  if (!online()) return 'من غير إنترنت · آخر مزامنة ' + timeAgo(s.at);
  if (s.state === 'busy') return 'بيزامن دلوقتي...';
  if (s.state === 'error') return 'آخر محاولة فشلت: ' + esc(s.msg);
  if (s.state === 'ok') return 'متزامن · آخر مزامنة ' + timeAgo(s.at);
  return 'جاهز للمزامنة';
}

function updateSyncBar() {
  var el = document.getElementById('syncbar');
  if (el) el.innerHTML = syncBarHTML();
}

init();
