'use strict';

var STORE = 'mudarris.v1';

var state = {
  db: { v: 1, groups: [], students: [], sessions: [], payments: [] },
  month: '',
  sheet: null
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
    if (!raw) return;
    var d = JSON.parse(raw);
    if (!d || typeof d !== 'object') return;
    state.db = {
      v: 1,
      groups: Array.isArray(d.groups) ? d.groups : [],
      students: Array.isArray(d.students) ? d.students : [],
      sessions: Array.isArray(d.sessions) ? d.sessions : [],
      payments: Array.isArray(d.payments) ? d.payments : []
    };
  } catch (e) { }
}

function persist() {
  try {
    localStorage.setItem(STORE, JSON.stringify(state.db));
  } catch (e) {
    toast('مساحة التخزين على الموبايل اتملّت');
  }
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
  return { name: 'groups' };
}
function nav(hash) {
  if (location.hash === hash) draw();
  else location.hash = hash;
}

var lastSheetKey = '';
function draw() {
  var v = parseHash();
  var html;
  if (v.name === 'group') html = viewGroup(v.id);
  else if (v.name === 'student') html = viewStudent(v.id);
  else if (v.name === 'session') html = viewSession(v.id);
  else if (v.name === 'attendance') html = viewAttendance();
  else if (v.name === 'payments') html = v.id ? viewGroupPayments(v.id) : viewPayments();
  else html = viewGroups();

  document.getElementById('app').innerHTML = html + tabbar(v.name);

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

  var items = [
    { key: 'groups', label: 'المجموعات', icon: I.users, hash: '#/groups' },
    { key: 'attendance', label: 'الحضور', icon: I.check, hash: '#/attendance' },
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

  var html = topbar('دفتر المدرس', fmtDate(today()), null, 'sheet-backup', I.more);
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
    return '<button class="row-card" data-act="nav" data-hash="#/group/' + g.id + '">' +
      '<div class="avatar">' + esc(initial(g.name)) + '</div>' +
      '<div class="row-main"><div class="row-title">' + esc(g.name) + '</div>' +
      '<div class="row-sub">' + numText(n) + ' طالب · ' + money(g.fee) + ' في الشهر</div></div>' +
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

  var html = topbar(g.name, numText(list.length) + ' طالب · ' + money(g.fee) + ' في الشهر',
    '#/groups', 'sheet-group', I.more, ' data-id="' + g.id + '"');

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
    '<div class="row-sub">' + (s.phone ? esc(s.phone) : 'من غير رقم تليفون') + '</div></div>' +
    (s.phone ? '<a class="icon-btn" href="tel:' + esc(s.phone) + '">' + I.phone + '</a>' : '') +
    '</div>' +
    '<div class="stat-grid">' +
    '<div><b>' + numText(a.present) + '</b><span>حضر</span></div>' +
    '<div><b>' + numText(a.absent) + '</b><span>غاب</span></div>' +
    '<div><b>' + numText(pct) + '%</b><span>نسبة الحضور</span></div>' +
    '</div></div>';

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
    '<label class="field"><span>الاشتراك الشهري للطالب (ج.م)</span>' +
    '<input id="f-fee" type="text" inputmode="decimal" placeholder="200" value="' + (g ? esc(g.fee) : '') + '"></label>' +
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

function sheetBackup() {
  var d = state.db;
  var body = '<p class="row-sub" style="margin-bottom:14px;white-space:normal;font-size:13.5px">البيانات محفوظة على الموبايل ده بس. خد نسخة كل فترة، ولو غيّرت الموبايل رجّعها بالاستيراد.</p>' +
    '<div class="mini">' +
    miniBlock(numText(d.groups.length), 'مجموعة') +
    miniBlock(numText(d.students.length), 'طالب') +
    miniBlock(numText(d.sessions.length), 'حصة') +
    miniBlock(numText(d.payments.length), 'دفعة') + '</div>' +
    '<button class="btn primary block" data-act="export">' + I.download + 'تصدير نسخة احتياطية</button>' +
    '<button class="btn ghost block mt" data-act="import">' + I.upload + 'استيراد من ملف</button>' +
    '<div class="hint" style="margin-top:12px">الاستيراد بيضيف اللي مش موجود، ومش بيمسح أي حاجة عندك.</div>' +
    '<button class="btn danger block" style="margin-top:14px" data-act="ask-clear">مسح كل البيانات</button>' +
    '<input id="f-import" type="file" accept="application/json,.json" hidden>';
  return sheetWrap('النسخة الاحتياطية', body);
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
  if (sh.type === 'backup') return sheetBackup();
  if (sh.type === 'confirm') return sheetConfirm(sh);
  return '';
}

function saveGroup() {
  var name = (document.getElementById('f-name').value || '').trim();
  var fee = toNumber(document.getElementById('f-fee').value);
  if (!name) { toast('اكتب اسم المجموعة'); return; }
  var sh = state.sheet;
  if (sh.id) {
    var g = group(sh.id);
    if (g) { g.name = name; g.fee = fee; }
    persist();
    finishSheet(null);
    toast('تم التعديل');
  } else {
    var ng = { id: uid(), name: name, fee: fee, createdAt: new Date().toISOString() };
    state.db.groups.push(ng);
    persist();
    finishSheet('#/group/' + ng.id);
    toast('تمت إضافة المجموعة');
  }
}

function saveStudent() {
  var name = (document.getElementById('f-name').value || '').trim();
  var phone = (document.getElementById('f-phone').value || '').trim();
  if (!name) { toast('اكتب اسم الطالب'); return; }
  var sh = state.sheet;
  if (sh.id) {
    var s = student(sh.id);
    if (s) { s.name = name; s.phone = phone; }
    persist();
    finishSheet(null);
    toast('تم التعديل');
  } else {
    if (!sh.groupId || !group(sh.groupId)) { toast('مش لاقي المجموعة'); return; }
    var ns = { id: uid(), groupId: sh.groupId, name: name, phone: phone, createdAt: new Date().toISOString() };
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
  state.db = { v: 1, groups: [], students: [], sessions: [], payments: [] };
  persist();
  finishSheet('#/groups');
  toast('تم مسح كل البيانات');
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
  if (act === 'sheet-backup') { openSheet({ type: 'backup' }); return; }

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
  load();
  if (!location.hash) history.replaceState(null, '', '#/groups');

  window.addEventListener('hashchange', draw);
  window.addEventListener('popstate', function () {
    if (state.sheet) {
      state.sheet = null;
      draw();
    }
  });

  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(function () { });
  }
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { });
    });
  }
  draw();
}

init();
