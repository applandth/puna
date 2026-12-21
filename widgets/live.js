// Live "แต่งเอง" widget: a browser port of WidgetUi.custom() and the renderers it reuses (HabitWidget.kt).
// Same palette rules (Pal.of), same slot sizing (need / grow / ＋ box), same share-code format as WidgetCfg.export,
// so a code copied here pastes into the app. Sample data mirrors WidgetFitTest's seed.
'use strict';
const LIVE = (() => {
  // ---------- sample data ----------
  const TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
  const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const key = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'], DS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  const MS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const HABITS = [
    { id: 'a', name: 'ดื่มน้ำ', icon: '💧', target: 8, step: 1, unit: 'แก้ว', time: '08:00 +6', first: '08:00', streak: 4 },
    { id: 'b', name: 'อ่านหนังสือก่อนนอนอย่างน้อยยี่สิบหน้าทุกวัน', icon: '📖', target: 20, step: 5, unit: 'หน้า', time: '21:00', first: '21:00', streak: 9 },
    { id: 'c', name: 'ออกกำลังกาย', icon: '🏃', target: 30, step: 10, unit: 'นาที', weekly: 3, streak: 2 },
    { id: 'd', name: 'สวดมนต์', icon: '🙏', target: 1, step: 1, unit: 'ครั้ง', time: '05:30 +1', first: '05:30', streak: 1 },
    { id: 'e', name: 'เลิกน้ำหวาน', icon: '🥤', target: 1, step: 1, unit: 'แก้ว', quit: 1, clean: 6 },
    { id: 'f', name: 'เดิน', icon: '🚶', target: 10000, step: 1000, unit: 'ก้าว', streak: 1 },
    { id: 'g', name: 'นั่งสมาธิ', icon: '🧘', target: 15, step: 5, unit: 'นาที', streak: 0 },
  ];
  const HAB = Object.fromEntries(HABITS.map(h => [h.id, h]));
  const counts = { a: 5, b: 20, c: 0, d: 2, e: 1, f: 3000, g: 0 };
  const PLANS = [
    { id: 'p1', type: 'task', title: 'จ่ายค่าไฟ', date: add(TODAY, -2), repeat: 'none' },
    { id: 'p2', type: 'appt', title: 'หาหมอฟันที่คลินิกใกล้บ้าน', date: TODAY, time: '15:00', place: 'คลินิก', repeat: 'none' },
    { id: 'p3', type: 'activity', title: 'ซ้อมฟุตบอล', date: add(TODAY, -7), time: '17:00', repeat: 'weekly' },
    { id: 'p4', type: 'task', title: 'ส่งรายงาน', date: add(TODAY, 1), time: '09:00', repeat: 'none' },
    { id: 'p5', type: 'task', title: 'ประชุมทีม', date: TODAY, repeat: 'daily' },
  ];
  const planDone = new Set();
  let periodToday = false;

  // ---------- habits today ----------
  const level = (h, n) => h.quit ? (n <= h.quit ? 'clean' : 'slip') : n >= h.target * 2 ? 'double' : n > h.target ? 'over' : n >= h.target ? 'done' : n > 0 ? 'partial' : 'none';
  const EMO = { done: '🎉', over: '🌟', double: '👑', clean: '😇' };
  const weekHits = h => (counts[h.id] >= h.target ? 1 : 0);
  function item(h, p) {
    const n = counts[h.id], lv = level(h, n);
    if (h.quit) { const ok = lv === 'clean'; return { h, done: ok, pct: 100, cnt: '' + n, unit: `/${h.quit} ${h.unit} วันนี้`, sub: `ไม่พลาดมา ${h.clean} วัน`, badge: ok ? EMO.clean : '', cntColor: !ok ? p.danger : n > 0 ? p.sun : p.fg, ringColor: ok ? p.accent : p.danger }; }
    if (h.weekly) { const hits = weekHits(h), met = hits >= h.weekly; return { h, done: met, pct: hits * 100 / h.weekly, cnt: '' + hits, unit: `/${h.weekly} สัปดาห์นี้`, sub: n > 0 ? `วันนี้ ${n}/${h.target} ${h.unit}` : `สัปดาห์ละ ${h.weekly} วัน`, badge: met ? EMO.done : '', cntColor: met ? p.accent : p.fg, ringColor: p.accent }; }
    return { h, done: n >= h.target, pct: Math.min(100, n * 100 / h.target), cnt: '' + n, unit: `/${h.target} ${h.unit}`, sub: h.time || 'ทั้งวัน', badge: EMO[lv] || '', cntColor: n >= h.target ? p.accent : p.fg, ringColor: p.accent };
  }
  function items(p) {
    return HABITS.map(h => item(h, p)).sort((x, y) => (x.done - y.done) || (!!x.h.quit - !!y.h.quit) || (x.h.first || '99').localeCompare(y.h.first || '99'));
  }
  const shownItems = (cfg, p) => items(p).filter(it => !(cfg.hideDone && it.done));
  const scored = () => HABITS.filter(h => !h.weekly);
  const okToday = h => { const lv = level(h, counts[h.id]); return ['done', 'over', 'double', 'clean'].includes(lv); };
  function headline() {
    const s = scored(), done = s.filter(okToday).length;
    if (done === s.length) return 'ครบทุกอย่างแล้ว 🎉';
    if (s.filter(h => !h.quit).every(h => counts[h.id] === 0)) return 'ยังไม่เริ่มเลย 😴';
    if (done * 10 >= s.length * 6) return 'อีกนิดเดียว 🔥';
    return 'วันนี้ 💪';
  }
  function cheer() {
    const b = scored().filter(h => !h.quit);
    const ratio = b.reduce((a, h) => a + Math.min(1, counts[h.id] / h.target), 0) / b.length;
    if (b.every(okToday)) return 'ครบแล้ววันนี้ เก่งมาก 🎉';
    if (ratio === 0) return 'เริ่มทีละนิดก็พอ วันนี้ยังอีกยาว 🌱';
    if (ratio >= .6) return 'อีกนิดเดียว สู้ ๆ 🔥';
    return 'ไม่ต้องสมบูรณ์แบบ ขอแค่ไม่หยุด 💚';
  }

  // ---------- plans / period ----------
  const occurs = (pl, d) => pl.repeat === 'daily' ? d >= pl.date : pl.repeat === 'weekly' ? d >= pl.date && d.getDay() === pl.date.getDay() : key(pl.date) === key(d);
  const isDone = (pl, d) => planDone.has(pl.id + '|' + key(d));
  function agendaList(ahead = 7) {
    const out = [];
    PLANS.filter(pl => pl.type === 'task' && pl.repeat === 'none' && pl.date < TODAY && !isDone(pl, pl.date)).forEach(pl => out.push({ pl, d: pl.date }));
    for (let i = 0; i <= ahead; i++) { const d = add(TODAY, i); PLANS.filter(pl => occurs(pl, d)).sort((a, b) => (a.time || '99').localeCompare(b.time || '99')).forEach(pl => out.push({ pl, d })); }
    return out;
  }
  const ICON = { task: '✅', activity: '🎯', appt: '📌' };
  function nextPlans(max) {
    const now = new Date(), hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, out = [];
    for (let i = 0; i <= 1; i++) {
      const d = add(TODAY, i);
      PLANS.filter(pl => occurs(pl, d) && !isDone(pl, d)).sort((a, b) => (a.time || '99').localeCompare(b.time || '99')).filter(pl => i > 0 || !pl.time || pl.time >= hm)
        .forEach(pl => { if (out.length < max) out.push(`${ICON[pl.type]} ${i ? 'พรุ่งนี้ ' : ''}${pl.time ? pl.time + ' ' : ''}${pl.title}`); });
    }
    return out;
  }
  const nextPlan = () => nextPlans(1)[0] || null;
  const cycle = () => periodToday ? { inPeriod: true, day: 1, len: 5, cycle: 28, next: add(TODAY, 28) } : { inPeriod: false, day: 20, len: 5, cycle: 28, next: add(TODAY, 9) };
  function periodMark(d) {
    const off = Math.round((d - TODAY) / 864e5), ci = cycle(), nx = Math.round((ci.next - TODAY) / 864e5);
    if (periodToday && off >= 0 && off < 1) return 'on';
    if ([-75, -47, -19].some(s => off >= s && off < s + 5)) return 'on';
    if (off >= nx && off < nx + 5) return 'pred';
    if (off >= nx - 19 && off <= nx - 14) return 'fert';
    return '';
  }
  function periodLine() { const ci = cycle(); if (ci.inPeriod) return `🩸 วันที่ ${ci.day} ของประจำเดือน`; const n = Math.round((ci.next - TODAY) / 864e5); return n === 0 ? '🩸 คาดว่ามาวันนี้' : `🩸 คาดว่ามาในอีก ${n} วัน`; }

  // ---------- frequency levels (deterministic history + today's live counts) ----------
  function todayLevel(h) { const n = counts[h.id]; if (h.quit) return n <= h.quit ? 3 : 5; return n === 0 ? 0 : n >= h.target * 2 ? 4 : n >= h.target ? 3 : n * 2 < h.target ? 1 : 2; }
  function habitLevel(h, d) {
    const i = Math.round((TODAY - d) / 864e5); if (i < 0) return -2; if (i > 90) return -1; if (i === 0) return todayLevel(h);
    const k = i * 7 % 11;
    switch (h.id) { case 'a': return k > 8 ? 4 : k > 2 ? 3 : k > 0 ? 1 : 0; case 'd': return k % 2 === 0 ? 3 : 0; case 'f': return k > 5 ? 3 : 0; case 'e': return k % 5 === 0 ? 5 : 3; default: return 0; }
  }
  function allLevel(d, only) {
    const i = Math.round((TODAY - d) / 864e5); if (i < 0) return -2; if (i > 90) return -1;
    const hs = HABITS.filter(only), done = hs.filter(h => habitLevel(h, d) >= 3 && habitLevel(h, d) !== 5).length;
    return done === 0 ? 0 : Math.min(4, Math.ceil(done * 4 / Math.max(3, hs.length / 2)));
  }

  // ---------- palette (Pal.of) ----------
  const BASE = {
    light: { bg: '#F4F6FA', surface: '#FFFFFF', fg: '#0B1428', muted: '#5B667A', line: '#E3E8EF', accent: '#2453D4', soft: '#DEE7FA', sun: '#16B07F', danger: '#B4412F' },
    dark: { bg: '#0B1428', surface: '#131E36', fg: '#E4EAF5', muted: '#93A0B8', line: '#24304A', accent: '#6E95F2', soft: '#1A2A4D', sun: '#16B07F', danger: '#EE7B66' },
  };
  const C = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
  const mix = (a, b, t) => [0, 1, 2].map(i => Math.round(a[i] * t + b[i] * (1 - t))).concat(255);
  const A = (c, a) => [c[0], c[1], c[2], a | 0];
  const css = c => `rgba(${c[0]},${c[1]},${c[2]},${(c[3] / 255).toFixed(3)})`;
  const solid = (c, under = [128, 128, 128]) => c[3] >= 253 ? c : mix(c, under, c[3] / 255);
  const lum = c => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
  function pal(cfg, sysMode) {
    const night = cfg.mode === 'dark' || (cfg.mode !== 'light' && sysMode === 'dark');
    const b = BASE[night ? 'dark' : 'light'], p = {}; for (const k in b) p[k] = C(b[k]);
    if (/^#[0-9A-Fa-f]{6}$/.test(cfg.accent || '')) { p.accent = C(cfg.accent); p.soft = mix(p.accent, p.surface, night ? .28 : .16); }
    const pct = Math.max(0, Math.min(100, +cfg.bg));
    if (cfg.ink === 'light') Object.assign(p, { fg: [255, 255, 255, 255], muted: [255, 255, 255, 215], surface: [0, 0, 0, 70], danger: mix(p.danger, [255, 255, 255], .45), soft: A(mix(p.accent, [0, 0, 0], .55), 150), line: [255, 255, 255, 80], accent: mix(p.accent, [255, 255, 255], .55) });
    else if (cfg.ink === 'dark') Object.assign(p, { fg: C('#111111'), muted: [30, 30, 30, 200], surface: [255, 255, 255, 150], soft: A(mix(p.accent, [255, 255, 255], .35), 150), line: [0, 0, 0, 45], accent: mix(p.accent, [0, 0, 0], .75) });
    else if (pct < 100) { p.surface = A(p.surface, 140 + pct * 115 / 100); p.soft = A(p.soft, 150 + pct * 105 / 100); }
    p.bg = A(p.bg, pct * 255 / 100);
    return p;
  }
  function fills(p) {
    const sf = solid(p.surface, lum(p.fg) > .5 ? [40, 40, 40] : [235, 235, 235]), ln = solid(p.line, sf);
    return [ln, mix(p.accent, sf, .3), mix(p.accent, sf, .55), mix(p.accent, sf, .8), p.accent, mix(p.danger, sf, .75)];
  }
  const emptyC = p => { const f = fills(p)[0]; return mix(f, solid(p.surface, f), .5); };

  // ---------- drawing helpers ----------
  let TS = 1; // text-size setting
  const E = (tag, cls, style, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (style) e.style.cssText = style; if (text != null) e.textContent = text; return e; };
  const fz = (e, dp, abs) => { e.style.fontSize = (abs ? dp : dp * TS) + 'px'; return e; };
  const MEAS = document.createElement('canvas').getContext('2d');
  const FONT = '"Noto Sans Thai","Sarabun",Roboto,system-ui,sans-serif';
  const fits = (t, dp, w, bold = true) => { MEAS.font = `${bold ? 700 : 400} ${dp * TS}px ${FONT}`; return MEAS.measureText(t).width <= w - 1; };
  function ring(size, pct, color, p, label, labelDp, labelColor) {
    const d = E('div', 'lw-ring', `width:${size}px;height:${size}px`);
    const sw = Math.max(3, size * .1), r = (size - sw) / 2, c = 2 * Math.PI * r, mid = size / 2;
    d.innerHTML = `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${mid}" cy="${mid}" r="${r}" fill="none" stroke="${css(p.line)}" stroke-width="${sw}"/>` +
      `<circle cx="${mid}" cy="${mid}" r="${r}" fill="none" stroke="${css(color)}" stroke-width="${sw}" stroke-dasharray="${(c * Math.max(0, Math.min(100, pct)) / 100).toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 ${mid} ${mid})"/></svg>`;
    const l = E('span', 'lw-ringlabel', `font-size:${labelDp}px;color:${css(labelColor || p.fg)}`, label); d.append(l);
    d.setSize = s => { d.style.width = d.style.height = s + 'px'; d.firstChild.setAttribute('width', s); d.firstChild.setAttribute('height', s); };
    d.setSize(size);
    return d;
  }
  const halves = (el, id) => { const L = E('div', 'lw-tap l'), R = E('div', 'lw-tap r'); L.dataset.dec = id; R.dataset.inc = id; L.title = 'ลด'; R.title = 'เพิ่ม'; el.append(L, R); };
  // keep dropping things until the content fits the box (the browser's version of natH)
  const tooTall = (c, h) => c.offsetHeight > h + .5;
  function fitSteps(c, h, steps) { for (const s of steps) { if (!tooTall(c, h)) return; s(); } }
  function canvasOf(wDp, hDp) {
    const cv = E('canvas'), k = (window.devicePixelRatio || 1) * 2;
    cv.width = Math.max(1, Math.round(wDp * k)); cv.height = Math.max(1, Math.round(hDp * k));
    cv.style.width = wDp + 'px'; cv.style.height = hDp + 'px'; const g = cv.getContext('2d'); g.scale(k, k); return [cv, g];
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
  function strip(p, wDp, hDp, counts, lev) {
    const gap = 2, cell = Math.min(hDp, 16); if (cell < 4) return null;
    const days = Math.max(1, Math.floor((wDp + gap) / (cell + gap))), bw = days * (cell + gap) - gap;
    const [cv, g] = canvasOf(bw, cell), f = fills(p); let n = 0;
    for (let i = 0; i < days; i++) { const d = add(TODAY, -(days - 1 - i)), lv = lev(d); if (counts(lv)) n++; g.fillStyle = css(lv < 0 ? emptyC(p) : f[lv]); rr(g, i * (cell + gap), 0, cell, cell, Math.min(3, cell / 4)); g.fill(); }
    return { cv, weeks: 0, n };
  }
  function grid(p, wDp, hDp, counts, lev) {
    if (wDp < 30 || hDp < 6) return null;
    const gap = 2, months = hDp >= 7 * 6 + 12, gridH = hDp - (months ? 12 : 0), cell = Math.min((gridH + gap) / 7 - gap, Math.max(14, (wDp - 14 + gap) / 12 - gap), 26);
    if (cell < 4) return strip(p, wDp, hDp, counts, lev);
    const labels = wDp >= 180 && cell >= 7, left = labels ? 14 : 0;
    const weeks = Math.max(1, Math.min(53, Math.floor((wDp - left + gap) / (cell + gap))));
    const bw = Math.min(wDp, left + weeks * (cell + gap) - gap), bh = (months ? 12 : 0) + 7 * (cell + gap) - gap;
    const [cv, g] = canvasOf(bw, bh), f = fills(p), top = months ? 12 : 0;
    g.font = `8.5px ${FONT}`; g.fillStyle = css(p.muted);
    if (labels) [[1, 'จ'], [3, 'พ'], [5, 'ศ']].forEach(([r, s]) => g.fillText(s, 0, top + r * (cell + gap) + cell * .8));
    const start = add(TODAY, -TODAY.getDay() - (weeks - 1) * 7); let n = 0, last = -9;
    for (let wk = 0; wk < weeks; wk++) for (let r = 0; r < 7; r++) {
      const d = add(start, wk * 7 + r), x = left + wk * (cell + gap), y = top + r * (cell + gap);
      if (months && d.getDate() === 1 && wk - last >= 3) { const lab = MS[d.getMonth()]; g.fillStyle = css(p.muted); if (x + g.measureText(lab).width <= bw) { g.fillText(lab, x, 9); last = wk; } }
      const lv = lev(d); if (counts(lv)) n++;
      const rad = Math.min(Math.max(3, cell / 5), cell / 4);
      if (lv === -2) { g.strokeStyle = css(f[0]); g.lineWidth = .8; rr(g, x + .4, y + .4, cell - .8, cell - .8, rad); g.stroke(); }
      else { g.fillStyle = css(lv === -1 ? emptyC(p) : f[lv]); rr(g, x, y, cell, cell, rad); g.fill(); }
    }
    return { cv, weeks, n };
  }
  function periodCal(p, wDp, hDp, fert) {
    const gap = 3, head = hDp >= 60 ? 12 : 0, cell = Math.min((wDp + gap) / 7 - gap, 24);
    const rows = Math.min(6, Math.floor((hDp - head + gap) / (cell + gap))); if (rows < 1 || cell < 8) return null;
    const bw = 7 * (cell + gap) - gap, bh = head + rows * (cell + gap) - gap, [cv, g] = canvasOf(bw, bh);
    const ws = add(TODAY, -TODAY.getDay() - (rows >= 4 ? 7 : 0)), sf = fills(p)[0];
    g.textAlign = 'center';
    if (head) { g.fillStyle = css(p.muted); g.font = `8.5px ${FONT}`; ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].forEach((s, i) => g.fillText(s, i * (cell + gap) + cell / 2, 9)); }
    for (let r = 0; r < rows; r++) for (let i = 0; i < 7; i++) {
      const d = add(ws, r * 7 + i), x = i * (cell + gap), y = head + r * (cell + gap), mk = periodMark(d), rad = cell / 2.6;
      g.fillStyle = css(mk === 'on' ? p.danger : mk === 'pred' ? mix(p.danger, sf, .35) : mk === 'fert' && fert ? mix(p.sun, sf, .35) : emptyC(p)); rr(g, x, y, cell, cell, rad); g.fill();
      const today = key(d) === key(TODAY);
      if (today) { g.strokeStyle = css(p.fg); g.lineWidth = 1.6; rr(g, x + .8, y + .8, cell - 1.6, cell - 1.6, rad); g.stroke(); }
      if (cell >= 13) { g.font = `${today ? 700 : 400} ${cell * .44}px ${FONT}`; g.fillStyle = css(mk === 'on' ? [255, 255, 255, 255] : d < TODAY ? p.muted : p.fg); g.fillText(d.getDate(), x + cell / 2, y + cell / 2 + cell * .44 * .36); }
    }
    return cv;
  }

  function monthCal(p, wDp, hDp, habits, plans, period, one) {
    const first = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), lead = first.getDay(), len = new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 0).getDate();
    const gap = 3, head = 12; let rows = Math.ceil((lead + len) / 7), start = add(first, -lead), week = false;
    let cell = Math.min((wDp + gap) / 7 - gap, (hDp - head + gap) / rows - gap, 36);
    if (cell < 10) { rows = 1; week = true; start = add(TODAY, -TODAY.getDay()); cell = Math.min((wDp + gap) / 7 - gap, hDp - head, 36); }
    if (cell < 8) return null;
    const bw = 7 * (cell + gap) - gap, bh = head + rows * (cell + gap) - gap, [cv, g] = canvasOf(bw, bh), f = fills(p), sf = f[0];
    g.textAlign = 'center'; g.fillStyle = css(p.muted); g.font = `8.5px ${FONT}`;
    ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].forEach((t, i) => g.fillText(t, i * (cell + gap) + cell / 2, 9));
    let n = 0;
    for (let r = 0; r < rows; r++) for (let i = 0; i < 7; i++) {
      const d = add(start, r * 7 + i); if (!week && d.getMonth() !== TODAY.getMonth()) continue;
      const x = i * (cell + gap), y = head + r * (cell + gap), rad = Math.min(5, cell / 4), isToday = key(d) === key(TODAY);
      const lv = !habits || d > TODAY ? -1 : one ? habitLevel(one, d) : allLevel(d, () => true);
      if (one ? lv === 3 || lv === 4 : lv >= 1) n++;
      const fill = lv >= 0 ? f[lv] : emptyC(p); g.fillStyle = css(fill); rr(g, x, y, cell, cell, rad); g.fill();
      if (period) { const mk = periodMark(d), col = mk === 'on' ? p.danger : mk === 'pred' ? mix(p.danger, sf, .45) : mk === 'fert' ? mix(p.sun, sf, .55) : null;
        if (col) { const b2 = Math.max(2.2, cell * .13); g.fillStyle = css(col); rr(g, x + cell * .2, y + cell - b2 - 1.5, cell * .6, b2, b2 / 2); g.fill(); } }
      if (plans) { const on = PLANS.filter(pl => pl.repeat !== 'daily' && occurs(pl, d)); // a daily routine would dot every day
        if (on.length) { const late = d < TODAY && on.some(pl => pl.type === 'task' && !isDone(pl, d)), pr = Math.max(1.6, cell * .08);
          g.fillStyle = css(late ? p.danger : p.accent); g.beginPath(); g.arc(x + cell - pr - 2, y + pr + 2, pr, 0, 7); g.fill(); } }
      if (isToday) { g.strokeStyle = css(p.fg); g.lineWidth = 1.6; rr(g, x + .8, y + .8, cell - 1.6, cell - 1.6, rad); g.stroke(); }
      if (cell >= 11) { // big, easy-to-read dates: about half the cell
        const dark = lum(solid(fill, sf)) < .45, fs = Math.min(cell * .52, 17); g.font = `${isToday ? 700 : 400} ${fs}px ${FONT}`;
        g.fillStyle = css(lv >= 1 ? (dark ? [255, 255, 255, 255] : [20, 32, 26, 255]) : d < TODAY && !habits ? p.muted : p.fg); // on a fill: whichever contrasts
        g.fillText(d.getDate(), x + cell / 2, y + cell / 2 + fs * .36 - (period ? cell * .07 : 0));
      }
    }
    return { cv, n };
  }

  // ---------- the renderers each slot reuses ----------
  // every renderer fills `host` (a box of exactly w×h dp) and trims itself until it fits, like the Android code
  function box(host, pad, col, center) {
    const o = E('div', 'lw-pad', `padding:${pad}px;${center ? 'justify-content:center;align-items:center' : ''}`); const c = E('div', 'lw-c' + (col ? ' col' : ''));
    o.append(c); host.append(o); return c;
  }
  function ringSlot(host, w, h, cfg, p) {
    const c = box(host, 8, false, true); c.classList.add('lw-ringtop');
    const iw = w - 16, hMax = h - 16, s = scored(), done = s.filter(okToday).length;
    let rd = Math.max(30, Math.min(110, Math.min(iw, hMax - 2)));
    const rg = ring(rd, done * 100 / s.length, p.accent, p, `${done}/${s.length}`, Math.max(10, Math.min(22, rd * .27)));
    const tw = iw - rd - 10, texts = E('div', 'lw-texts');
    const title = fz(E('div', 'lw-b lw-clamp', `color:${css(p.fg)}`, cfg.msg === false ? headline() : cheer()), hMax >= 74 && tw >= 140 ? 14 : 12);
    title.style.webkitLineClamp = hMax >= 48 ? 2 : 1;
    const l1t = nextPlan(), l2t = periodLine();
    const l1 = fz(E('div', 'lw-line', `color:${css(p.muted)};margin-top:4px`, l1t), 11), l2 = fz(E('div', 'lw-line', `color:${css(p.muted)};margin-top:3px`, l2t), 11);
    texts.append(title); if (hMax >= 56 && l1t) texts.append(l1); if (hMax >= 80) texts.append(l2);
    c.append(rg); // the cheer line is its own piece (💬)
    fitSteps(c, hMax, [() => l2.remove(), () => l1.remove(), () => { title.style.webkitLineClamp = 1; }, () => texts.remove()]);
    while (rd > 24 && tooTall(c, hMax)) { rd -= 4; rg.setSize(rd); rg.lastChild.style.fontSize = Math.max(9, Math.min(22, rd * .27)) + 'px'; }
  }
  function singleSlot(host, w, h, cfg, p, hid, show = 'nc') {
    const hab = HAB[hid], it = hab && item(hab, p);
    // the counter piece: always ring on top, name and number centred under it; each can be hidden (show: n = name, c = number)
    const wide = false, wantN = show.includes('n'), wantC = show.includes('c');
    const pad = wide ? 8 : 6, c = box(host, pad, !wide, true); c.classList.add(wide ? 'lw-wide' : 'lw-single');
    const ih = h - 2 * pad; let rd;
    const name = E('div', 'lw-b lw-line', `color:${css(it ? p.fg : p.muted)}`, hab ? hab.name : 'เลือกนิสัย'), cnt = E('div', 'lw-b lw-nowrap', `color:${css(it ? it.cntColor : p.muted)}`);
    const info = fz(E('div', 'lw-line', `color:${css(p.muted)};margin-top:4px`), 11);
    const showName = wantN && h >= 70 && w >= 60, showCnt = wantC && (h >= 62 || (w >= 100 && h >= 56));
    if (wide) rd = Math.max(28, Math.min(h - 16, 76));
    else { const th = (showName ? 20 : 0) + (showCnt ? 22 : 0); rd = Math.max(26, Math.min(130, Math.min(Math.min(w - 12, h - 12 - th), Math.min(w, h) * .62))); if (h >= 170) rd = Math.min(rd, Math.max(48, h * .32)); }
    const rg = ring(rd, it ? it.pct : 0, it ? it.ringColor : p.accent, p, hab ? hab.icon : '➕', Math.max(12, Math.min(30, rd * .42)));
    if (it) {
      const full = it.cnt + it.unit.split(' ')[0];
      if (wide) { const big = h >= 70 ? 20 : 16, room = w - 16 - rd - 10 - 6 - 48; const pk = [[full, big], [it.cnt, big], [it.cnt, 13]].find(([t, z]) => fits(t, z, room)) || [it.cnt, 12]; cnt.textContent = pk[0]; fz(cnt, pk[1]); fz(name, h >= 70 ? 14 : 12); }
      else { const sz = rd >= 90 ? 20 : w >= 110 && h >= 110 ? 17 : h < 90 ? 13 : 14; const pk = [[full, sz], [it.cnt, sz], [it.cnt, 11]].find(([t, z]) => fits(t, z, w - 14)); if (pk) { cnt.textContent = pk[0]; fz(cnt, pk[1]); } else cnt.hidden = true; fz(name, rd >= 90 ? 14 : h < 90 ? 11 : 12); }
      info.textContent = hab.quit ? `🛡️ ไม่พลาดมา ${hab.clean} วัน` : hab.weekly ? `📅 สัปดาห์นี้ ${weekHits(hab)}/${hab.weekly} · ต่อเนื่อง ${hab.streak} สัปดาห์` : hab.streak ? `🔥 ต่อเนื่อง ${hab.streak} วัน` : 'เริ่มนับต่อเนื่องได้วันนี้';
    } else { fz(name, 12); cnt.textContent = hab ? 'ไม่มีวันนี้' : ''; fz(cnt, 11); }
    let heat = null;
    if (wide) {
      const col = E('div', 'lw-wcol'), top = E('div', 'lw-row1'); top.append(name, cnt); col.append(top);
      c.append(rg, col); // streak and frequency are pieces of their own
    } else {
      c.append(rg); name.style.marginTop = '4px'; cnt.style.marginTop = '2px';
      if (showName) c.append(name); if (showCnt && !cnt.hidden) c.append(cnt);

    }
    const floorR = 18; // a small ring is fine; a counter without its name isn't
    fitSteps(c, ih, [() => heat && heat.remove(), () => info.remove()]);
    while (rd - 4 >= floorR && tooTall(c, ih)) { rd -= 4; rg.setSize(rd); rg.lastChild.style.fontSize = Math.max(10, Math.min(30, rd * .42)) + 'px'; }
    if (!wide) fitSteps(c, ih, [() => name.remove(), () => cnt.remove()]);
    while (rd > 20 && tooTall(c, ih)) { rd -= 4; rg.setSize(rd); rg.lastChild.style.fontSize = Math.max(10, Math.min(30, rd * .42)) + 'px'; }
    if (it) halves(host, hid); else host.dataset.cfg = '1';
  }
  function row(p, it, narrow, roomy, compact) {
    const r = E('div', 'lw-card lw-hrow', `background:${css(it.done ? p.soft : p.surface)}`);
    const rg = ring(30, it.pct, it.ringColor, p, it.h.icon, 14); if (it.badge) rg.append(E('span', 'lw-badge', '', it.badge));
    const mid = E('div', 'lw-mid'), nm = fz(E('div', 'lw-b lw-line', `color:${css(p.fg)}`, it.h.name), roomy ? 14 : 13), sb = fz(E('div', 'lw-line', `color:${css(p.muted)}`, it.sub), 11);
    mid.append(nm, sb);
    const right = E('div', 'lw-right'), cn = fz(E('div', 'lw-b lw-nowrap', `color:${css(it.cntColor)}`, it.cnt), narrow ? 16 : 19), un = fz(E('div', 'lw-nowrap', `color:${css(p.muted)}`, it.unit), 9);
    right.append(cn); if (!narrow) right.append(un);
    const ed = E('div', 'lw-edit', `color:${css(p.muted)};background:${css(p.bg[3] > 30 ? solid(p.bg, [255, 255, 255]) : p.line)}`, '›'); ed.dataset.edit = it.h.id;
    if (compact) { r.append(rg, E('div', 'lw-mid'), right); fz(cn, TS > 1 ? 13 : 15); un.remove(); }
    else r.append(rg, mid, right);
    halves(r, it.h.id); if (!compact) r.append(ed); // › sits above the tap halves
    r.nameRoom = () => mid.offsetWidth; r.shrink = step => { if (step === 1) ed.remove(); if (step === 2) { fz(cn, 13); un.remove(); } };
    return r;
  }
  function listSlot(host, w, h, cfg, p, noHeader) {
    const c = box(host, 10, true, false), ih = h - 20, narrow = w < 200, roomy = w >= 280;
    const header = cfg.header !== false && h >= 150; // a short list piece spends its room on rows; progress is the ring piece's job
    if (header) { const hd = E('div', 'lw-head'); hd.append(fz(E('div', 'lw-b lw-line', `color:${css(p.fg)}`, '📋 นิสัยวันนี้'), 13)); c.append(hd); }
    const s = scored(), done = s.filter(okToday).length;
    let head = null, bar = null, date = null;
    if (false) {
      head = E('div', 'lw-head'); const l = E('div', 'lw-mid');
      date = fz(E('div', 'lw-line', `color:${css(p.muted)}`, w >= 230 ? `วัน${DAYS[TODAY.getDay()]} ${TODAY.getDate()} ${MONTHS[TODAY.getMonth()]}` : `${DS[TODAY.getDay()]} ${TODAY.getDate()} ${MS[TODAY.getMonth()]}`), 11);
      const ti = fz(E('div', 'lw-b lw-line', `color:${css(p.fg)};margin-top:2px`, headline()), narrow ? 13 : 15);
      if (h >= 130 && w >= 150) l.append(date); l.append(ti);
      head.append(l, fz(E('div', 'lw-b', `color:${css(p.accent)}`, `${done}/${s.length}`), narrow ? 16 : 20)); c.append(head);
      if (h >= 80) { bar = E('div', 'lw-bar', `background:${css(p.line)}`); bar.append(E('i', '', `width:${done * 100 / s.length}%;background:${css(p.accent)}`)); c.append(bar); }
      if (tooTall(c, ih)) { bar && bar.remove(); date.remove(); }
    }
    const all = shownItems(cfg, p); let shown = 0;
    for (const it of all) {
      let r = row(p, it, narrow, roomy, w < 150); r.style.marginTop = '5px'; c.append(r);
      if (w >= 150 && r.nameRoom() < 36) { r.shrink(1); if (r.nameRoom() < 36) r.shrink(2); if (r.nameRoom() < 36) { r.remove(); r = row(p, it, narrow, roomy, true); r.style.marginTop = '5px'; c.append(r); } }
      if (tooTall(c, ih)) { r.remove(); break; }
      shown++;
    }
    const hidden = all.length - shown;
    if (hidden > 0) { const m = fz(E('div', 'lw-more', `color:${css(p.muted)}`, w >= 230 ? `+ อีก ${hidden} นิสัย · แตะเพื่อเปิดแอป` : `+ อีก ${hidden} นิสัย`), 11); c.append(m); if (tooTall(c, ih)) m.remove(); }
    if (!all.length) { const m = fz(E('div', 'lw-more', `color:${css(p.muted)}`, 'ทำครบทุกอย่างแล้ว 🎉'), 12); c.append(m); if (tooTall(c, ih)) m.remove(); }
  }
  function heatSlot(host, w, h, cfg, p, hid) {
    const c = box(host, 10, true, false), one = hid ? HAB[hid] : null, showHead = h >= 70 && cfg.header !== false;
    const head = E('div', 'lw-head'), title = fz(E('div', 'lw-b lw-line', `color:${css(p.fg)}`, one ? `${one.icon} ${one.name}` : 'ความถี่'), 13), sub = fz(E('div', 'lw-nowrap', `color:${css(p.muted)}`), 10);
    head.append(title); if (w >= 200) head.append(sub); if (showHead) c.append(head);
    const availH = h - 20 - (showHead ? c.offsetHeight + 6 : 0) - 1;
    const g = one ? grid(p, w - 20, availH, lv => lv === 3 || lv === 4, d => habitLevel(one, d)) : grid(p, w - 20, availH, lv => lv >= 1, d => allLevel(d, () => true));
    if (!g) return; g.cv.style.marginTop = showHead ? '6px' : '0'; g.cv.style.alignSelf = 'center'; c.append(g.cv);
    const what = one ? 'ทำครบ' : 'บันทึก'; sub.textContent = g.weeks > 0 ? `${g.weeks} สัปดาห์ · ${what} ${g.n} วัน` : `${what} ${g.n} วัน`;
  }
  function agendaSlot(host, w, h, cfg, p) {
    const c = box(host, 10, true, false), ih = h - 20, narrow = w < 200;
    if (cfg.header !== false) {
      const head = E('div', 'lw-head'); head.append(fz(E('div', 'lw-b lw-line', `color:${css(p.fg)};flex:1`, 'ตาราง'), 15));
      if (w >= 150) head.append(fz(E('div', 'lw-nowrap', `color:${css(p.muted)}`, `${DS[TODAY.getDay()]} ${TODAY.getDate()} ${MS[TODAY.getMonth()]}`), 11)); c.append(head);
    }
    const list = agendaList(); let fit = 0;
    for (const { pl, d } of list) {
      const done = isDone(pl, d), late = d < TODAY, task = pl.type === 'task';
      const r = E('div', 'lw-card lw-arow', `background:${css(done ? p.soft : p.surface)}`); r.style.marginTop = '5px';
      const chk = fz(E('div', 'lw-chk', `color:${css(late ? p.danger : p.accent)}`, task ? (done ? '☑' : '☐') : pl.type === 'appt' ? '📌' : '🎯'), 16);
      if (task) chk.dataset.plan = pl.id + '|' + key(d);
      const day = late ? 'เลยกำหนด' : key(d) === key(TODAY) ? 'วันนี้' : key(d) === key(add(TODAY, 1)) ? 'พรุ่งนี้' : `${DS[d.getDay()]} ${d.getDate()} ${MS[d.getMonth()]}`;
      const mid = E('div', 'lw-mid'); mid.append(fz(E('div', 'lw-b lw-line', `color:${css(done ? p.muted : p.fg)}`, pl.title), 13),
        fz(E('div', 'lw-line', `color:${css(late ? p.danger : p.muted)}`, narrow ? [pl.time, day].filter(Boolean).join(' · ') : [day, pl.place].filter(Boolean).join(' · ')), 11));
      r.append(chk, mid); if (pl.time && !narrow) r.append(fz(E('div', 'lw-b lw-nowrap', `color:${css(p.fg)}`, pl.time), 13));
      c.append(r); if (tooTall(c, ih)) { r.remove(); break; } fit++;
    }
    const hidden = list.length - fit;
    if (hidden > 0) { const m = fz(E('div', 'lw-more', `color:${css(p.muted)}`, `+ อีก ${hidden} รายการ`), 11); c.append(m); if (tooTall(c, ih)) m.remove(); }
  }
  function calSlot(host, w, h, cfg, p, s) {
    const show = s.show ?? 'hpm', habits = show.includes('h'), plans = show.includes('p'), period = show.includes('m'), one = s.id ? HAB[s.id] : null;
    const c = box(host, 10, true, false), ih = h - 20;
    const head = E('div', 'lw-head'), month = `${MONTHS[TODAY.getMonth()]} ${TODAY.getFullYear() + 543}`;
    const sub = fz(E('div', 'lw-nowrap', `color:${css(p.muted)}`), 10);
    head.append(fz(E('div', 'lw-b lw-line', `color:${css(p.fg)};flex:1`, habits && one ? `${one.icon} ${month}` : `📅 ${month}`), 13)); if (w >= 200 && habits) head.append(sub);
    if (cfg.header !== false && h >= 96) c.append(head);
    const draw = () => monthCal(p, w - 20, ih - c.offsetHeight - 6 - 1, habits, plans, period, one);
    let m = draw(); if (!m && head.parentNode) { head.remove(); m = draw(); }
    if (m) { m.cv.style.marginTop = '6px'; m.cv.style.alignSelf = 'center'; c.append(m.cv); }
    sub.textContent = one ? `ทำครบ ${m ? m.n : 0} วัน` : `บันทึก ${m ? m.n : 0} วัน`;
    if (false) for (const t of nextPlans(4)) { const l = fz(E('div', 'lw-line', `color:${css(p.fg)};margin-top:5px;padding:0 4px`, t), 11); c.append(l); if (tooTall(c, ih)) { l.remove(); break; } }
  }
  function cheerSlot(host, w, h, cfg, p) {
    const c = box(host, 8, true, true), ih = h - 16;
    const t = E('div', 'lw-b lw-clamp', `color:${css(p.fg)};text-align:center`, cheer()); t.style.webkitLineClamp = 3; c.append(t);
    let size = Math.min(17, Math.max(12, ih / 2.6)); fz(t, size);
    while (size > 11 && tooTall(c, ih)) { size -= 1; fz(t, size); }
    if (tooTall(c, ih)) t.style.webkitLineClamp = 1;
  }
  function streakSlot(host, w, h, cfg, p, hid) {
    const hab = HAB[hid], c = box(host, 8, true, true), ih = h - 16;
    const [big, l1] = !hab ? ['🔥', 'เลือกนิสัย'] : hab.quit ? [`🛡️ ${hab.clean}`, 'วันที่ไม่พลาด'] : hab.weekly ? [`🔥 ${hab.streak}`, 'สัปดาห์ติดต่อกัน'] : [`🔥 ${hab.streak}`, 'วันติดต่อกัน'];
    const b = E('div', 'lw-b lw-nowrap', `color:${css(p.accent)};text-align:center;line-height:1`, big), a = fz(E('div', 'lw-b lw-line', `color:${css(p.fg)};margin-top:4px;text-align:center`, l1), 12);
    const n = fz(E('div', 'lw-line', `color:${css(p.muted)};margin-top:2px;text-align:center`, hab ? `${hab.icon} ${hab.name}` : ''), 11);
    let size = Math.min(34, Math.max(16, ih * .42)); fz(b, size); c.append(b, a); if (hab && h >= 76) c.append(n);
    fitSteps(c, ih, [() => n.remove(), () => a.remove()]);
    while (size > 12 && (tooTall(c, ih) || !fits(big, size, w - 18))) { size -= 2; fz(b, size); } // tall and wide enough
  }
  function periodSlot(host, w, h, cfg, p) {
    const tall = w < 200 && h >= 140, c = box(host, 10, true, true), ih = h - 20, ci = cycle();
    const showHead = cfg.header !== false && h >= 110, headH = showHead ? 22 : 0;
    const head = E('div', 'lw-head'); head.append(fz(E('div', 'lw-b lw-line', `color:${css(p.fg)};flex:1`, '🩸 ประจำเดือน'), 13));
    if (w >= 200) head.append(fz(E('div', 'lw-nowrap', `color:${css(p.muted)}`, `รอบ ~${ci.cycle} วัน`), 10));
    if (showHead) c.append(head);
    let big, l1, l2, pct;
    if (ci.inPeriod) { big = '' + ci.day; l1 = `วันที่ ${ci.day} ของประจำเดือน`; l2 = `ปกติมา ~${ci.len} วัน`; pct = ci.day * 100 / ci.len; }
    else { const n = Math.round((ci.next - TODAY) / 864e5); big = '' + n; l1 = n === 0 ? 'คาดว่ามาวันนี้' : `อีก ${n} วัน`; l2 = `${ci.next.getDate()} ${MS[ci.next.getMonth()]} · วันที่ ${ci.day} ของรอบ`; pct = ci.day * 100 / ci.cycle; }
    let rd = Math.max(28, Math.min(96, tall ? Math.min(w - 20, (h - 20 - headH) * .45) : Math.min(h - 20 - headH, w >= 170 ? Math.min(84, w * .36) : w - 20)));
    const rg = ring(rd, pct, p.danger, p, big, Math.max(10, Math.min(26, rd * (big.length >= 3 ? .26 : .34))));
    const main = E('div', tall ? 'lw-pmain tall' : 'lw-pmain'); main.style.marginTop = '6px';
    const texts = E('div', 'lw-texts'), tw = tall ? w - 20 : w - 20 - rd - 10;
    const t1 = fz(E('div', 'lw-b lw-clamp', `color:${css(p.fg)}`, l1), tw >= 140 && h >= 100 ? 15 : 13); t1.style.webkitLineClamp = h >= 90 ? 2 : 1;
    const t2 = fz(E('div', 'lw-line', `color:${css(p.muted)};margin-top:3px`, l2), 11);
    const btn = fz(E('div', 'lw-btn lw-b', `color:${css(p.fg)};background:${css(periodToday ? p.soft : mix(p.danger, solid(p.surface), .2))}`, periodToday ? '✓ บันทึกแล้ว · แก้ไข' : '🩸 มาวันนี้'), 12);
    if (!periodToday) btn.dataset.period = '1';
    texts.append(t1); if (h >= 84) texts.append(t2); texts.append(btn);
    main.append(rg); if (tw >= 80) main.append(texts); c.append(main);
    let cal = null;
    if (false) { const room = ih - c.offsetHeight - 8 - 1; if (room >= 34) { cal = periodCal(p, w - 20, Math.min(room, 150), cfg.fert !== false); if (cal) { cal.style.marginTop = '8px'; c.append(cal); } } }
    fitSteps(c, ih, [() => cal && cal.remove(), () => t2.remove(), () => head.remove(), () => { t1.style.webkitLineClamp = 1; }, () => btn.remove(), () => texts.remove()]);
    while (rd > 22 && tooTall(c, ih)) { rd -= 4; rg.setSize(rd); rg.lastChild.style.fontSize = Math.max(9, Math.min(26, rd * .3)) + 'px'; }
  }

  // ---------- the custom widget (WidgetUi.custom) ----------
  const DEFAULTS = () => ({ mode: 'auto', accent: '', bg: 100, ink: 'auto', text: 'm', header: true, pick: 'all', cats: [], ids: [], hideDone: false, slots: [{ t: 'ring', cols: 1 }, { t: 'cheer', cols: 3 }, { t: 'habits' }], add: true });
  function need(s, half, cfg, p) {
    if (s.rows >= 1 && s.rows <= 3) { const H = s.rows * 96 - 8; return [H, H, H]; } // a fixed height in home-screen rows
    switch (s.t) {
      case 'streak': return half ? [64, 96, 140] : [56, 80, 120];
      case 'cheer': return [40, 64, 96];
      case 'cal': return half ? [96, 150, 200] : [96, 190, 260];
      case 'ring': return half ? [60, 96, 140] : [60, 84, 108];
      case 'habit': return half ? [64, 120, 200] : [52, 76, 170];
      case 'habits': { const n = Math.max(1, shownItems(cfg, p).length), full = 56 + 50 * n; return [80, Math.min(full, 220), full]; }
      case 'heat': return [56, 120, 150];
      case 'plan': { const n = Math.max(1, Math.min(4, PLANS.length)), full = 50 + 50 * n; return [70, Math.min(full, 160), full]; }
      case 'period': return half ? [76, 150, 280] : [64, 100, 260];
    }
    return [40, 40, 40];
  }
  function slotInto(host, w, h, s, cfg, p) {
    host.style.width = w + 'px'; host.style.height = h + 'px';
    const hasRing = cfg.slots.some(x => x.t === 'ring');
    ({ ring: () => ringSlot(host, w, h, cfg, p), cheer: () => cheerSlot(host, w, h, cfg, p), streak: () => streakSlot(host, w, h, cfg, p, s.id),
      habit: () => singleSlot(host, w, h, cfg, p, s.id, s.show ?? 'nc'), habits: () => listSlot(host, w, h, cfg, p, hasRing),
      heat: () => heatSlot(host, w, h, cfg, p, s.id), plan: () => agendaSlot(host, w, h, cfg, p), period: () => periodSlot(host, w, h, cfg, p), cal: () => calSlot(host, w, h, cfg, p, s) })[s.t]();
  }
  function addBox(host, w, h, p, at, cols, label) {
    host.style.width = w + 'px'; host.style.height = h + 'px';
    const b = E('button', 'lw-add', `color:${css(p.muted)};border-color:${css(p.muted)}`); b.type = 'button';
    label.split('\n').forEach((t, i) => b.append(fz(E('span', i ? 'lw-addsub' : 'lw-b', '', t), i ? 11 : 13)));
    b.dataset.add = at + '|' + (cols || 0); b.setAttribute('aria-label', 'เพิ่มส่วนในวิดเจ็ต'); host.append(b);
  }
  /** draw the widget at w×h dp into `root` */
  function render(root, w, h, cfg, sysMode) {
    TS = { s: .88, l: 1.15 }[cfg.text] || 1;
    const p = pal(cfg, sysMode);
    root.innerHTML = ''; root.className = 'lw'; root.style.width = w + 'px'; root.style.height = h + 'px'; root.style.background = css(p.bg);
    const inner = E('div', 'lw-slots'); root.append(inner);
    const innerW = w - 8, avail = h - 8, adds = cfg.add !== false, slots = cfg.slots || [];
    // free layout (WidgetUi.customFree): each piece at x, y, w, h out of G × G steps, 2 dp from its neighbours
    const G = 24, rectOf = s => s.x != null && s.w > 0 && s.h > 0 && s.x + s.w <= G && s.y + s.h <= G ? [s.x, s.y, s.w, s.h] : null;
    if (cfg.free && slots.length && slots.some(rectOf)) {
      const gap = 2, place = (r, fill) => { const l = innerW * r[0] / G + (r[0] > 0 ? gap : 0), tp = avail * r[1] / G + (r[1] > 0 ? gap : 0),
          rt = innerW * (r[0] + r[2]) / G - (r[0] + r[2] < G ? gap : 0), bt = avail * (r[1] + r[3]) / G - (r[1] + r[3] < G ? gap : 0);
        const host = E('div', 'lw-slot', `position:absolute;left:${l}px;top:${tp}px`); inner.append(host); fill(host, Math.max(8, rt - l), Math.max(8, bt - tp)); };
      slots.forEach(s => { const r = rectOf(s); if (r) place(r, (host, pw, ph) => slotInto(host, pw, ph, s, cfg, p)); });
      return;
    }
    // pieces flow left to right in home-screen columns; a piece set to n columns takes n of them (cols 0 = the whole row)
    const gcols = Math.max(1, Math.round((w + 16) / 80)), cellW = innerW / gcols;
    const minW = s => ({ habit: 56, streak: 56, ring: 60, period: 60, heat: 96, cal: 96, cheer: 96 }[s.t] || 108);
    const span = s => { let n = s.cols > 0 ? s.cols : s.half ? Math.max(1, Math.floor(gcols / 2)) : gcols; n = Math.min(n, gcols); while (n < gcols && n * cellW < minW(s)) n++; return n; };
    const rows = []; let used = gcols;
    slots.forEach((sl, i) => { const n = span(sl); if (used + n > gcols) { rows.push([]); used = 0; } rows[rows.length - 1].push([i, n]); used += n; });
    rows.forEach(r => { const u = r.reduce((a, x) => a + x[1], 0); if (u < gcols && adds && (gcols - u) * cellW >= 48) r.push([-1, gcols - u]); });
    const needs = rows.map(r => { const ns = r.filter(x => x[0] >= 0).map(x => need(slots[x[0]], x[1] < gcols, cfg, p)); return [0, 1, 2].map(k => Math.max(...ns.map(n => n[k]))); });
    let shown = 0, sum = 0;
    while (shown < rows.length && sum + needs[shown][0] <= avail) { sum += needs[shown][0]; shown++; }
    if (!shown && rows.length) shown = 1;
    const hs = Array.from({ length: shown }, (_, j) => Math.min(needs[j][0], avail));
    const grow = (k, room, only) => { const gaps = hs.map((v, j) => only && !only(j) ? 0 : Math.max(0, needs[j][k] - v)), tot = gaps.reduce((a, b) => a + b, 0); if (tot <= 0 || room <= 0) return room; const f = Math.min(1, room / tot); hs.forEach((_, j) => hs[j] += gaps[j] * f); return room - tot * f; };
    let left = grow(1, avail - hs.reduce((a, b) => a + b, 0));
    const plus = adds && shown === rows.length && left >= 48; let plusH = 0;
    if (plus) { plusH = Math.min(left, 72); left -= plusH; }
    // spare height to lists / grids / calendars first (a ring or a line only gains empty space), same as the app
    const FILLS = ['habits', 'plan', 'heat', 'cal'];
    left = grow(2, left, j => rows[j].some(([i]) => i >= 0 && FILLS.includes(slots[i].t)));
    left = grow(2, left);
    if (plus) plusH += left; else if (left > 0 && shown) hs[shown - 1] += left;
    for (let j = 0; j < shown; j++) {
      const r = rows[j], rh = Math.floor(hs[j]), line = E('div', 'lw-line2'), cols = r.reduce((a, x) => a + x[1], 0); inner.append(line);
      let x = 0, k = 0; const last = Math.max(...r.map(e => e[0]));
      for (const [idx, n] of r) {
        k += n; const right = Math.floor(innerW * k / cols), cw = right - x; x = right; // a row that isn't full (＋ boxes off) stretches
        const host = E('div', 'lw-slot'); line.append(host);
        if (idx >= 0) slotInto(host, cw, rh, slots[idx], cfg, p); else addBox(host, cw, rh, p, last + 1, n, cw >= 110 ? '＋ เพิ่ม' : '＋');
      }
    }
    if (!slots.length || plus) {
      const ph = slots.length ? Math.floor(plusH) : avail, host = E('div', 'lw-slot'); inner.append(host);
      addBox(host, innerW, ph, p, slots.length, false, !slots.length ? '＋ แตะเพื่อเพิ่มส่วนแรก' : ph >= 100 && innerW >= 150 ? '＋ เพิ่ม\nนิสัย ความถี่ ตาราง ประจำเดือน' : innerW >= 150 ? '＋ เพิ่ม' : '＋');
    }
    return p;
  }

  // ---------- share codes (WidgetCfg.export / import) ----------
  const SHOW0 = { cal: 'hpm', habit: 'nc' }; // what a piece shows by default (packed only when changed)
  const PACK = { ring: 'r', habit: 'h', habits: 'l', heat: 'f', plan: 'p', period: 'm', cal: 'c', streak: 's', cheer: 't' };
  const SLOT = /^([a-z])([1-3])?(?:~([a-z]*))?(@.*?)?(\/)?(?:\*([1-5]))?$/;
  const b64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0));
  async function pipe(bytes, stream) { const s = new Blob([bytes]).stream().pipeThrough(stream); return new Uint8Array(await new Response(s).arrayBuffer()); }
  async function exportCode(cfg) {
    const d = DEFAULTS(), o = { k: 'C' };
    for (const k in d) if (JSON.stringify(cfg[k]) !== JSON.stringify(d[k])) o[k] = cfg[k];
    if (o.slots) o.slots = cfg.slots.map(s => PACK[s.t] + (s.rows >= 1 && s.rows <= 3 ? s.rows : '') + (s.show != null && SHOW0[s.t] != null && s.show !== SHOW0[s.t] ? '~' + s.show : '') +
      (s.id && HAB[s.id] ? '@' + HAB[s.id].name : '') + (s.half ? '/' : '') + (s.cols >= 1 && s.cols <= 5 ? '*' + s.cols : ''));
    if (o.ids) o.ids = o.ids.map(id => HAB[id] && '@' + HAB[id].name).filter(Boolean);
    if (cfg.free) { o.free = true; o.pos = (cfg.slots || []).map(s => s.x != null && s.w ? [s.x, s.y, s.w, s.h].join('.') : ''); } else delete o.free;
    return 'HL1-' + b64u(await pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw')));
  }
  async function importCode(text) {
    const m = /HL1-[A-Za-z0-9_-]{4,}/.exec(text || ''); if (!m) return { error: 'ไม่พบโค้ด · โค้ดขึ้นต้นด้วย HL1-' };
    let o; try { o = JSON.parse(new TextDecoder().decode(await pipe(unb64u(m[0].slice(4)), new DecompressionStream('deflate-raw')))); } catch (e) { return { error: 'โค้ดไม่ถูกต้อง' }; }
    if (o.k !== 'C') return { error: 'โค้ดนี้เป็นของวิดเจ็ตมาตรฐาน ใช้กับ “แต่งเอง” ได้เฉพาะในแอป' };
    const missing = [], byName = n => { const h = HABITS.find(x => x.name.trim().toLowerCase() === n.trim().toLowerCase()); if (!h) missing.push(n); return h && h.id; };
    const pos = Array.isArray(o.pos) ? o.pos : []; delete o.pos;
    const cfg = DEFAULTS(); delete o.k; Object.assign(cfg, o);
    const withPos = (s, i) => { const q = String(pos[i] || '').split('.').map(Number); if (s && q.length === 4 && q.every(Number.isFinite)) Object.assign(s, { x: q[0], y: q[1], w: q[2], h: q[3] }); return s; };
    if (Array.isArray(o.slots)) cfg.slots = o.slots.map((s, i) => withPos((() => {
      if (typeof s !== 'string') return Object.assign({}, s);
      const m = SLOT.exec(s); if (!m) return null; const t = Object.keys(PACK).find(k => PACK[k] === m[1]); if (!t) return null;
      const out = { t }; if (m[2]) out.rows = +m[2]; if (m[3] != null) out.show = m[3];
      if (m[4]) { const id = byName(m[4].slice(1)); if (id) out.id = id; else if (t === 'habit' || t === 'streak') return null; }
      if (m[5]) out.half = true; if (m[6]) out.cols = +m[6];
      return out;
    })(), i)).filter(Boolean);
    if (Array.isArray(o.ids)) cfg.ids = o.ids.map(n => byName(String(n).replace(/^@/, ''))).filter(Boolean);
    return { cfg, missing: [...new Set(missing)] };
  }

  // ---------- taps ----------
  function act(t) {
    const d = t.dataset;
    if (d.inc) { const h = HAB[d.inc]; counts[h.id] += h.quit ? 1 : h.step; return true; }
    if (d.dec) { const h = HAB[d.dec]; counts[h.id] = Math.max(0, counts[h.id] - (h.quit ? 1 : h.step)); return true; }
    if (d.plan) { planDone.has(d.plan) ? planDone.delete(d.plan) : planDone.add(d.plan); return true; }
    if (d.period) { periodToday = true; return true; }
    return false;
  }
  return { render, DEFAULTS, HABITS, HAB, exportCode, importCode, act, label: s => s };
})();
