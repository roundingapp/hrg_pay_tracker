const { useState, useEffect, useCallback, useRef } = React;
const OWNER_EMAILS = ["sutaria.neil@gmail.com", "ssutaria@houstonrenal.com"];
const NP_EMAIL_DOMAIN = "hrg-np.local";
const isOwnerUser = (u) => !!u && OWNER_EMAILS.includes(String(u.email || "").toLowerCase());
const PTO_ADMIN_UIDS = ["Odu03cw8WqTjcDxrIEeg1SIOacq2"];
const isPtoAdminUid = (uid) => !!uid && PTO_ADMIN_UIDS.includes(uid);
const npEmailFor = (username) => String(username || "").trim().toLowerCase().replace(/[^a-z0-9._-]/g, "") + "@" + NP_EMAIL_DOMAIN;
const FIXED = [
  { key: "consults", label: "Consults", rate: 60, unit: "ea" },
  { key: "followups", label: "Follow-ups", rate: 30, unit: "ea" }
];
const VARIABLE = [
  { key: "clinic_pts", label: "Clinic Patients", unit: "patient", decimal: false },
  { key: "perdiem", label: "Per diem", unit: "days", decimal: false },
  { key: "clinic_hr", label: "Clinic hourly", unit: "hrs", decimal: true },
  { key: "virtual_hr", label: "Virtual hourly", unit: "hrs", decimal: true },
  { key: "hosp_hr", label: "In-hospital hourly", unit: "hrs", decimal: true }
];
const ALL_TYPES = [...FIXED, ...VARIABLE];
const OTHER_ENABLED = false;
const PTO_ENABLED = true;
const ptoVisibleFor = () => PTO_ENABLED;
const ptoEligible = (emp) => !!emp && ptoVisibleFor(emp.username) && Number(emp.ptoDays) > 0;
const ROLE_CANON = ["MD", "NP", "Staff", "Scribe"];
const ROLE_RANK = { md: 0, np: 1, staff: 2, scribe: 3 };
const ROLE_LABEL = { md: "MD", np: "NP", staff: "Staff", scribe: "Scribe" };
function ptoYearStartDate(startDate) {
  return null;
  if (!startDate) return null;
  const s = parseDate(startDate);
  if (isNaN(s)) return null;
  const t = parseDate(todayISO());
  let y = t.getFullYear();
  if (t < new Date(y, s.getMonth(), s.getDate())) y -= 1;
  return new Date(y, s.getMonth(), s.getDate());
}
const localISO = (dt) => dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
const ptoDayValue = (r) => r && r.half ? 0.5 : 1;
const isFixed = (key) => FIXED.some((f) => f.key === key);
const isDecimal = (key) => VARIABLE.some((v) => v.key === key && v.decimal);
const payForCounts = (counts, emp) => ALL_TYPES.reduce((s, t) => {
  const qty = Number((counts || {})[t.key] || 0);
  const rate = isFixed(t.key) ? t.rate : Number(emp && emp.rates ? emp.rates[t.key] : 0) || 0;
  return s + qty * rate;
}, 0);
const qtyRound = (key, v) => isDecimal(key) ? Math.round(v * 100) / 100 : Math.round(v);
const QTY_MAX = { perdiem: 1, clinic_hr: 9, virtual_hr: 8, hosp_hr: 12 };
const capQty = (key, v) => QTY_MAX[key] != null ? Math.min(QTY_MAX[key], v) : v;
const mergeSalaryDraft = (emps, sal) => emps.map((e) => ({ ...e, annualSalary: sal && sal[e.id] != null ? String(sal[e.id]) : "" }));
const normU = (s) => String(s || "").trim().toLowerCase();
const CRED_SUFFIX = /* @__PURE__ */ new Set(["np", "md", "do", "pa", "rn", "aprn", "fnp", "dnp", "crna", "pac", "pa-c", "msn", "apn", "facp"]);
const lastNameKey = (name) => {
  const w = String(name || "").trim().toLowerCase().replace(/[.,]/g, "").split(/\s+/).filter((x) => x && !CRED_SUFFIX.has(x));
  return (w[w.length - 1] || "") + " " + (w[0] || "");
};
const lastFirst = (name) => {
  const raw = String(name || "").trim();
  if (!raw || /\(removed\)/i.test(raw)) return raw;
  const words = raw.split(/\s+/);
  const creds = [];
  while (words.length > 2 && CRED_SUFFIX.has(words[words.length - 1].toLowerCase().replace(/[.,]/g, ""))) creds.unshift(words.pop());
  if (words.length < 2) return raw;
  const last = words.pop();
  return last + ", " + words.join(" ") + (creds.length ? " " + creds.join(" ") : "");
};
const adminName = (emp) => {
  const c = String(emp && emp.company || "").trim();
  return c ? c + " (" + String(emp.name || "").trim() + ")" : lastFirst(emp && emp.name);
};
const adminSortKey = (emp) => {
  const c = String(emp && emp.company || "").trim();
  return c ? c.toLowerCase() : lastNameKey(emp && emp.name);
};
const byAdminName = (a, b) => adminSortKey(a).localeCompare(adminSortKey(b));
const money = (n) => "$" + (Math.round(n * 100) / 100).toLocaleString(void 0, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const CT_TZ = "America/Chicago";
const todayISO = () => (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA", { timeZone: CT_TZ });
const nowCT = () => new Date((/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: CT_TZ }));
const PERIOD_ANCHOR_START = "2026-06-14";
const PERIOD_LEN_DAYS = 14;
const PAYDAY_OFFSET_DAYS = 6;
const LOCK_LEAD_HOURS = 72;
function parseDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function fmtISO(dt) {
  return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
}
function addDays(dt, n) {
  const x = new Date(dt);
  x.setDate(x.getDate() + n);
  return x;
}
function fmtShort(iso) {
  const d = parseDate(iso);
  return d.toLocaleDateString(void 0, { month: "short", day: "numeric" });
}
function fmtShortYr(iso) {
  const d = parseDate(iso);
  return d.toLocaleDateString(void 0, { month: "short", day: "numeric", year: "numeric" });
}
let ADP_PERIOD = {};
let MY_ADP_PERIOD = null;
function fullPeriodBase(annual, emp) {
  const a = Number(annual);
  if (!(a > 0)) return 0;
  const o = emp && ADP_PERIOD[emp.id] || (emp && MY_ADP_PERIOD && MY_ADP_PERIOD.empId === emp.id ? MY_ADP_PERIOD : null);
  return o && Number(o.annual) === a && Number(o.amount) > 0 ? Number(o.amount) : a / 26;
}
function proratedBase(annual, period, emp) {
  const full = fullPeriodBase(annual, emp);
  if (!full || !period) return { base: 0, days: 0, of: 0 };
  const isISO = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ""));
  const sd = emp && emp.startDate, ed = emp && emp.endDate;
  const from = isISO(sd) && sd > period.start ? sd : period.start;
  const to = isISO(ed) && ed < period.end ? ed : period.end;
  const countDays = (a, b) => {
    let n = 0;
    for (let d = parseDate(a); fmtISO(d) <= b; d = addDays(d, 1)) if (d.getDay() >= 1 && d.getDay() <= 5) n++;
    return n;
  };
  const of = countDays(period.start, period.end);
  if (from > to) return { base: 0, days: 0, of };
  const days = countDays(from, to);
  if (days >= of) return { base: full, days: of, of };
  return { base: full * days / of, days, of };
}
function periodIndexFor(iso) {
  const anchor = parseDate(PERIOD_ANCHOR_START);
  const target = parseDate(iso);
  const diffDays = Math.floor((target - anchor) / 864e5);
  return Math.floor(diffDays / PERIOD_LEN_DAYS);
}
function periodByIndex(i) {
  const start = addDays(parseDate(PERIOD_ANCHOR_START), i * PERIOD_LEN_DAYS);
  const end = addDays(start, PERIOD_LEN_DAYS - 1);
  const payday = addDays(end, PAYDAY_OFFSET_DAYS);
  const lockAt = new Date(payday);
  lockAt.setHours(0, 0, 0, 0);
  lockAt.setHours(lockAt.getHours() - LOCK_LEAD_HOURS);
  return {
    index: i,
    start: fmtISO(start),
    end: fmtISO(end),
    payday: fmtISO(payday),
    lockAt,
    // Date object
    label: fmtShort(fmtISO(start)) + " \u2013 " + fmtShort(fmtISO(end)),
    paydayLabel: fmtShort(fmtISO(payday))
  };
}
function isPeriodLocked(p, now = nowCT()) {
  return now >= p.lockAt;
}
function isPeriodLockedCombined(periodIndex, manualLocks, manualUnlocks = [], now = nowCT()) {
  if (Array.isArray(manualUnlocks) && manualUnlocks.includes(periodIndex)) return false;
  if (Array.isArray(manualLocks) && manualLocks.includes(periodIndex)) return true;
  return isPeriodLocked(periodByIndex(periodIndex), now);
}
function dateInLockedPeriod(iso, manualLocks, manualUnlocks = [], now = nowCT()) {
  return isPeriodLockedCombined(periodIndexFor(iso), manualLocks, manualUnlocks, now);
}
function currentPeriodIndex() {
  return periodIndexFor(todayISO());
}
function periodList(back = 8, fwd = 2) {
  const c = currentPeriodIndex();
  const out = [];
  for (let i = c + fwd; i >= c - back; i--) out.push(periodByIndex(i));
  return out;
}
const stipendFor = (emp, period) => {
  const amt = Number(emp && emp.stipend) || 0;
  if (amt <= 0 || !period) return 0;
  const s = emp.stipendStart;
  return !s || s <= period.end ? amt : 0;
};
async function sGet(key, fallback) {
  try {
    const ref = window._fs.doc(window._db, "paytracker", key);
    const snap = await window._fs.getDoc(ref);
    if (snap.exists() && snap.data() && "value" in snap.data()) return snap.data().value;
    return fallback;
  } catch (e) {
    console.error("read failed", e);
    return fallback;
  }
}
async function sSet(key, val) {
  try {
    const ref = window._fs.doc(window._db, "paytracker", key);
    await window._fs.setDoc(ref, { value: val });
    return true;
  } catch (e) {
    console.error("write failed", e);
    return false;
  }
}
async function loadEntriesForUid(uid) {
  try {
    const ref = window._fs.doc(window._db, "paytracker_entries", uid);
    const snap = await window._fs.getDoc(ref);
    if (snap.exists() && snap.data() && "value" in snap.data()) return snap.data().value || [];
    return [];
  } catch (e) {
    console.error("entries read failed", e);
    return [];
  }
}
async function saveEntriesForUid(uid, val) {
  try {
    const ref = window._fs.doc(window._db, "paytracker_entries", uid);
    await window._fs.setDoc(ref, { value: val }, { merge: true });
    return true;
  } catch (e) {
    console.error("entries write failed", e);
    return false;
  }
}
async function loadCertsForUid(uid) {
  try {
    const ref = window._fs.doc(window._db, "paytracker_entries", uid);
    const snap = await window._fs.getDoc(ref);
    if (snap.exists() && snap.data() && snap.data().certs) return snap.data().certs;
    return {};
  } catch (e) {
    return {};
  }
}
async function saveCertForUid(uid, periodIdx, cap, atISO) {
  try {
    const ref = window._fs.doc(window._db, "paytracker_entries", uid);
    await window._fs.setDoc(ref, { certs: { [String(periodIdx)]: { cap, at: atISO } } }, { merge: true });
    return true;
  } catch (e) {
    console.error("cert write failed", e);
    return false;
  }
}
let UID_BY_EMP = {};
let DOC_OWNER = {};
const resolveUidForEmp = (empId, entries) => UID_BY_EMP[empId] || ((entries || []).find((e) => e.empId === empId) || {})._uid || null;
const ownDocForEmp = (empId, entries) => {
  const d = resolveUidForEmp(empId, entries);
  return d && (!DOC_OWNER[d] || DOC_OWNER[d] === empId) ? d : null;
};
async function loadAllEntries() {
  try {
    const snap = await window._fs.getDocs(window._fs.collection(window._db, "paytracker_entries"));
    const all = [], byEntries = {}, byMarker = {}, owner = {};
    snap.forEach((d) => {
      if (d.id === SALARY_DOC || d.id === ADJ_DOC) return;
      const data = d.data() || {};
      const isEmpDoc = String(d.id).startsWith("emp_");
      if (data.empId && !isEmpDoc) {
        byMarker[data.empId] = d.id;
        owner[d.id] = data.empId;
      }
      const v = data.value;
      if (!Array.isArray(v)) return;
      if (!isEmpDoc) v.forEach((e) => {
        if (e && e.empId) byEntries[e.empId] = d.id;
      });
      v.forEach((e) => all.push({ ...e, _uid: d.id }));
    });
    UID_BY_EMP = { ...byEntries, ...byMarker };
    DOC_OWNER = owner;
    return all;
  } catch (e) {
    console.error("all-entries read failed", e);
    return [];
  }
}
async function loadPto(uid) {
  try {
    const snap = await window._fs.getDoc(window._fs.doc(window._db, "pto", uid));
    return snap.exists() && Array.isArray(snap.data()?.value) ? snap.data().value : [];
  } catch (e) {
    return [];
  }
}
async function savePto(uid, list) {
  try {
    await window._fs.setDoc(window._fs.doc(window._db, "pto", uid), { value: list });
    return true;
  } catch (e) {
    console.error("pto write failed", e);
    return false;
  }
}
async function loadAllPto() {
  try {
    const snap = await window._fs.getDocs(window._fs.collection(window._db, "pto"));
    const all = [];
    snap.forEach((d) => {
      const v = d.data()?.value;
      if (Array.isArray(v)) v.forEach((r) => all.push({ ...r, _uid: d.id }));
    });
    return all;
  } catch (e) {
    console.error("all-pto read failed", e);
    return [];
  }
}
async function loadPtoAdmin() {
  const v = await sGet("ptoAdmin", {});
  return v && typeof v === "object" ? v : {};
}
async function savePtoAdmin(map) {
  return await sSet("ptoAdmin", map);
}
const SALARY_DOC = "salaries";
async function loadSalaries() {
  try {
    const ref = window._fs.doc(window._db, "paytracker_entries", SALARY_DOC);
    const snap = await window._fs.getDoc(ref);
    if (snap.exists() && snap.data() && snap.data().value) {
      ADP_PERIOD = snap.data().adpPeriod || {};
      return snap.data().value;
    }
    return {};
  } catch (e) {
    console.error("salaries read failed", e);
    return null;
  }
}
async function saveSalaries(map) {
  try {
    const ref = window._fs.doc(window._db, "paytracker_entries", SALARY_DOC);
    await window._fs.setDoc(ref, { value: map, adpPeriod: ADP_PERIOD });
    return true;
  } catch (e) {
    console.error("salaries write failed", e);
    return false;
  }
}
async function loadMySalary(uid) {
  try {
    const ref = window._fs.doc(window._db, "paytracker_entries", uid);
    const snap = await window._fs.getDoc(ref);
    MY_ADP_PERIOD = snap.exists() && snap.data() && snap.data().adpPeriod || null;
    return snap.exists() && snap.data() && Number(snap.data().salary) || 0;
  } catch (e) {
    return 0;
  }
}
async function saveMySalary(uid, annual, empId) {
  try {
    const ref = window._fs.doc(window._db, "paytracker_entries", uid);
    const o = empId && ADP_PERIOD[empId];
    await window._fs.setDoc(ref, { salary: Number(annual) || 0, adpPeriod: o ? { empId, annual: o.annual, amount: o.amount } : null }, { merge: true });
    return true;
  } catch (e) {
    console.error("my-salary write failed", e);
    return false;
  }
}
const ADJ_DOC = "adjustments";
async function loadAdjustments() {
  try {
    const ref = window._fs.doc(window._db, "paytracker_entries", ADJ_DOC);
    const snap = await window._fs.getDoc(ref);
    return snap.exists() && snap.data() && snap.data().value || {};
  } catch (e) {
    console.error("adjustments read failed", e);
    return null;
  }
}
async function saveAdjustments(map) {
  try {
    const ref = window._fs.doc(window._db, "paytracker_entries", ADJ_DOC);
    await window._fs.setDoc(ref, { value: map });
    return true;
  } catch (e) {
    console.error("adjustments write failed", e);
    return false;
  }
}
async function loadMyAdj(uid) {
  try {
    const ref = window._fs.doc(window._db, "paytracker_entries", uid);
    const snap = await window._fs.getDoc(ref);
    return snap.exists() && snap.data() && snap.data().adj || {};
  } catch (e) {
    return {};
  }
}
async function saveMyAdj(uid, map) {
  try {
    const ref = window._fs.doc(window._db, "paytracker_entries", uid);
    await window._fs.setDoc(ref, { adj: map }, { merge: true });
    return true;
  } catch (e) {
    console.error("my-adj write failed", e);
    return false;
  }
}
async function loadMyRoster(uid) {
  try {
    const snap = await window._fs.getDoc(window._fs.doc(window._db, "paytracker_entries", uid));
    const r = snap.exists() && snap.data() && snap.data().roster;
    return Array.isArray(r) ? r : null;
  } catch (e) {
    return null;
  }
}
async function loadMyAdminPto(uid) {
  try {
    const snap = await window._fs.getDoc(window._fs.doc(window._db, "paytracker_entries", uid));
    return snap.exists() && snap.data() && snap.data().adminPto || {};
  } catch (e) {
    return {};
  }
}
async function saveMyMirror(uid, roster, adminPto, isManager) {
  try {
    const ref = window._fs.doc(window._db, "paytracker_entries", uid);
    await window._fs.setDoc(ref, { roster, adminPto, isManager: !!isManager }, { merge: true });
    return true;
  } catch (e) {
    console.error("mirror write failed", e);
    return false;
  }
}
async function loadVisibleRoster(uid, owner) {
  try {
    const snap = await window._fs.getDoc(window._fs.doc(window._db, "paytracker", "employees"));
    const v = snap.exists() && snap.data() && snap.data().value;
    if (Array.isArray(v) && v.length) return v;
  } catch (e) {
    if (owner) console.error("roster read failed", e);
  }
  if (owner) return null;
  return await loadMyRoster(uid) || [];
}
const OWNER_LOADED = { employees: false, salaries: false, adjustments: false };
async function loadVisibleAdminPto(uid) {
  try {
    const snap = await window._fs.getDoc(window._fs.doc(window._db, "paytracker", "ptoAdmin"));
    const v = snap.exists() && snap.data() && snap.data().value;
    if (v && typeof v === "object" && Object.keys(v).length) return v;
  } catch (e) {
  }
  return await loadMyAdminPto(uid);
}
const ptoRosterRow = (s) => {
  const o = { id: s.id, name: s.name, salaryOnly: !!s.salaryOnly };
  if (s.ptoDays != null) o.ptoDays = s.ptoDays;
  if (s.startDate) o.startDate = s.startDate;
  return o;
};
function scopedRosterFor(emp, all, ptoApprover) {
  if (!emp) return [];
  const noCo = (s) => {
    const { company, ...rest } = s;
    return rest;
  };
  const out = [noCo(emp)];
  if (emp.isManager) {
    for (const s of all || []) if (s && s.managedBy === emp.id) out.push(noCo(s));
  }
  if (ptoApprover) {
    for (const s of all || []) if (s && !out.some((x) => x.id === s.id)) out.push(ptoRosterRow(s));
  }
  return out;
}
function scopedAdminPtoFor(emp, all, ptoAdmin, ptoApprover) {
  if (!emp) return {};
  if (ptoApprover) return { ...ptoAdmin || {} };
  const ids = /* @__PURE__ */ new Set([emp.id]);
  if (emp.isManager) {
    for (const s of all || []) if (s && s.managedBy === emp.id) ids.add(s.id);
  }
  const out = {};
  for (const id of ids) if ((ptoAdmin || {})[id]) out[id] = ptoAdmin[id];
  return out;
}
async function loadPublicUsernames() {
  try {
    const ref = window._fs.doc(window._db, "public", "usernames");
    const snap = await window._fs.getDoc(ref);
    if (snap.exists() && snap.data() && Array.isArray(snap.data().value)) return snap.data().value;
    return null;
  } catch (e) {
    return null;
  }
}
async function savePublicUsernames(list) {
  try {
    const ref = window._fs.doc(window._db, "public", "usernames");
    await window._fs.setDoc(ref, { value: list });
    return true;
  } catch (e) {
    console.error("usernames write failed", e);
    return false;
  }
}
async function savePublicRoster(employees) {
  const value = [], managed = [];
  for (const e of employees) {
    const u = String(e.username || "").trim().toLowerCase();
    if (!u) continue;
    value.push(u);
    if (e.managedBy) managed.push(u);
  }
  try {
    const ref = window._fs.doc(window._db, "public", "usernames");
    await window._fs.setDoc(ref, { value, managed });
    return true;
  } catch (e) {
    console.error("roster write failed", e);
    return false;
  }
}
async function loadPublicRoster() {
  try {
    const ref = window._fs.doc(window._db, "public", "usernames");
    const snap = await window._fs.getDoc(ref);
    const d = snap.exists() ? snap.data() : null;
    return { usernames: d && Array.isArray(d.value) ? d.value : null, dir: d && d.dir || {}, managed: d && Array.isArray(d.managed) ? d.managed : [] };
  } catch (e) {
    return { usernames: null, dir: {}, managed: [] };
  }
}
function ManagerView({ manager, employees, entries, upsertEntry, manualLocks, manualUnlocks, showToast }) {
  const managed = employees.filter((e) => e.managedBy === manager.id);
  const [selId, setSelId] = useState(() => managed[0] ? managed[0].id : null);
  const sel = managed.find((e) => e.id === selId) || managed[0] || null;
  if (!managed.length) {
    return /* @__PURE__ */ React.createElement("div", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "empty" }, `No staff are assigned to you yet. Ask the owner to set someone's "Entered by" to your name in Employees & rates.`));
  }
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "card" }, /* @__PURE__ */ React.createElement("h2", { style: { marginTop: 0 } }, "Enter hours for staff"), /* @__PURE__ */ React.createElement("p", { className: "hint" }, "Pick whose hours you're entering, then fill their days below. Switching keeps each person separate."), /* @__PURE__ */ React.createElement("div", { className: "manager-picker" }, managed.map((e) => /* @__PURE__ */ React.createElement("button", { key: e.id, className: "btn " + (sel && e.id === sel.id ? "btn-primary" : "btn-ghost"), onClick: () => setSelId(e.id) }, e.name)))), sel && /* @__PURE__ */ React.createElement(EntryView, { key: sel.id, emp: sel, entries, upsertEntry, certs: {}, certifyPeriod: () => {
  }, manualLocks, manualUnlocks, showToast }));
}
function PtoCalendar({ pto, allowance, startDate, onSubmit, onClose, onCancel, allowPast }) {
  const todayStr = todayISO();
  const t0 = parseDate(todayStr);
  const [calY, setCalY] = useState(t0.getFullYear());
  const [calM, setCalM] = useState(t0.getMonth());
  const [sel, setSel] = useState({});
  const byDate = {};
  for (const r of pto || []) byDate[r.date] = r;
  const yStart = ptoYearStartDate(startDate);
  const wStart = yStart ? localISO(yStart) : null;
  const wEnd = yStart ? localISO(new Date(yStart.getFullYear() + 1, yStart.getMonth(), yStart.getDate())) : null;
  const inThisYear = (date) => wStart ? date >= wStart && date < wEnd : String(date || "").slice(0, 4) === String(t0.getFullYear());
  const usedApproved = (pto || []).filter((r) => r.status === "approved" && inThisYear(r.date)).reduce((s, r) => s + ptoDayValue(r), 0);
  const requestedDays = (pto || []).filter((r) => r.status === "requested").reduce((s, r) => s + ptoDayValue(r), 0);
  const selDays = Object.values(sel).reduce((s, v) => s + (v.half ? 0.5 : 1), 0);
  const allow = Number(allowance) || 0;
  const remaining = Math.max(0, allow - usedApproved);
  const first = new Date(calY, calM, 1);
  const monthName = first.toLocaleDateString(void 0, { month: "long", year: "numeric" });
  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push(null);
  const dim = new Date(calY, calM + 1, 0).getDate();
  for (let d = 1; d <= dim; d++) cells.push(new Date(calY, calM, d));
  const cycle = (ds) => setSel((s) => {
    const cur = s[ds];
    const next = { ...s };
    if (!cur) next[ds] = { half: false };
    else if (!cur.half) next[ds] = { half: true };
    else delete next[ds];
    return next;
  });
  const prevM = () => {
    if (calM === 0) {
      setCalM(11);
      setCalY(calY - 1);
    } else setCalM(calM - 1);
  };
  const nextM = () => {
    if (calM === 11) {
      setCalM(0);
      setCalY(calY + 1);
    } else setCalM(calM + 1);
  };
  return /* @__PURE__ */ React.createElement("div", { className: "modal-backdrop", onClick: onClose }, /* @__PURE__ */ React.createElement("div", { className: "modal pto-modal", onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { className: "pto-head" }, /* @__PURE__ */ React.createElement("h3", null, allowPast ? "Enter PTO" : "Request PTO"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-ghost", style: { padding: "4px 10px" }, onClick: onClose }, "\u2715")), /* @__PURE__ */ React.createElement("div", { className: "pto-counter" }, /* @__PURE__ */ React.createElement("strong", null, remaining), " of ", allow, " day", allow === 1 ? "" : "s", " left", requestedDays > 0 ? /* @__PURE__ */ React.createElement("span", null, " \xB7 ", requestedDays, " requested") : null, selDays > 0 ? /* @__PURE__ */ React.createElement("span", null, " \xB7 selecting ", selDays) : null), /* @__PURE__ */ React.createElement("div", { className: "pto-monthnav" }, /* @__PURE__ */ React.createElement("button", { onClick: prevM, "aria-label": "Previous month" }, "\u2039"), /* @__PURE__ */ React.createElement("span", null, monthName), /* @__PURE__ */ React.createElement("button", { onClick: nextM, "aria-label": "Next month" }, "\u203A")), /* @__PURE__ */ React.createElement("div", { className: "pto-grid" }, ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => /* @__PURE__ */ React.createElement("div", { key: "dow" + i, className: "pto-dow" }, d[0])), cells.map((dt, i) => {
    if (!dt) return /* @__PURE__ */ React.createElement("div", { key: "b" + i, className: "pto-cell blank" });
    const ds = localISO(dt);
    const past = ds < todayStr;
    const ex = byDate[ds];
    const ss = sel[ds];
    const hardLocked = past && !allowPast || ex && ex.status === "approved";
    let cls = "pto-cell";
    if (ex && ex.status === "approved") cls += " approved";
    else if (ex && ex.status === "requested") cls += " requested";
    else if (ss) cls += ss.half ? " sel half" : " sel";
    else if (past && !allowPast) cls += " muted";
    return /* @__PURE__ */ React.createElement("div", { key: ds, className: cls, onClick: () => {
      if (hardLocked) return;
      if (ex && ex.status === "requested") {
        onCancel && onCancel(ds);
        return;
      }
      cycle(ds);
    } }, dt.getDate(), ss && ss.half || ex && ex.half ? /* @__PURE__ */ React.createElement("span", { className: "half-mark" }, "\xBD") : null);
  })), /* @__PURE__ */ React.createElement("div", { className: "pto-legend" }, /* @__PURE__ */ React.createElement("span", { className: "lg sel" }), " requested\xA0\xA0\xA0", /* @__PURE__ */ React.createElement("span", { className: "lg approved" }), " approved"), /* @__PURE__ */ React.createElement("div", { className: "pto-actions" }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-ghost", onClick: onClose }, "Cancel"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", disabled: selDays === 0, onClick: () => onSubmit(sel) }, "Submit", selDays > 0 ? " (" + selDays + "d)" : ""))));
}
function PtoAdmin({ employees, allPto, onSetStatus, onAddPto, showToast }) {
  const [addFor, setAddFor] = useState(null);
  const nameOf = (empId) => {
    const e = employees.find((x) => x.id === empId);
    return e ? adminName(e) : empId;
  };
  const sortedEmps = employees.filter((e) => !e.salaryOnly || Number(e.ptoDays) > 0).slice().sort(byAdminName);
  const sm = { padding: "5px 11px", fontSize: 13 };
  const byDate = {};
  for (const r of allPto || []) if (r.status === "requested" || r.status === "approved") (byDate[r.date] = byDate[r.date] || []).push(r);
  const overlapsFor = (rec) => (byDate[rec.date] || []).filter((o) => o.empId !== rec.empId);
  return /* @__PURE__ */ React.createElement("div", { className: "card" }, /* @__PURE__ */ React.createElement("h2", null, "Time off"), /* @__PURE__ */ React.createElement("p", { className: "hint" }, "Approve or deny requested PTO \u2014 one at a time or all of a person's at once. \u26A0 marks days when someone else is also off."), /* @__PURE__ */ React.createElement("div", { className: "emp-section" }, /* @__PURE__ */ React.createElement("label", null, "Enter PTO for someone (added as approved)"), /* @__PURE__ */ React.createElement("select", { value: "", onChange: (e) => {
    const emp = employees.find((x) => x.id === e.target.value);
    if (emp) setAddFor(emp);
  }, style: { maxWidth: 340 } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Choose an employee\u2026"), sortedEmps.map((e) => /* @__PURE__ */ React.createElement("option", { key: e.id, value: e.id }, adminName(e))))), addFor && /* @__PURE__ */ React.createElement(
    PtoCalendar,
    {
      pto: allPto.filter((r) => r.empId === addFor.id),
      allowance: addFor.ptoDays,
      startDate: addFor.startDate,
      allowPast: true,
      onClose: () => setAddFor(null),
      onSubmit: (sel) => {
        onAddPto(addFor, sel);
        setAddFor(null);
        showToast && showToast("PTO added for " + adminName(addFor));
      }
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "emp-section" }, /* @__PURE__ */ React.createElement("label", null, "PTO by employee"), (() => {
    const withPto = employees.filter((e) => Number(e.ptoDays) > 0 || (allPto || []).some((r) => r.empId === e.id)).sort(byAdminName);
    if (!withPto.length) return /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No PTO allowances or records yet.");
    return withPto.map((e) => {
      const recs = (allPto || []).filter((r) => r.empId === e.id).slice().sort((a, b) => a.date.localeCompare(b.date));
      const yStart = ptoYearStartDate(e.startDate);
      const wStart = yStart ? localISO(yStart) : null;
      const wEnd = yStart ? localISO(new Date(yStart.getFullYear() + 1, yStart.getMonth(), yStart.getDate())) : null;
      const inYear = (d) => wStart ? d >= wStart && d < wEnd : String(d || "").slice(0, 4) === todayISO().slice(0, 4);
      const used = recs.filter((r) => r.status === "approved" && inYear(r.date)).reduce((s, r) => s + ptoDayValue(r), 0);
      const pend = recs.filter((r) => r.status === "requested");
      const pendDays = pend.reduce((s, r) => s + ptoDayValue(r), 0);
      const allow = Number(e.ptoDays) || 0;
      const left = Math.max(0, allow - used);
      const pendItems = pend.map((r) => ({ _uid: r._uid, id: r.id }));
      return /* @__PURE__ */ React.createElement("div", { className: "pto-group", key: "sum" + e.id }, /* @__PURE__ */ React.createElement("div", { className: "pto-group-head" }, /* @__PURE__ */ React.createElement("strong", null, adminName(e)), /* @__PURE__ */ React.createElement("span", { className: "pto-group-count" }, allow > 0 ? `${used} used of ${allow} \xB7 ${left} left` : `${used} used (no allowance set)`, pendDays > 0 ? ` \xB7 ${pendDays} pending` : ""), pend.length > 0 && /* @__PURE__ */ React.createElement("span", { style: { marginLeft: "auto", whiteSpace: "nowrap" } }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-ghost", style: sm, onClick: () => onSetStatus(pendItems, "approved") }, "Approve all"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-danger", style: { ...sm, marginLeft: 8 }, onClick: () => onSetStatus(pendItems, null) }, "Deny all"))), recs.length === 0 && /* @__PURE__ */ React.createElement("div", { className: "pto-req" }, /* @__PURE__ */ React.createElement("span", { style: { color: "var(--muted)" } }, "No days recorded.")), recs.map((r) => {
        const ov = r.status === "requested" ? overlapsFor(r) : [];
        const item = r._admin ? { _admin: true, empId: r.empId, id: r.id } : { _uid: r._uid, id: r.id };
        return /* @__PURE__ */ React.createElement("div", { className: "pto-req", key: r.id }, /* @__PURE__ */ React.createElement("span", null, fmtShortYr(r.date), r.half ? " \xB7 \xBD day" : "", /* @__PURE__ */ React.createElement("span", { style: { marginLeft: 8, fontSize: 12, color: r.status === "requested" ? "var(--amber)" : "var(--muted)" } }, r.status === "requested" ? "requested" : r._admin ? "approved \xB7 admin-entered" : "approved"), !inYear(r.date) && r.status === "approved" ? /* @__PURE__ */ React.createElement("span", { style: { marginLeft: 8, fontSize: 12, color: "var(--faint)" } }, "(outside current PTO year)") : null, ov.length ? /* @__PURE__ */ React.createElement("span", { className: "pto-overlap" }, " \u26A0 also off: ", ov.map((o) => nameOf(o.empId)).join(", ")) : null), /* @__PURE__ */ React.createElement("span", { style: { whiteSpace: "nowrap" } }, r.status === "requested" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { className: "btn btn-ghost", style: sm, onClick: () => onSetStatus([item], "approved") }, "Approve"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-danger", style: { ...sm, marginLeft: 8 }, onClick: () => onSetStatus([item], null) }, "Deny")) : /* @__PURE__ */ React.createElement("button", { className: "btn btn-danger", style: sm, onClick: () => onSetStatus([item], null) }, "Remove")));
      }));
    });
  })()));
}
function App() {
  const [loaded, setLoaded] = useState(false);
  const [syncedAt, setSyncedAt] = useState(null);
  const [authUser, setAuthUser] = useState(void 0);
  const [tab, setTab] = useState("entry");
  const [employees, setEmployees] = useState([]);
  const [entries, setEntries] = useState([]);
  const [certs, setCerts] = useState({});
  const [salaries, setSalaries] = useState({});
  const [mySalary, setMySalary] = useState(0);
  const [adjustments, setAdjustments] = useState({});
  const [myAdj, setMyAdj] = useState({});
  const [pto, setPto] = useState([]);
  const [allPto, setAllPto] = useState([]);
  const [ptoAdmin, setPtoAdmin] = useState({});
  const [impersonate, setImpersonate] = useState(null);
  const [impersonateDoc, setImpersonateDoc] = useState(null);
  const [impersonateCerts, setImpersonateCerts] = useState({});
  const [manualLocks, setManualLocks] = useState([]);
  const [manualUnlocks, setManualUnlocks] = useState([]);
  const [toast, setToast] = useState("");
  const [loadError, setLoadError] = useState("");
  const isOwner = isOwnerUser(authUser);
  const employeesRef = useRef(employees);
  useEffect(() => {
    employeesRef.current = employees;
  }, [employees]);
  const uid = authUser ? authUser.uid : null;
  const myEmp = authUser && !isOwner ? employees.find((e) => {
    const ae = String(authUser.email || "").toLowerCase();
    return String(e.email || "").trim().toLowerCase() === ae && ae || npEmailFor(e.username) === ae;
  }) : null;
  const adminPtoFlat = Object.entries(ptoAdmin || {}).flatMap(([empId, list]) => (Array.isArray(list) ? list : []).map((r) => ({ ...r, empId, _admin: true })));
  const allPtoMerged = [...allPto, ...adminPtoFlat];
  const myPtoMerged = [...pto, ...myEmp ? adminPtoFlat.filter((r) => r.empId === myEmp.id) : []];
  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  }, []);
  const refreshBusy = useRef(false);
  const refresh = useCallback(async (user) => {
    const u = user || window._auth && window._auth.currentUser;
    if (!u) {
      setEmployees([]);
      setEntries([]);
      setManualLocks([]);
      setManualUnlocks([]);
      return;
    }
    if (refreshBusy.current) return;
    refreshBusy.current = true;
    try {
      const owner = isOwnerUser(u);
      const [emps, locks, unlocks, entries2, certs2, salaries2, mySalary2, adjustments2, myAdj2, myPto, everyPto, adminPto] = await Promise.all([
        loadVisibleRoster(u.uid, owner),
        // owner: full roster (null on failure); everyone else (incl. managers): own mirror
        sGet("manualLocks", []),
        sGet("manualUnlocks", []),
        owner ? loadAllEntries() : loadEntriesForUid(u.uid),
        owner ? Promise.resolve({}) : loadCertsForUid(u.uid),
        owner ? loadSalaries() : Promise.resolve({}),
        owner ? Promise.resolve(0) : loadMySalary(u.uid),
        owner ? loadAdjustments() : Promise.resolve({}),
        owner ? Promise.resolve({}) : loadMyAdj(u.uid),
        loadPto(u.uid),
        // the user's own PTO (owner has one too)
        owner || isPtoAdminUid(u.uid) ? loadAllPto() : Promise.resolve([]),
        // owner + PTO approver: everyone's PTO
        loadVisibleAdminPto(u.uid)
        // owner: all admin PTO; NP: own scoped mirror
      ]);
      const setIfChanged = (setter, next) => setter((prev) => JSON.stringify(prev) === JSON.stringify(next) ? prev : next);
      const failed = [];
      if (owner && emps === null) failed.push("roster");
      else {
        setIfChanged(setEmployees, emps && emps.length ? emps : []);
        if (owner) OWNER_LOADED.employees = true;
      }
      setIfChanged(setManualLocks, Array.isArray(locks) ? locks : []);
      setIfChanged(setManualUnlocks, Array.isArray(unlocks) ? unlocks : []);
      setIfChanged(setEntries, entries2);
      setIfChanged(setCerts, certs2);
      if (owner && salaries2 === null) failed.push("salaries");
      else {
        setIfChanged(setSalaries, salaries2 || {});
        if (owner) OWNER_LOADED.salaries = true;
      }
      setMySalary(mySalary2);
      if (owner && adjustments2 === null) failed.push("bonuses");
      else {
        setIfChanged(setAdjustments, adjustments2 || {});
        if (owner) OWNER_LOADED.adjustments = true;
      }
      setIfChanged(setMyAdj, myAdj2);
      setIfChanged(setPto, Array.isArray(myPto) ? myPto : []);
      setIfChanged(setAllPto, Array.isArray(everyPto) ? everyPto : []);
      setIfChanged(setPtoAdmin, adminPto && typeof adminPto === "object" ? adminPto : {});
      if (failed.length) setLoadError("Couldn't load " + failed.join(", ") + " \u2014 retrying. Edits are blocked until it loads.");
      else {
        setLoadError("");
        setSyncedAt(/* @__PURE__ */ new Date());
      }
    } finally {
      refreshBusy.current = false;
    }
  }, []);
  useEffect(() => {
    if (!window._auth || !window._authfns) {
      setAuthUser(null);
      setLoaded(true);
      return;
    }
    return window._authfns.onAuthStateChanged(window._auth, async (u) => {
      setAuthUser(u || null);
      await refresh(u);
      setLoaded(true);
    });
  }, [refresh]);
  useEffect(() => {
    const pull = () => {
      if (window._auth && window._auth.currentUser && !document.hidden) refresh();
    };
    const onVis = () => {
      if (!document.hidden) pull();
    };
    window.addEventListener("focus", pull);
    document.addEventListener("visibilitychange", onVis);
    const id = setInterval(pull, 6e4);
    return () => {
      window.removeEventListener("focus", pull);
      document.removeEventListener("visibilitychange", onVis);
      clearInterval(id);
    };
  }, [refresh]);
  useEffect(() => {
    if (!uid || !isOwner || !window._fs || !window._fs.onSnapshot) return;
    const ref = window._fs.doc(window._db, "paytracker", "employees");
    const unsub = window._fs.onSnapshot(ref, (snap) => {
      const v = snap.exists() && snap.data() ? snap.data().value : [];
      const next = Array.isArray(v) ? v : [];
      if (next.length) OWNER_LOADED.employees = true;
      setEmployees((prev) => JSON.stringify(prev) === JSON.stringify(next) ? prev : next);
    }, () => {
    });
    return () => {
      try {
        unsub && unsub();
      } catch (e) {
      }
    };
  }, [uid]);
  const stampedRef = useRef(false);
  useEffect(() => {
    if (!uid || isOwner || !myEmp || stampedRef.current) return;
    stampedRef.current = true;
    try {
      window._fs.setDoc(
        window._fs.doc(window._db, "paytracker_entries", uid),
        { empId: myEmp.id, username: normU(myEmp.username) },
        { merge: true }
      ).catch(() => {
      });
    } catch (e) {
    }
  }, [uid, isOwner, myEmp && myEmp.id]);
  const healedRef = useRef(false);
  useEffect(() => {
    if (!isOwner || healedRef.current) return;
    if (!entries.length && !Object.keys(salaries || {}).length) return;
    healedRef.current = true;
    const uidOf = (empId) => {
      const viaReg = ownDocForEmp(empId, entries);
      if (viaReg && !String(viaReg).startsWith("emp_")) return viaReg;
      const viaPto = (allPto.find((r) => r.empId === empId && r._uid && !String(r._uid).startsWith("emp_")) || {})._uid;
      return viaPto && (!DOC_OWNER[viaPto] || DOC_OWNER[viaPto] === empId) ? viaPto : null;
    };
    (async () => {
      for (const [empId, annual] of Object.entries(salaries || {})) {
        const docId = uidOf(empId);
        if (docId) await saveMySalary(docId, annual, empId);
      }
      const byEmp = {};
      for (const [pIdx, perEmp] of Object.entries(adjustments || {}))
        for (const [empId, a] of Object.entries(perEmp || {})) {
          const m = { bonus: Number(a.bonus) || 0, reimbursement: Number(a.reimbursement) || 0 };
          if (a.stipend != null && a.stipend !== "") m.stipend = Number(a.stipend) || 0;
          (byEmp[empId] = byEmp[empId] || {})[pIdx] = m;
        }
      for (const [empId, perPeriod] of Object.entries(byEmp)) {
        const docId = uidOf(empId);
        if (docId) await saveMyAdj(docId, perPeriod);
      }
      for (const e of employees || []) {
        const docId = uidOf(e.id);
        if (docId) await saveMyMirror(docId, scopedRosterFor(e, employees, isPtoAdminUid(docId)), scopedAdminPtoFor(e, employees, ptoAdmin, isPtoAdminUid(docId)), !!e.isManager);
      }
    })().catch(() => {
    });
  }, [isOwner, entries, salaries, adjustments, allPto, employees, ptoAdmin]);
  const persistEmployees = useCallback(async (next) => {
    if (!OWNER_LOADED.employees) {
      showToast("Roster not loaded \u2014 nothing saved. Retrying\u2026");
      refresh();
      return false;
    }
    let server;
    try {
      const snap = await window._fs.getDocFromServer(window._fs.doc(window._db, "paytracker", "employees"));
      server = snap.exists() && snap.data() && snap.data().value || [];
    } catch (e) {
      console.error("roster pre-save read failed", e);
      showToast("Can't reach server \u2014 nothing saved. Try again.");
      return false;
    }
    const seen = new Set([...employeesRef.current, ...next].map((e) => e && e.id));
    const unseen = (Array.isArray(server) ? server : []).filter((e) => e && !seen.has(e.id));
    if (unseen.length) {
      console.error("roster save refused \u2014 would drop", unseen.map((e) => e.name));
      showToast("Roster changed elsewhere \u2014 nothing saved. Reloading\u2026");
      refresh();
      return false;
    }
    setEmployees(next);
    await sSet("employees", next);
    await savePublicRoster(next);
    for (const e of next) {
      const docId = ownDocForEmp(e.id, entries);
      if (docId && !String(docId).startsWith("emp_"))
        await saveMyMirror(docId, scopedRosterFor(e, next, isPtoAdminUid(docId)), scopedAdminPtoFor(e, next, ptoAdmin, isPtoAdminUid(docId)), !!e.isManager);
    }
    return true;
  }, [entries, ptoAdmin, refresh, showToast]);
  const mirrorTarget = useCallback((empId) => {
    const docId = ownDocForEmp(empId, entries);
    return docId && !String(docId).startsWith("emp_") ? docId : null;
  }, [entries]);
  const persistSalaries = useCallback(async (map) => {
    if (!OWNER_LOADED.salaries) {
      showToast("Salaries not loaded \u2014 nothing saved. Retrying\u2026");
      refresh();
      return false;
    }
    setSalaries(map);
    await saveSalaries(map);
    for (const [empId, annual] of Object.entries(map)) {
      const docId = mirrorTarget(empId);
      if (docId) await saveMySalary(docId, annual, empId);
    }
  }, [mirrorTarget, refresh, showToast]);
  const persistAdjustments = useCallback(async (map) => {
    if (!OWNER_LOADED.adjustments) {
      showToast("Bonuses not loaded \u2014 nothing saved. Retrying\u2026");
      refresh();
      return false;
    }
    setAdjustments(map);
    await saveAdjustments(map);
    const byEmp = {};
    for (const [pIdx, perEmp] of Object.entries(map || {}))
      for (const [empId, a] of Object.entries(perEmp || {})) {
        const m = { bonus: Number(a.bonus) || 0, reimbursement: Number(a.reimbursement) || 0 };
        if (a.stipend != null && a.stipend !== "") m.stipend = Number(a.stipend) || 0;
        (byEmp[empId] = byEmp[empId] || {})[pIdx] = m;
      }
    for (const [empId, perPeriod] of Object.entries(byEmp)) {
      const docId = mirrorTarget(empId);
      if (docId) await saveMyAdj(docId, perPeriod);
    }
  }, [mirrorTarget, refresh, showToast]);
  const setPtoStatus = useCallback(async (items, newStatus) => {
    const adminItems = items.filter((it) => it._admin);
    const regItems = items.filter((it) => !it._admin);
    const byUid = {};
    for (const it of regItems) (byUid[it._uid] = byUid[it._uid] || []).push(it.id);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const whoBy = String(window._auth && window._auth.currentUser && window._auth.currentUser.email || "admin").toLowerCase();
    const approvedRecs = [];
    for (const [docId, ids] of Object.entries(byUid)) {
      const latest = await loadPto(docId);
      const next = newStatus === null ? latest.filter((r) => !ids.includes(r.id)) : latest.map((r) => ids.includes(r.id) ? { ...r, status: newStatus, approvedAt: now, approvedBy: whoBy } : r);
      if (newStatus === "approved") approvedRecs.push(...latest.filter((r) => ids.includes(r.id)));
      await savePto(docId, next);
    }
    if (adminItems.length || approvedRecs.length) {
      const map = await loadPtoAdmin();
      for (const it of adminItems)
        map[it.empId] = (map[it.empId] || []).filter((r) => r.id !== it.id);
      for (const r of approvedRecs)
        if (map[r.empId]) map[r.empId] = map[r.empId].filter((a) => a.date !== r.date);
      for (const k of Object.keys(map)) if (!map[k] || !map[k].length) delete map[k];
      await savePtoAdmin(map);
      setPtoAdmin(await loadPtoAdmin());
    }
    setAllPto(await loadAllPto());
  }, []);
  const addPtoForEmployee = useCallback(async (emp, sel) => {
    if (!emp) return;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const map = await loadPtoAdmin();
    const list = Array.isArray(map[emp.id]) ? map[emp.id] : [];
    const taken = /* @__PURE__ */ new Set([
      ...list.map((r) => r.date),
      ...allPto.filter((r) => r.empId === emp.id).map((r) => r.date)
    ]);
    const fresh = Object.entries(sel || {}).filter(([date]) => !taken.has(date)).map(([date, v]) => ({
      id: "pto_" + date + "_" + Math.random().toString(36).slice(2, 6),
      empId: emp.id,
      date,
      half: !!(v && v.half),
      status: "approved",
      approvedAt: now,
      by: String(window._auth && window._auth.currentUser && window._auth.currentUser.email || "admin").toLowerCase()
    }));
    if (!fresh.length) return;
    map[emp.id] = [...list, ...fresh];
    await savePtoAdmin(map);
    setPtoAdmin(await loadPtoAdmin());
  }, [allPto]);
  const setPeriodLock = useCallback(async (periodIndex, shouldLock) => {
    const curLocks = new Set(await sGet("manualLocks", []) || []);
    const curUnlocks = new Set(await sGet("manualUnlocks", []) || []);
    if (shouldLock) {
      curLocks.add(periodIndex);
      curUnlocks.delete(periodIndex);
    } else {
      curUnlocks.add(periodIndex);
      curLocks.delete(periodIndex);
    }
    const nextLocks = [...curLocks], nextUnlocks = [...curUnlocks];
    setManualLocks(nextLocks);
    setManualUnlocks(nextUnlocks);
    await sSet("manualLocks", nextLocks);
    await sSet("manualUnlocks", nextUnlocks);
  }, []);
  const upsertEntry = useCallback(async (entry) => {
    if (!uid) return { saved: false };
    const latest = await loadEntriesForUid(uid);
    const rest = latest.filter((e) => !(e.empId === entry.empId && e.date === entry.date));
    const hasCounts = entry.counts && Object.values(entry.counts).some((v) => Number(v) > 0);
    const hasOther = entry.other && Number(entry.other.amount) > 0;
    const hasAny = hasCounts || hasOther;
    const next = hasAny ? [...rest, entry] : rest;
    const ok = await saveEntriesForUid(uid, next);
    if (ok) setEntries(next);
    return { saved: ok, hasAny };
  }, [uid]);
  const certifyPeriod = useCallback(async (periodIdx, cap) => {
    if (!uid) return;
    const at = (/* @__PURE__ */ new Date()).toISOString();
    setCerts((c) => ({ ...c, [String(periodIdx)]: { cap, at } }));
    await saveCertForUid(uid, periodIdx, cap, at);
  }, [uid]);
  const requestPto = useCallback(async (sel) => {
    if (!uid) return;
    const empId = myEmp && myEmp.id || null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const latest = await loadPto(uid);
    const taken = new Set(latest.map((r) => r.date));
    const fresh = Object.entries(sel || {}).filter(([date]) => !taken.has(date)).map(([date, v]) => ({ id: "pto_" + date + "_" + Math.random().toString(36).slice(2, 6), empId, date, half: !!(v && v.half), status: "requested", requestedAt: now }));
    if (!fresh.length) return true;
    const merged = [...latest, ...fresh];
    const ok = await savePto(uid, merged);
    if (ok) setPto(merged);
    return ok;
  }, [uid, myEmp]);
  const cancelPto = useCallback(async (date) => {
    if (!uid) return;
    const latest = await loadPto(uid);
    const next = latest.filter((r) => !(r.date === date && r.status === "requested"));
    if (next.length === latest.length) return;
    setPto(next);
    await savePto(uid, next);
  }, [uid]);
  const startImpersonate = useCallback(async (emp) => {
    if (!emp) return;
    let docId;
    if (emp.isManager) {
      const managedIds = new Set(employees.filter((e) => e.managedBy === emp.id).map((e) => e.id));
      docId = (entries.find((e) => managedIds.has(e.empId)) || {})._uid || resolveUidForEmp(emp.id, entries) || emp.id;
    } else {
      docId = resolveUidForEmp(emp.id, entries) || emp.id;
    }
    setImpersonateDoc(docId);
    setImpersonateCerts({});
    setImpersonate(emp);
    try {
      window.scrollTo(0, 0);
    } catch (e) {
    }
    loadCertsForUid(docId).then(setImpersonateCerts).catch(() => {
    });
  }, [entries, employees]);
  const exitImpersonate = useCallback(() => {
    setImpersonate(null);
    setImpersonateDoc(null);
    setImpersonateCerts({});
  }, []);
  const upsertForImpersonated = useCallback(async (entry) => {
    const docId = impersonateDoc || impersonate && impersonate.id;
    if (!docId) return { saved: false };
    const latest = await loadEntriesForUid(docId);
    const rest = latest.filter((e) => !(e.empId === entry.empId && e.date === entry.date));
    const hasCounts = entry.counts && Object.values(entry.counts).some((v) => Number(v) > 0);
    const hasOther = entry.other && Number(entry.other.amount) > 0;
    const hasAny = hasCounts || hasOther;
    const next = hasAny ? [...rest, entry] : rest;
    const ok = await saveEntriesForUid(docId, next);
    if (ok) setEntries(await loadAllEntries());
    return { saved: ok, hasAny };
  }, [impersonate, impersonateDoc]);
  const certifyForImpersonated = useCallback(async (periodIdx, cap) => {
    const docId = impersonateDoc || impersonate && impersonate.id;
    if (!docId) return;
    const at = (/* @__PURE__ */ new Date()).toISOString();
    setImpersonateCerts((c) => ({ ...c, [String(periodIdx)]: { cap, at } }));
    await saveCertForUid(docId, periodIdx, cap, at);
  }, [impersonate, impersonateDoc]);
  const requestPtoForImpersonated = useCallback(async (sel) => {
    const docId = impersonateDoc;
    if (!docId || !impersonate) return;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const latest = await loadPto(docId);
    const taken = new Set(latest.map((r) => r.date));
    const fresh = Object.entries(sel || {}).filter(([date]) => !taken.has(date)).map(([date, v]) => ({ id: "pto_" + date + "_" + Math.random().toString(36).slice(2, 6), empId: impersonate.id, date, half: !!(v && v.half), status: "requested", requestedAt: now, by: "admin" }));
    if (!fresh.length) return;
    await savePto(docId, [...latest, ...fresh]);
    setAllPto(await loadAllPto());
  }, [impersonate, impersonateDoc]);
  const cancelPtoForImpersonated = useCallback(async (date) => {
    const docId = impersonateDoc;
    if (!docId) return;
    const latest = await loadPto(docId);
    const next = latest.filter((r) => !(r.date === date && r.status === "requested"));
    if (next.length === latest.length) return;
    await savePto(docId, next);
    setAllPto(await loadAllPto());
  }, [impersonate, impersonateDoc]);
  const deleteOwnerEntry = useCallback(async (entry) => {
    if (!entry || !entry._uid) return;
    const latest = await loadEntriesForUid(entry._uid);
    await saveEntriesForUid(entry._uid, latest.filter((e) => e.id !== entry.id));
    setEntries(await loadAllEntries());
  }, []);
  const signOutNow = useCallback(async () => {
    try {
      await window._authfns.signOut(window._auth);
    } catch (e) {
    }
    try {
      window.location.replace(window.location.pathname + "?v=" + Date.now());
    } catch (e) {
      try {
        window.location.reload();
      } catch (e2) {
        setTab("entry");
        showToast("Signed out");
      }
    }
  }, [showToast]);
  if (!loaded) return /* @__PURE__ */ React.createElement("div", { className: "wrap" }, /* @__PURE__ */ React.createElement("div", { className: "empty" }, "Loading\u2026"));
  return /* @__PURE__ */ React.createElement("div", { className: "wrap" + (isOwner && !impersonate ? " wide" : "") }, /* @__PURE__ */ React.createElement("div", { className: "brand-header" }, /* @__PURE__ */ React.createElement("img", { className: "brand-logo", src: "data:image/png;base64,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oMYzpspXyqkpq6c1BOCEQw999sz77tvFfvqr2bOnAZjWTyRVwXW6wFaqqYC+vsELnnlmcKx2dSOpgBzKrFRRaoUIESJEiBAhIlgHJgSgJQCdCtCRSBASwLyefRc03g2oIxMJ2tLTIyXWD1kSxG1Fo7HnuDOR0I/399Pc2lp5vL8/mlMRIkSIsA8R6tqn77vPTOXSa9FiMEWJV/jvJaOM0WgCFZK1kb9fsrP0TnBZhAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRIkSIECFChAgRDh78f+NeVFIcspuHAAAAAElFTkSuQmCC", alt: "Houston Renal Group" })), authUser && /* @__PURE__ */ React.createElement("div", { className: "topbar" }, /* @__PURE__ */ React.createElement("h1", null, "Pay Tracker"), (isOwner || myEmp) && /* @__PURE__ */ React.createElement("button", { className: "btn btn-ghost", style: { fontSize: 13, padding: "6px 12px" }, onClick: signOutNow }, "Sign out")), !authUser && /* @__PURE__ */ React.createElement(LoginScreen, { showToast }), isOwner && impersonate && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "impersonate-bar" }, /* @__PURE__ */ React.createElement("span", null, "\u{1F441} Viewing as ", /* @__PURE__ */ React.createElement("strong", null, adminName(impersonate)), impersonate.isManager ? " (office manager) \u2014 their staff page" : " \u2014 edits save to their record (audit)."), /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: exitImpersonate }, "Exit view")), impersonate.isManager ? /* @__PURE__ */ React.createElement(
    ManagerView,
    {
      key: impersonate.id,
      manager: impersonate,
      employees,
      entries,
      upsertEntry: upsertForImpersonated,
      manualLocks,
      manualUnlocks,
      showToast
    }
  ) : /* @__PURE__ */ React.createElement(
    EntryView,
    {
      key: impersonate.id,
      emp: impersonate,
      entries,
      upsertEntry: upsertForImpersonated,
      certs: impersonateCerts,
      certifyPeriod: certifyForImpersonated,
      manualLocks,
      manualUnlocks,
      audit: true,
      baseSalary: salaries[impersonate.id],
      empAdj: (() => {
        const o = {};
        for (const [p, byEmp] of Object.entries(adjustments || {})) if (byEmp && byEmp[impersonate.id]) o[p] = byEmp[impersonate.id];
        return o;
      })(),
      pto: allPtoMerged.filter((r) => r.empId === impersonate.id),
      ptoAllowance: impersonate.ptoDays,
      ptoStartDate: impersonate.startDate,
      onRequestPto: ptoEligible(impersonate) ? requestPtoForImpersonated : void 0,
      onCancelPto: ptoEligible(impersonate) ? cancelPtoForImpersonated : void 0,
      showToast
    }
  )), isOwner && !impersonate && /* @__PURE__ */ React.createElement(
    OwnerView,
    {
      employees,
      entries,
      salaries,
      adjustments,
      manualLocks,
      manualUnlocks,
      setPeriodLock,
      persistEmployees,
      persistSalaries,
      persistAdjustments,
      deleteEntry: deleteOwnerEntry,
      allPto: allPtoMerged,
      onSetPtoStatus: setPtoStatus,
      onAddPto: addPtoForEmployee,
      onViewAs: startImpersonate,
      syncedAt,
      loadError,
      onRefresh: refresh,
      showToast
    }
  ), authUser && !isOwner && (!myEmp ? /* @__PURE__ */ React.createElement("div", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "empty" }, "You're signed in, but your account isn't in the roster yet. Ask the owner to add your email in Employees & rates, then sign out and back in.")) : /* @__PURE__ */ React.createElement(React.Fragment, null, isPtoAdminUid(uid) && /* @__PURE__ */ React.createElement("div", { className: "tabs" }, /* @__PURE__ */ React.createElement("button", { className: "tab" + (tab !== "pto" ? " active" : ""), onClick: () => setTab("entry") }, "My pay"), /* @__PURE__ */ React.createElement("button", { className: "tab" + (tab === "pto" ? " active" : ""), onClick: () => setTab("pto") }, "Time off", (() => {
    const n = allPtoMerged.filter((r) => r.status === "requested").length;
    return n ? " (" + n + ")" : "";
  })())), isPtoAdminUid(uid) && tab === "pto" ? /* @__PURE__ */ React.createElement(PtoAdmin, { employees, allPto: allPtoMerged, onSetStatus: setPtoStatus, onAddPto: addPtoForEmployee, showToast }) : myEmp.isManager ? /* @__PURE__ */ React.createElement(ManagerView, { manager: myEmp, employees, entries, upsertEntry, manualLocks, manualUnlocks, showToast }) : myEmp.managedBy ? /* @__PURE__ */ React.createElement("div", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "empty" }, "Your hours are entered for you \u2014 there's nothing to log here. Reach out to the office if something looks off.")) : /* @__PURE__ */ React.createElement(
    EntryView,
    {
      emp: myEmp,
      entries,
      upsertEntry,
      certs,
      certifyPeriod,
      manualLocks,
      manualUnlocks,
      baseSalary: mySalary,
      empAdj: myAdj,
      pto: myPtoMerged,
      ptoAllowance: myEmp && myEmp.ptoDays,
      ptoStartDate: myEmp && myEmp.startDate,
      onRequestPto: ptoEligible(myEmp) ? requestPto : void 0,
      onCancelPto: ptoEligible(myEmp) ? cancelPto : void 0,
      showToast
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "toast" + (toast ? " show" : "") }, toast));
}
function LoginScreen({ showToast }) {
  return /* @__PURE__ */ React.createElement("div", { className: "card lock-screen" }, /* @__PURE__ */ React.createElement(EmailLogin, { showToast }));
}
function EmailLogin({ showToast }) {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async (e) => {
    if (e) e.preventDefault();
    setErr("");
    const em = String(email || "").trim().toLowerCase();
    if (!em || !em.includes("@")) {
      setErr("Enter the email your account is set up with.");
      return;
    }
    setBusy(true);
    try {
      await window._authfns.signInWithEmailAndPassword(window._auth, em, pw);
    } catch (ex) {
      setErr("Wrong email or password. New here? Use \u201CForgot password\u201D or ask the admin.");
    } finally {
      setBusy(false);
    }
  };
  const reset = async () => {
    setErr("");
    const em = String(email || "").trim().toLowerCase();
    if (!em || !em.includes("@")) {
      setErr("Enter your email first, then tap \u201CForgot password\u201D.");
      return;
    }
    setBusy(true);
    try {
      await window._authfns.sendPasswordResetEmail(window._auth, em);
      showToast("If that email has an account, a reset link is on its way.");
    } catch (ex) {
      setErr("Couldn\u2019t send a reset link. Check the email or ask the admin.");
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ React.createElement("form", { onSubmit: submit }, /* @__PURE__ */ React.createElement("h2", null, "Sign in"), /* @__PURE__ */ React.createElement("p", { className: "hint" }, "Enter your email and password. Your browser can save these."), /* @__PURE__ */ React.createElement("label", null, "Email"), /* @__PURE__ */ React.createElement("input", { type: "email", autoComplete: "username", value: email, onChange: (e) => setEmail(e.target.value), placeholder: "you@example.com", autoFocus: true }), /* @__PURE__ */ React.createElement("div", { style: { height: 12 } }), /* @__PURE__ */ React.createElement("label", null, "Password"), /* @__PURE__ */ React.createElement("input", { type: "password", autoComplete: "current-password", value: pw, onChange: (e) => setPw(e.target.value) }), err && /* @__PURE__ */ React.createElement("div", { className: "fixed-note", style: { color: "var(--danger)", marginTop: 8 } }, err), /* @__PURE__ */ React.createElement("div", { style: { height: 14 } }), /* @__PURE__ */ React.createElement("button", { type: "submit", className: "btn btn-primary", style: { width: "100%" }, disabled: busy }, busy ? "Signing in\u2026" : "Sign in"), /* @__PURE__ */ React.createElement("div", { style: { height: 8 } }), /* @__PURE__ */ React.createElement("button", { type: "button", className: "btn btn-ghost", style: { width: "100%", fontSize: 13 }, onClick: reset, disabled: busy }, "Forgot password?"));
}
function EntryView({ emp, entries, upsertEntry, certs, certifyPeriod, manualLocks, manualUnlocks, showToast, audit, baseSalary, empAdj, pto, ptoAllowance, ptoStartDate, onRequestPto, onCancelPto }) {
  const [ptoOpen, setPtoOpen] = useState(false);
  const ptoEnabled = !!onRequestPto;
  const approvedPto = (pto || []).filter((r) => r.status === "approved" && r.date >= todayISO()).sort((a, b) => a.date.localeCompare(b.date));
  const requestedPto = (pto || []).filter((r) => r.status === "requested" && r.date >= todayISO()).sort((a, b) => a.date.localeCompare(b.date));
  const ptoFmt = (list) => list.map((r) => fmtShort(r.date) + (r.half ? " \xBD" : "")).join(", ");
  const [date, setDate] = useState(todayISO());
  const [counts, setCounts] = useState({});
  const [shift, setShift] = useState("regular");
  const [extraCertAt, setExtraCertAt] = useState("");
  const [periodIdx, setPeriodIdx] = useState(currentPeriodIndex());
  const [otherOn, setOtherOn] = useState(false);
  const [otherAmt, setOtherAmt] = useState("");
  const [otherNote, setOtherNote] = useState("");
  const [entryDirty, setEntryDirty] = useState(false);
  const [entrySaving, setEntrySaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const entryDirtyRef = useRef(false);
  const markEntryDirty = () => {
    entryDirtyRef.current = true;
    setEntryDirty(true);
  };
  const clearEntryDirty = () => {
    entryDirtyRef.current = false;
    setEntryDirty(false);
  };
  const dateLocked = date ? dateInLockedPeriod(date, manualLocks, manualUnlocks) : false;
  const maxPeriodIdx = currentPeriodIndex();
  const period = periodByIndex(periodIdx);
  const periodDays = Array.from({ length: PERIOD_LEN_DAYS }, (_, i) => fmtISO(addDays(parseDate(period.start), i)));
  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dayEntries = (iso) => emp ? entries.filter((e) => e.empId === emp.id && e.date === iso) : [];
  const dayDollars = (iso) => dayEntries(iso).reduce((s, e) => s + payForEntry(emp, e), 0);
  const periodDollars = periodDays.reduce((s, iso) => s + dayDollars(iso), 0);
  const cap = Number(emp && emp.patientCap) || 0;
  const capped = cap > 0;
  const cert = certs && certs[String(periodIdx)];
  const certifiedForPeriod = !capped || cert && Number(cert.cap) === cap;
  const onExtraShift = capped && shift === "extra";
  const extraOnly = !capped && !!(emp && emp.fixedEligible && emp.extraShiftCert === true);
  const extraGateOpen = !extraOnly || !!extraCertAt;
  const gateOpen = (certifiedForPeriod || onExtraShift) && extraGateOpen || !!audit;
  const basePr = proratedBase(baseSalary, period, emp);
  const baseBiweekly = basePr.base;
  const baseProrated = basePr.days > 0 && basePr.days < basePr.of;
  const periodAdj = empAdj && empAdj[String(periodIdx)] || {};
  const periodBonus = Number(periodAdj.bonus) || 0;
  const periodReimb = Number(periodAdj.reimbursement) || 0;
  const periodStipend = periodAdj.stipend != null && periodAdj.stipend !== "" ? Number(periodAdj.stipend) || 0 : emp ? stipendFor(emp, period) : 0;
  const periodLabel = fmtShortYr(period.start) + " \u2013 " + fmtShortYr(period.end);
  useEffect(() => {
    if (periodIndexFor(date) !== periodIdx) setDate(period.start);
  }, [periodIdx]);
  useEffect(() => {
    if (!emp) return;
    const es = dayEntries(date);
    const merged = {};
    es.forEach((e) => Object.entries(e.counts || {}).forEach(([k, v]) => {
      merged[k] = (merged[k] || 0) + Number(v || 0);
    }));
    setCounts(merged);
    const withShift = es.find((e) => e.shift);
    setShift(withShift && withShift.shift === "extra" ? "extra" : "regular");
    const withCert = dayEntries(date).find((e) => e.extraCert && e.extraCert.at);
    setExtraCertAt(withCert ? withCert.extraCert.at : "");
    const withOther = es.find((e) => e.other && Number(e.other.amount) > 0);
    if (withOther) {
      setOtherOn(true);
      setOtherAmt(String(withOther.other.amount));
      setOtherNote(withOther.other.note || "");
    } else {
      setOtherOn(false);
      setOtherAmt("");
      setOtherNote("");
    }
    clearEntryDirty();
  }, [date, emp && emp.id]);
  const visibleTypes = emp ? ALL_TYPES.filter((t) => {
    if (isFixed(t.key)) return !!emp.fixedEligible;
    const r = emp.rates?.[t.key];
    return r != null && Number(r) > 0;
  }) : [];
  const noPayTypes = !!emp && visibleTypes.length === 0 && !OTHER_ENABLED;
  const typeCount = (key, raw) => {
    if (raw !== "" && !/^\d*\.?\d*$/.test(raw)) return;
    if (raw !== "" && QTY_MAX[key] != null && Number(raw) > QTY_MAX[key]) raw = String(QTY_MAX[key]);
    setCounts((c) => ({ ...c, [key]: raw }));
    markEntryDirty();
  };
  const bump = (key, delta) => {
    setCounts((c) => {
      const n = capQty(key, Math.max(0, qtyRound(key, Number(c[key] || 0) + delta)));
      return { ...c, [key]: n };
    });
    markEntryDirty();
  };
  const liveTotal = (emp ? visibleTypes.reduce((sum, t) => {
    const qty = Number(counts[t.key] || 0);
    const rate = isFixed(t.key) ? t.rate : Number(emp.rates?.[t.key] || 0);
    return sum + qty * rate;
  }, 0) : 0) + (otherOn && Number(otherAmt) > 0 ? Number(otherAmt) : 0);
  const buildEntry = () => {
    if (!emp) return { skip: true };
    let other = null;
    if (otherOn) {
      if (!(Number(otherAmt) > 0) || !otherNote.trim()) return { incomplete: true };
      other = { amount: Math.round(Number(otherAmt) * 100) / 100, note: otherNote.trim() };
    }
    const cleanCounts = {};
    Object.keys(counts).forEach((k) => {
      const n = capQty(k, qtyRound(k, Number(counts[k] || 0)));
      if (n > 0) cleanCounts[k] = n;
    });
    const existing = dayEntries(date);
    if (!Object.keys(cleanCounts).length && !other && existing.length === 0) return { skip: true };
    const id = existing[0] && existing[0].id || "e_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
    const entry = { id, empId: emp.id, username: normU(emp.username), date, counts: cleanCounts };
    if (other) entry.other = other;
    if (extraOnly && extraCertAt) entry.extraCert = { at: extraCertAt };
    if (capped) entry.shift = shift;
    return { entry };
  };
  const saveEntry = async () => {
    if (date > todayISO()) {
      clearEntryDirty();
      return;
    }
    const r = buildEntry();
    if (r.incomplete) return;
    if (r.skip) {
      clearEntryDirty();
      return;
    }
    setEntrySaving(true);
    const res = await upsertEntry(r.entry);
    setEntrySaving(false);
    if (!res || res.saved === false) {
      setSaveFailed(true);
      return;
    }
    setSaveFailed(false);
    clearEntryDirty();
  };
  const flushEntry = () => {
    if (entryDirtyRef.current) saveEntry();
  };
  useEffect(() => {
    if (!entryDirty) return;
    const id = setTimeout(() => saveEntry(), 700);
    return () => clearTimeout(id);
  }, [entryDirty, counts, otherOn, otherAmt, otherNote]);
  return /* @__PURE__ */ React.createElement("div", { className: "card" }, ptoOpen && /* @__PURE__ */ React.createElement(
    PtoCalendar,
    {
      pto,
      allowance: ptoAllowance,
      startDate: ptoStartDate,
      onClose: () => setPtoOpen(false),
      onCancel: (date2) => {
        onCancelPto && onCancelPto(date2);
        showToast && showToast("PTO request canceled");
      },
      onSubmit: async (sel) => {
        const ok = await onRequestPto(sel);
        setPtoOpen(false);
        showToast && showToast(ok === false ? "\u26A0 Couldn't submit your PTO request \u2014 try again" : "PTO request submitted");
      }
    }
  ), /* @__PURE__ */ React.createElement("h2", null, noPayTypes ? "Your pay" : "Log your work"), /* @__PURE__ */ React.createElement("p", { className: "hint" }, noPayTypes ? /* @__PURE__ */ React.createElement(React.Fragment, null, "Signed in as ", /* @__PURE__ */ React.createElement("strong", null, emp.name), ". You're salaried \u2014 there's nothing to log day-to-day.") : /* @__PURE__ */ React.createElement(React.Fragment, null, "Logging as ", /* @__PURE__ */ React.createElement("strong", null, emp.name), ". Tap a day below to add or edit it.")), ptoEnabled && /* @__PURE__ */ React.createElement("div", { className: "pto-line" }, approvedPto.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "pto-status" }, "Approved PTO: ", ptoFmt(approvedPto)), requestedPto.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "pto-status pending" }, "Requested PTO: ", ptoFmt(requestedPto), " \xB7 pending"), /* @__PURE__ */ React.createElement("a", { className: "pto-link", onClick: () => setPtoOpen(true) }, "Request PTO")), emp && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { height: 22 } }), /* @__PURE__ */ React.createElement("div", { className: "period-nav" }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => {
    flushEntry();
    setPeriodIdx((i) => i - 1);
  }, "aria-label": "Previous pay period" }, "\u2039"), /* @__PURE__ */ React.createElement("div", { className: "pn-label" }, fmtShortYr(period.start), " \u2013 ", fmtShortYr(period.end)), /* @__PURE__ */ React.createElement("button", { onClick: () => {
    flushEntry();
    setPeriodIdx((i) => Math.min(maxPeriodIdx, i + 1));
  }, disabled: periodIdx >= maxPeriodIdx, "aria-label": "Next pay period" }, "\u203A")), /* @__PURE__ */ React.createElement("div", { className: "period-total" }, baseBiweekly > 0 || periodBonus > 0 || periodReimb > 0 || periodStipend > 0 ? /* @__PURE__ */ React.createElement("div", { className: "pay-breakdown" }, baseBiweekly > 0 && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", null, "Base", baseProrated ? " (prorated " + basePr.days + "/" + basePr.of + " weekdays)" : ""), /* @__PURE__ */ React.createElement("span", { className: "pay" }, money(baseBiweekly))), (!noPayTypes || periodDollars > 0) && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", null, "Variable"), /* @__PURE__ */ React.createElement("span", { className: "pay" }, money(periodDollars))), periodBonus > 0 && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", null, "Bonus"), /* @__PURE__ */ React.createElement("span", { className: "pay" }, money(periodBonus))), periodReimb > 0 && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", null, "Reimbursement"), /* @__PURE__ */ React.createElement("span", { className: "pay" }, money(periodReimb))), periodStipend > 0 && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", null, emp && String(emp.stipendNote || "").trim() || "Stipend"), /* @__PURE__ */ React.createElement("span", { className: "pay" }, money(periodStipend))), /* @__PURE__ */ React.createElement("div", { className: "pay-total" }, /* @__PURE__ */ React.createElement("span", null, "Total"), /* @__PURE__ */ React.createElement("span", { className: "pay" }, money(baseBiweekly + periodDollars + periodBonus + periodReimb + periodStipend)))) : /* @__PURE__ */ React.createElement("span", null, "This period:", /* @__PURE__ */ React.createElement("span", { className: "pay", style: { marginLeft: 6 } }, money(periodDollars))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "var(--muted)", marginTop: 4 } }, "Payday ", period.paydayLabel))), !noPayTypes && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { height: 12 } }), /* @__PURE__ */ React.createElement("div", { className: "week-grid" }, DOW.map((d) => /* @__PURE__ */ React.createElement("div", { className: "dow", key: "dow-" + d }, d)), periodDays.map((iso) => {
    const logged = dayEntries(iso).length > 0;
    const locked = dateInLockedPeriod(iso, manualLocks, manualUnlocks);
    const future = iso > todayISO();
    const cls = "day-cell" + (iso === date ? " selected" : "") + (logged ? " logged" : "") + (iso === todayISO() ? " today" : "") + (locked ? " locked" : "") + (future ? " future" : "");
    return /* @__PURE__ */ React.createElement(
      "div",
      {
        className: cls,
        key: iso,
        title: future ? "Can't log a future date" : void 0,
        onClick: () => {
          if (future) return;
          flushEntry();
          setDate(iso);
        }
      },
      /* @__PURE__ */ React.createElement("div", { className: "dnum" }, parseDate(iso).getDate(), locked ? " \u{1F512}" : ""),
      logged ? /* @__PURE__ */ React.createElement("div", { className: "damt" }, money(dayDollars(iso))) : /* @__PURE__ */ React.createElement("div", { className: "dempty" }, "\u2014")
    );
  })), dateLocked && /* @__PURE__ */ React.createElement("div", { className: "fixed-note", style: { color: "var(--amber)", marginTop: 12 } }, "Heads up: ", fmtShortYr(date), " is in a pay period that's already locked for payroll. You can still save, but the owner will be notified it came in late."))), emp && capped && !dateLocked && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14 } }, /* @__PURE__ */ React.createElement("label", { style: { marginBottom: 6 } }, "Shift type for ", fmtShort(date)), /* @__PURE__ */ React.createElement("div", { className: "tabs", style: { marginBottom: 0 } }, /* @__PURE__ */ React.createElement("button", { className: "tab" + (shift === "regular" ? " active" : ""), onClick: () => {
    if (shift !== "regular") {
      setShift("regular");
      markEntryDirty();
    }
  } }, "Regular shift"), /* @__PURE__ */ React.createElement("button", { className: "tab" + (shift === "extra" ? " active" : ""), onClick: () => {
    if (shift !== "extra") {
      setShift("extra");
      markEntryDirty();
    }
  } }, "Extra shift")), onExtraShift && /* @__PURE__ */ React.createElement("div", { className: "fixed-note", style: { marginTop: 8, color: "var(--accent-ink)" } }, "Extra shift \u2014 not covered by your salary cap. Log ", /* @__PURE__ */ React.createElement("strong", null, "every"), " patient you saw; no certification needed.")), emp && capped && shift === "regular" && !certifiedForPeriod && !audit && /* @__PURE__ */ React.createElement("div", { className: "cap-gate" }, /* @__PURE__ */ React.createElement("div", { className: "cap-gate-title" }, "\u26A0 Salary cap"), /* @__PURE__ */ React.createElement("div", { className: "cap-gate-body" }, "Your salary covers your first ", /* @__PURE__ */ React.createElement("strong", null, cap), " patients this pay period (", periodLabel, "). Only log ", /* @__PURE__ */ React.createElement("strong", null, "additional"), " consults / follow-ups here."), /* @__PURE__ */ React.createElement("label", { className: "cap-gate-check" }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: false, onChange: () => certifyPeriod(periodIdx, cap) }), /* @__PURE__ */ React.createElement("span", null, "I certify I've met my ", cap, "-patient cap this period and these are additional patients."))), emp && capped && shift === "regular" && !certifiedForPeriod && audit && /* @__PURE__ */ React.createElement("div", { className: "fixed-note", style: { marginTop: 14, color: "var(--amber)" } }, "\u26A0 Hasn't certified the ", cap, "-patient cap this period \u2014 you're editing as owner (audit)."), emp && capped && shift === "regular" && certifiedForPeriod && /* @__PURE__ */ React.createElement("div", { className: "fixed-note", style: { marginTop: 14, color: "var(--accent-ink)" } }, "\u2713 Certified for ", periodLabel, " \u2014 logging additional patients."), emp && extraOnly && !extraCertAt && !audit && /* @__PURE__ */ React.createElement("div", { className: "cap-gate" }, /* @__PURE__ */ React.createElement("div", { className: "cap-gate-title" }, "Additional shift"), /* @__PURE__ */ React.createElement("div", { className: "cap-gate-body" }, "Your regular pay covers your ", Number(emp.shiftsPerMonth), " contracted shifts each month. Log patients here only for a shift worked ", /* @__PURE__ */ React.createElement("strong", null, "in addition"), " to those."), /* @__PURE__ */ React.createElement("label", { className: "cap-gate-check" }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: false, onChange: () => {
    setExtraCertAt((/* @__PURE__ */ new Date()).toISOString());
  } }), /* @__PURE__ */ React.createElement("span", null, "I certify that ", fmtShortYr(date), " was an additional shift, beyond my ", Number(emp.shiftsPerMonth), " contracted shifts this month."))), emp && extraOnly && !extraCertAt && audit && /* @__PURE__ */ React.createElement("div", { className: "fixed-note", style: { marginTop: 14, color: "var(--amber)" } }, "\u26A0 Not ticked as an additional shift for ", fmtShort(date), " \u2014 you're editing as owner (audit)."), emp && extraOnly && !!extraCertAt && /* @__PURE__ */ React.createElement("div", { className: "fixed-note", style: { marginTop: 14, color: "var(--accent-ink)" } }, "\u2713 Certified as an additional shift \u2014 ", fmtShortYr(date), "."), emp && gateOpen && visibleTypes.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { height: 18 } }), /* @__PURE__ */ React.createElement("label", { style: { marginBottom: 10 } }, "Counts for ", fmtShortYr(date), dayEntries(date).length ? " \u2014 editing your saved day" : ""), /* @__PURE__ */ React.createElement("div", { className: "counter-grid" }, visibleTypes.map((t) => {
    const rate = isFixed(t.key) ? t.rate : Number(emp.rates?.[t.key] || 0);
    const dec = isDecimal(t.key);
    return /* @__PURE__ */ React.createElement("div", { className: "counter", key: t.key }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "clabel" }, t.label), /* @__PURE__ */ React.createElement("div", { className: "crate" }, money(rate), " / ", t.unit, QTY_MAX[t.key] != null ? " \xB7 max " + QTY_MAX[t.key] : "")), /* @__PURE__ */ React.createElement("div", { className: "stepper" }, /* @__PURE__ */ React.createElement("button", { onClick: () => bump(t.key, -1) }, "\u2212"), /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "text",
        inputMode: dec ? "decimal" : "numeric",
        value: counts[t.key] ? counts[t.key] : "",
        placeholder: "0",
        onChange: (e) => typeCount(t.key, e.target.value),
        onKeyDown: (e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            bump(t.key, 1);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            bump(t.key, -1);
          }
        }
      }
    ), /* @__PURE__ */ React.createElement("button", { onClick: () => bump(t.key, 1) }, "+")));
  }))), emp && gateOpen && !noPayTypes && /* @__PURE__ */ React.createElement(React.Fragment, null, OTHER_ENABLED && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { height: 18 } }), /* @__PURE__ */ React.createElement("div", { className: "other-box" }, /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 10, cursor: "pointer", marginBottom: 0 } }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "checkbox",
      style: { width: "auto", margin: 0 },
      checked: otherOn,
      onChange: (e) => {
        setOtherOn(e.target.checked);
        markEntryDirty();
      }
    }
  ), /* @__PURE__ */ React.createElement("span", { style: { color: "var(--ink)", fontWeight: 500 } }, "Other \u2014 a one-off amount not covered above")), otherOn && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "other-fields" }, /* @__PURE__ */ React.createElement("div", { style: { maxWidth: 200 } }, /* @__PURE__ */ React.createElement("label", null, "Amount ($)"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      min: "0",
      step: "0.01",
      placeholder: "0.00",
      value: otherAmt,
      onChange: (e) => {
        setOtherAmt(e.target.value);
        markEntryDirty();
      },
      style: !(Number(otherAmt) > 0) ? { borderColor: "var(--danger)" } : null
    }
  )), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 220px", minWidth: 0 } }, /* @__PURE__ */ React.createElement("label", null, "Explanation (required)"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      placeholder: "What is this for?",
      value: otherNote,
      onChange: (e) => {
        setOtherNote(e.target.value);
        markEntryDirty();
      },
      style: !otherNote.trim() ? { borderColor: "var(--danger)" } : null
    }
  ))), (!(Number(otherAmt) > 0) || !otherNote.trim()) && /* @__PURE__ */ React.createElement("div", { className: "fixed-note", style: { color: "var(--danger)", marginTop: 8 } }, "An Other line needs both a dollar amount and an explanation before it can be saved.")))), /* @__PURE__ */ React.createElement("div", { className: "savebar" }, /* @__PURE__ */ React.createElement("div", { style: { alignSelf: "center", marginRight: "auto", fontSize: 14, color: "var(--muted)" } }, "This entry: ", /* @__PURE__ */ React.createElement("span", { className: "pay" }, money(liveTotal))), saveFailed ? /* @__PURE__ */ React.createElement("button", { className: "btn btn-danger", style: { alignSelf: "center", fontSize: 13 }, onClick: saveEntry }, "\u26A0 Not saved \u2014 tap to retry") : /* @__PURE__ */ React.createElement("span", { style: { alignSelf: "center", fontSize: 13, fontWeight: 500, color: "var(--accent-ink)" } }, entrySaving || entryDirty ? "Saving\u2026" : dayEntries(date).length ? "\u2713 Saved" : ""), /* @__PURE__ */ React.createElement("button", { className: "btn btn-ghost", onClick: () => {
    setCounts({});
    setOtherOn(false);
    setOtherAmt("");
    setOtherNote("");
    markEntryDirty();
  } }, "Clear"))));
}
function OwnerView({ employees, entries, salaries, adjustments, manualLocks, manualUnlocks, setPeriodLock, persistEmployees, persistSalaries, persistAdjustments, deleteEntry, allPto, onSetPtoStatus, onAddPto, onViewAs, syncedAt, loadError, onRefresh, showToast }) {
  const [sub, setSub] = useState("rollup");
  const [refreshing, setRefreshing] = useState(false);
  const doRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };
  const syncLabel = syncedAt ? syncedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" }) : "\u2014";
  const viewable = employees.filter((e) => !e.salaryOnly).slice().sort(byAdminName);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between", marginTop: "-6px", marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { className: "tabs", style: { margin: 0 } }, /* @__PURE__ */ React.createElement("button", { className: "tab" + (sub === "rollup" ? " active" : ""), onClick: () => setSub("rollup") }, "Roll-up"), /* @__PURE__ */ React.createElement("button", { className: "tab" + (sub === "rates" ? " active" : ""), onClick: () => setSub("rates") }, "Employees & rates"), /* @__PURE__ */ React.createElement("button", { className: "tab" + (sub === "entries" ? " active" : ""), onClick: () => setSub("entries") }, "All entries"), /* @__PURE__ */ React.createElement("button", { className: "tab" + (sub === "pto" ? " active" : ""), onClick: () => setSub("pto") }, "PTO", (() => {
    const n = (allPto || []).filter((r) => r.status === "requested").length;
    return n ? " (" + n + ")" : "";
  })())), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--muted)" } }, /* @__PURE__ */ React.createElement("span", { title: "Data is pulled live from the server on every load, on a 60s heartbeat, and whenever you return to the tab." }, "Synced ", syncLabel), /* @__PURE__ */ React.createElement("button", { className: "btn btn-ghost", title: "Refresh", "aria-label": "Refresh", style: { padding: "4px 10px", fontSize: 16, lineHeight: 1 }, onClick: doRefresh, disabled: refreshing }, "\u21BB")), loadError && /* @__PURE__ */ React.createElement("div", { role: "alert", style: { flexBasis: "100%", fontSize: 13, color: "#b42318", fontWeight: 600 } }, "\u26A0 ", loadError), onViewAs && /* @__PURE__ */ React.createElement("select", { value: "", onChange: (e) => {
    const emp = viewable.find((x) => x.id === e.target.value);
    if (emp) onViewAs(emp);
  }, style: { maxWidth: 240 } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u{1F441} View as employee\u2026"), viewable.map((e) => /* @__PURE__ */ React.createElement("option", { key: e.id, value: e.id }, adminName(e)))))), sub === "rollup" && /* @__PURE__ */ React.createElement(Rollup, { employees, entries, salaries, adjustments, persistAdjustments, manualLocks, manualUnlocks, setPeriodLock, showToast }), sub === "rates" && /* @__PURE__ */ React.createElement(Rates, { employees, salaries, persistEmployees, persistSalaries, showToast }), sub === "entries" && /* @__PURE__ */ React.createElement(AllEntries, { employees, entries, deleteEntry, showToast }), sub === "pto" && /* @__PURE__ */ React.createElement(PtoAdmin, { employees, allPto, onSetStatus: onSetPtoStatus, onAddPto, showToast }));
}
function payForEntry(emp, entry) {
  let total = 0;
  for (const t of ALL_TYPES) {
    const qty = Number(entry.counts?.[t.key] || 0);
    if (!qty) continue;
    const rate = isFixed(t.key) ? t.rate : Number(emp?.rates?.[t.key] || 0);
    total += qty * rate;
  }
  const ov = Number(entry.other?.amount);
  if (ov > 0) total += ov;
  return total;
}
function Rollup({ employees, entries, salaries, adjustments, persistAdjustments, manualLocks, manualUnlocks, setPeriodLock, showToast }) {
  const periods = periodList(10, 0);
  const [mode, setMode] = useState("period");
  const [periodIdx, setPeriodIdx] = useState(currentPeriodIndex());
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [dayDate, setDayDate] = useState(todayISO());
  const [sortKey, setSortKey] = useState(() => {
    try {
      return localStorage.getItem("hrgRollupSortKey") || window._rollupSortKey || null;
    } catch (e) {
      return window._rollupSortKey || null;
    }
  });
  const [sortDir, setSortDir] = useState(() => {
    try {
      return localStorage.getItem("hrgRollupSortDir") || window._rollupSortDir || "desc";
    } catch (e) {
      return window._rollupSortDir || "desc";
    }
  });
  useEffect(() => {
    window._rollupSortKey = sortKey;
    window._rollupSortDir = sortDir;
    try {
      if (sortKey) {
        localStorage.setItem("hrgRollupSortKey", sortKey);
        localStorage.setItem("hrgRollupSortDir", sortDir);
      } else {
        localStorage.removeItem("hrgRollupSortKey");
        localStorage.removeItem("hrgRollupSortDir");
      }
    } catch (e) {
    }
  }, [sortKey, sortDir]);
  const [calY, setCalY] = useState(parseDate(todayISO()).getFullYear());
  const [calM, setCalM] = useState(parseDate(todayISO()).getMonth());
  const selPeriod = periodByIndex(periodIdx);
  const locked = isPeriodLockedCombined(periodIdx, manualLocks, manualUnlocks);
  const [adjDraft, setAdjDraft] = useState(adjustments || {});
  const adjDirty = useRef(false);
  useEffect(() => {
    if (!adjDirty.current) setAdjDraft(adjustments || {});
  }, [adjustments]);
  useEffect(() => {
    if (!adjDirty.current) return;
    const id = setTimeout(() => {
      adjDirty.current = false;
      persistAdjustments && persistAdjustments(adjDraft);
    }, 700);
    return () => clearTimeout(id);
  }, [adjDraft]);
  const editable = mode === "period";
  const periodAdj = editable && adjDraft[periodIdx] || {};
  const setAdj = (empId, field, value) => {
    adjDirty.current = true;
    setAdjDraft((d) => {
      const next = { ...d };
      const p = { ...next[periodIdx] || {} };
      const cur = { ...p[empId] || {} };
      if (field.indexOf("count.") === 0) {
        const t = field.slice(6);
        cur.counts = { ...cur.counts || {} };
        if (value === "") delete cur.counts[t];
        else cur.counts[t] = value;
        if (!Object.keys(cur.counts).length) delete cur.counts;
      } else {
        if (value === "" || value == null) delete cur[field];
        else cur[field] = value;
      }
      if (!Object.keys(cur).length) delete p[empId];
      else p[empId] = cur;
      next[periodIdx] = p;
      return next;
    });
  };
  const winFrom = mode === "period" ? selPeriod.start : mode === "day" ? dayDate : from;
  const winTo = mode === "period" ? selPeriod.end : mode === "day" ? dayDate : to;
  const filtered = entries.filter((e) => {
    if (winFrom && e.date < winFrom) return false;
    if (winTo && e.date > winTo) return false;
    return true;
  });
  const has = (v) => v != null && v !== "";
  const buildRow = (emp, empEntries, removed) => {
    const computedCounts = {};
    let computedOther = 0;
    const otherNotes = [];
    for (const t of ALL_TYPES) computedCounts[t.key] = 0;
    for (const e of empEntries) {
      for (const t of ALL_TYPES) computedCounts[t.key] += Number(e.counts?.[t.key] || 0);
      const ov = Number(e.other?.amount);
      if (ov > 0) {
        computedOther += ov;
        otherNotes.push({ date: e.date, amount: ov, note: (e.other.note || "").trim() });
      }
    }
    const adj = periodAdj[emp.id] || {};
    const counts = {};
    for (const t of ALL_TYPES) counts[t.key] = adj.counts && has(adj.counts[t.key]) ? Number(adj.counts[t.key]) : computedCounts[t.key];
    const other = has(adj.other) ? Number(adj.other) : computedOther;
    let variable;
    if (has(adj.variable)) variable = Number(adj.variable);
    else {
      variable = other;
      for (const t of ALL_TYPES) variable += counts[t.key] * (isFixed(t.key) ? t.rate : Number((removed ? null : emp)?.rates?.[t.key] || 0));
    }
    const annual = Number(salaries && salaries[emp.id] || 0);
    const pr = mode === "period" && annual > 0 && !removed ? proratedBase(annual, selPeriod, emp) : { base: 0, days: 0, of: 0 };
    const computedBase = pr.base;
    const base = computedBase;
    const bonus = Number(adj.bonus) || 0;
    const reimb = Number(adj.reimbursement) || 0;
    const computedStip = mode === "period" && !removed ? stipendFor(emp, selPeriod) : 0;
    const stip = has(adj.stipend) ? Number(adj.stipend) : computedStip;
    const notes = adj.notes || "";
    return {
      emp,
      adj,
      computedCounts,
      computedOther,
      counts,
      base,
      baseDays: pr.days,
      baseOf: pr.of,
      variable,
      bonus,
      reimb,
      stip,
      notes,
      other,
      otherAmt: other,
      pay: base + variable + bonus + reimb + stip,
      n: empEntries.length,
      otherNotes,
      removed
    };
  };
  const rows = employees.map((emp) => buildRow(emp, filtered.filter((e) => e.empId === emp.id), false));
  const currentIds = new Set(employees.map((e) => e.id));
  const orphanGroups = {};
  filtered.forEach((e) => {
    if (!currentIds.has(e.empId)) (orphanGroups[e.empId] = orphanGroups[e.empId] || []).push(e);
  });
  Object.entries(orphanGroups).forEach(([id, es]) => {
    rows.push(buildRow({ id, name: (es[0] && es[0].username || id) + " (removed)" }, es, true));
  });
  const grand = rows.reduce((s, r) => s + Math.round(r.pay * 100) / 100, 0);
  const totalBase = rows.reduce((s, r) => s + r.base, 0);
  const totalVariable = rows.reduce((s, r) => s + r.variable, 0);
  const totalBonus = rows.reduce((s, r) => s + r.bonus, 0);
  const totalReimb = rows.reduce((s, r) => s + r.reimb, 0);
  const totalStipend = rows.reduce((s, r) => s + r.stip, 0);
  const totalConsults = rows.reduce((s, r) => s + r.counts.consults, 0);
  const totalFollow = rows.reduce((s, r) => s + r.counts.followups, 0);
  const totalOther = rows.reduce((s, r) => s + r.otherAmt, 0);
  const sortVal = (r, k) => k === "name" ? adminSortKey(r.emp) : k === "pay" ? r.pay : k === "base" ? r.base : k === "variable" ? r.variable : k === "bonus" ? r.bonus : k === "reimb" ? r.reimb : k === "stipend" ? r.stip : k === "other" ? r.otherAmt : r.counts[k] || 0;
  const sortedRows = sortKey ? [...rows].sort((a, b) => {
    const va = sortVal(a, sortKey), vb = sortVal(b, sortKey);
    const cmp = typeof va === "string" ? va.localeCompare(vb) : va - vb;
    return sortDir === "asc" ? cmp : -cmp;
  }) : rows;
  const sortBy = (k) => {
    const firstDir = k === "name" ? "asc" : "desc";
    if (sortKey !== k) {
      setSortKey(k);
      setSortDir(firstDir);
    } else if (sortDir === firstDir) setSortDir(firstDir === "asc" ? "desc" : "asc");
    else setSortKey(null);
  };
  const sortTh = (k, label, num) => /* @__PURE__ */ React.createElement("th", { className: num ? "num" : "", onClick: () => sortBy(k), style: { cursor: "pointer", userSelect: "none", whiteSpace: "nowrap" } }, label, sortKey === k ? sortDir === "asc" ? " \u25B2" : " \u25BC" : "");
  const [pendingCell, setPendingCell] = useState(null);
  const [overrideOk, setOverrideOk] = useState(false);
  const confirmedRef = useRef(/* @__PURE__ */ new Set());
  const pendingElRef = useRef(null);
  const guardEdit = (e, key, label, cur) => {
    if (confirmedRef.current.has(key) || cur === "" || cur == null) {
      confirmedRef.current.add(key);
      return;
    }
    pendingElRef.current = e.target;
    e.target.blur();
    setPendingCell({ key, label, cur });
  };
  const ovCell = (r, field, eff, label) => {
    const cur = has(r.adj[field]) ? r.adj[field] : eff ? Math.round(eff * 100) / 100 : "";
    const key = periodIdx + ":" + r.emp.id + ":" + field;
    return /* @__PURE__ */ React.createElement("td", { className: "num" }, editable ? /* @__PURE__ */ React.createElement(
      "input",
      {
        className: "cell-in",
        type: "text",
        inputMode: "decimal",
        value: cur,
        onFocus: (e) => guardEdit(e, key, (adminName(r.emp) || "This person") + " \xB7 " + label, cur),
        onChange: (e) => setAdj(r.emp.id, field, e.target.value)
      }
    ) : eff ? money(eff) : "");
  };
  const cntCell = (r, t, label) => {
    const cur = r.adj.counts && has(r.adj.counts[t]) ? r.adj.counts[t] : r.counts[t] || "";
    const key = periodIdx + ":" + r.emp.id + ":count." + t;
    return /* @__PURE__ */ React.createElement("td", { className: "num cnt" }, editable ? /* @__PURE__ */ React.createElement(
      "input",
      {
        className: "cell-in cnt-in",
        type: "text",
        inputMode: "numeric",
        value: cur,
        onFocus: (e) => guardEdit(e, key, (adminName(r.emp) || "This person") + " \xB7 " + label, cur),
        onChange: (e) => setAdj(r.emp.id, "count." + t, e.target.value)
      }
    ) : r.counts[t] || "");
  };
  const empById = (id) => employees.find((x) => x.id === id);
  const dayTotal = (iso) => entries.filter((e) => e.date === iso).reduce((s, e) => s + payForEntry(empById(e.empId), e), 0);
  const calFirst = new Date(calY, calM, 1);
  const calCells = [];
  for (let i = 0; i < calFirst.getDay(); i++) calCells.push(null);
  for (let d = 1; d <= new Date(calY, calM + 1, 0).getDate(); d++) calCells.push(d);
  const calLabel = calFirst.toLocaleDateString(void 0, { month: "long", year: "numeric" });
  const prevMonth = () => calM <= 0 ? (setCalM(11), setCalY(calY - 1)) : setCalM(calM - 1);
  const nextMonth = () => calM >= 11 ? (setCalM(0), setCalY(calY + 1)) : setCalM(calM + 1);
  const lateEntries = mode === "period" ? filtered.filter((e) => {
    const created = e.id && e.id.startsWith("e_") ? Number(e.id.split("_")[1]) : null;
    return locked && created && created > selPeriod.lockAt.getTime();
  }) : [];
  const [showLate, setShowLate] = useState(true);
  const lateAfter = (h) => h < 1 ? Math.max(1, Math.round(h * 60)) + " min" : h < 48 ? Math.round(h) + " h" : Math.round(h / 24) + " d";
  const lateRows = lateEntries.map((e) => {
    const emp = employees.find((x) => x.id === e.empId);
    const created = Number(e.id.split("_")[1]);
    const parts = ALL_TYPES.filter((t) => Number(e.counts?.[t.key] || 0) > 0).map((t) => `${e.counts[t.key]} ${t.label.toLowerCase()}`);
    let amt = 0;
    for (const t of ALL_TYPES) amt += Number(e.counts?.[t.key] || 0) * (isFixed(t.key) ? t.rate : Number(emp?.rates?.[t.key] || 0));
    if (e.other && Number(e.other.amount) > 0) {
      amt += Number(e.other.amount);
      parts.push("Other " + money(Number(e.other.amount)) + (e.other.note ? " (" + e.other.note + ")" : ""));
    }
    return {
      id: e.id,
      name: emp ? adminName(emp) : e.username ? e.username + " (removed)" : e.empId,
      date: e.date,
      created,
      after: lateAfter((created - selPeriod.lockAt.getTime()) / 36e5),
      parts,
      amt
    };
  }).sort((a, b) => b.created - a.created);
  const exportADP = () => {
    const DASH = "\u2014";
    const cents = (n) => Math.round(n * 100);
    const header = ["EMPLOYEE (ADP NAME)", "TYPE", "1099COMP AMOUNT", "BONUS AMOUNT", "EXCLUDED SALARY", "TOTAL PAY"];
    const out = [header];
    let t1099 = 0, tBonus = 0, tExcl = 0;
    const srows = [...rows].sort((a2, b) => byAdminName(a2.emp, b.emp));
    for (const r of srows) {
      const taxType = r.removed ? "1099" : r.emp.taxType || (r.base > 0 ? "w2" : "1099");
      if (r.pay === 0) {
        out.push([adminName(r.emp), "no pay", DASH, DASH, DASH, DASH]);
        continue;
      }
      if (taxType === "w2") {
        const bonus = r.pay - r.base;
        tBonus += cents(bonus);
        tExcl += cents(r.base);
        out.push([adminName(r.emp), "W2", DASH, bonus ? money(bonus) : DASH, r.base ? money(r.base) : DASH, money(r.pay)]);
      } else {
        t1099 += cents(r.pay);
        out.push([adminName(r.emp), "1099", money(r.pay), DASH, DASH, money(r.pay)]);
      }
    }
    out.push(["Total payroll", "", money(t1099 / 100), money(tBonus / 100), money(tExcl / 100), money(grand)]);
    const cell = (v) => {
      const s = String(v ?? "");
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const csv = "\uFEFF" + out.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const tag = mode === "period" ? `${selPeriod.start}_to_${selPeriod.end}` : `${winFrom || "all"}_${winTo || "all"}`;
    a.href = url;
    a.download = `payroll_${tag}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };
  const autoLocked = isPeriodLocked(selPeriod);
  const manualLocked = Array.isArray(manualLocks) && manualLocks.includes(periodIdx);
  const forceUnlocked = Array.isArray(manualUnlocks) && manualUnlocks.includes(periodIdx);
  return /* @__PURE__ */ React.createElement("div", { className: "card" }, pendingCell && /* @__PURE__ */ React.createElement("div", { className: "modal-backdrop", onClick: () => {
    setPendingCell(null);
    setOverrideOk(false);
  } }, /* @__PURE__ */ React.createElement("div", { className: "modal", onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("h3", null, "Override an existing value?"), /* @__PURE__ */ React.createElement("p", null, /* @__PURE__ */ React.createElement("strong", null, pendingCell.label), " already has the value ", /* @__PURE__ */ React.createElement("strong", null, pendingCell.cur), ". Editing it replaces that value for payroll."), /* @__PURE__ */ React.createElement("label", { className: "modal-check" }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: overrideOk, onChange: (e) => setOverrideOk(e.target.checked) }), " Yes, I want to override it"), /* @__PURE__ */ React.createElement("div", { className: "modal-actions" }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-ghost", onClick: () => {
    setPendingCell(null);
    setOverrideOk(false);
  } }, "Cancel"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", disabled: !overrideOk, onClick: () => {
    confirmedRef.current.add(pendingCell.key);
    setPendingCell(null);
    setOverrideOk(false);
    const el = pendingElRef.current;
    setTimeout(() => {
      try {
        el && el.focus();
      } catch (ex) {
      }
    }, 0);
  } }, "Continue")))), /* @__PURE__ */ React.createElement("h2", null, "Roll-up"), /* @__PURE__ */ React.createElement("p", { className: "hint" }, "Review by pay period, a single day, or a custom range. Pay periods run Sunday\u2013Saturday (14 days), paid the Friday after close."), /* @__PURE__ */ React.createElement("div", { className: "tabs", style: { marginBottom: 18 } }, /* @__PURE__ */ React.createElement("button", { className: "tab" + (mode === "period" ? " active" : ""), onClick: () => setMode("period") }, "Pay period"), /* @__PURE__ */ React.createElement("button", { className: "tab" + (mode === "day" ? " active" : ""), onClick: () => setMode("day") }, "Day"), /* @__PURE__ */ React.createElement("button", { className: "tab" + (mode === "custom" ? " active" : ""), onClick: () => setMode("custom") }, "Custom range")), mode === "period" && /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 18 } }, /* @__PURE__ */ React.createElement("label", null, "Pay period"), /* @__PURE__ */ React.createElement("select", { value: periodIdx, onChange: (e) => setPeriodIdx(Number(e.target.value)) }, periods.map((p) => /* @__PURE__ */ React.createElement("option", { key: p.index, value: p.index }, fmtShortYr(p.start), " \u2013 ", fmtShortYr(p.end), "  \xB7  paid ", fmtShortYr(p.payday), p.index === currentPeriodIndex() ? "  (current)" : ""))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, marginTop: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: "var(--muted)" } }, "Payday ", /* @__PURE__ */ React.createElement("strong", null, fmtShortYr(selPeriod.payday))), locked ? /* @__PURE__ */ React.createElement("span", { className: "pill", style: { background: "var(--danger-soft)", color: "var(--danger)" } }, "\u{1F512} Locked", manualLocked ? " (manual)" : autoLocked ? " (72h pre-payday)" : "") : /* @__PURE__ */ React.createElement("span", { className: "pill", style: { background: "var(--accent-soft)", color: "var(--accent-ink)" } }, "Open", forceUnlocked && autoLocked ? " (admin override)" : ""), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "btn btn-ghost",
      style: { padding: "5px 12px", fontSize: 13 },
      onClick: () => {
        setPeriodLock(periodIdx, !locked);
        showToast(locked ? "Period unlocked" : "Period locked");
      }
    },
    locked ? "Unlock period" : "Lock period now"
  )), autoLocked && !manualLocked && !forceUnlocked && /* @__PURE__ */ React.createElement("div", { className: "fixed-note", style: { marginTop: 6 } }, "Auto-locked because it's within 72 hours of payday. New entries dated in this period will be flagged below. Use \u201CUnlock period\u201D to override."), forceUnlocked && autoLocked && /* @__PURE__ */ React.createElement("div", { className: "fixed-note", style: { marginTop: 6, color: "var(--amber)" } }, "\u26A0 You've manually unlocked this period even though it's within 72 hours of payday \u2014 entries can be edited again.")), mode === "custom" && /* @__PURE__ */ React.createElement("div", { className: "row", style: { marginBottom: 18 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", null, "From date"), /* @__PURE__ */ React.createElement("input", { type: "date", value: from, onChange: (e) => setFrom(e.target.value) })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", null, "To date"), /* @__PURE__ */ React.createElement("input", { type: "date", value: to, onChange: (e) => setTo(e.target.value) }))), mode === "day" && /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 18 } }, /* @__PURE__ */ React.createElement("div", { className: "period-nav" }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, /* @__PURE__ */ React.createElement("button", { onClick: prevMonth, "aria-label": "Previous month" }, "\u2039"), /* @__PURE__ */ React.createElement("div", { className: "pn-label" }, calLabel), /* @__PURE__ */ React.createElement("button", { onClick: nextMonth, "aria-label": "Next month" }, "\u203A")), /* @__PURE__ */ React.createElement("div", { className: "period-total" }, "Showing ", /* @__PURE__ */ React.createElement("span", { className: "pay", style: { marginLeft: 6 } }, fmtShortYr(dayDate)))), /* @__PURE__ */ React.createElement("p", { className: "hint", style: { marginTop: 0, marginBottom: 10 } }, "Tap a date to see that day's per-NP breakdown below. Each cell shows the total logged that day."), /* @__PURE__ */ React.createElement("div", { className: "week-grid" }, ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => /* @__PURE__ */ React.createElement("div", { className: "dow", key: "cd" + d }, d)), calCells.map((d, i) => {
    if (d === null) return /* @__PURE__ */ React.createElement("div", { key: "blank" + i });
    const iso = fmtISO(new Date(calY, calM, d));
    const tot = dayTotal(iso);
    const cls = "day-cell" + (iso === dayDate ? " selected" : "") + (tot > 0 ? " logged" : "") + (iso === todayISO() ? " today" : "");
    return /* @__PURE__ */ React.createElement("div", { className: cls, key: iso, onClick: () => setDayDate(iso) }, /* @__PURE__ */ React.createElement("div", { className: "dnum" }, d), tot > 0 ? /* @__PURE__ */ React.createElement("div", { className: "damt" }, money(tot)) : /* @__PURE__ */ React.createElement("div", { className: "dempty" }, "\u2014"));
  }))), lateEntries.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "card late-card" }, /* @__PURE__ */ React.createElement("div", { className: "late-head" }, /* @__PURE__ */ React.createElement("div", { style: { color: "var(--danger)", fontWeight: 600, fontSize: 14 } }, "\u26A0 ", lateEntries.length, " late ", lateEntries.length === 1 ? "entry" : "entries", " added after this period locked \xB7 ", money(lateRows.reduce((s, r) => s + r.amt, 0))), /* @__PURE__ */ React.createElement("button", { className: "btn btn-ghost", style: { padding: "4px 10px", fontSize: 13 }, onClick: () => setShowLate((v) => !v) }, showLate ? "Hide" : "Show")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "var(--danger)", marginTop: 4 } }, "Logged after the lock cutoff and included in the totals below. Review before paying \u2014 this period may already have been processed."), showLate && /* @__PURE__ */ React.createElement("div", { className: "late-list" }, lateRows.map((r) => /* @__PURE__ */ React.createElement("div", { className: "late-item", key: r.id }, /* @__PURE__ */ React.createElement("div", { className: "late-who" }, r.name), /* @__PURE__ */ React.createElement("div", { className: "late-amt" }, money(r.amt)), /* @__PURE__ */ React.createElement("div", { className: "late-meta" }, "Work dated ", /* @__PURE__ */ React.createElement("strong", null, fmtShortYr(r.date)), " \xB7 logged ", new Date(r.created).toLocaleString(void 0, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }), " \xB7 ", r.after, " after lock"), /* @__PURE__ */ React.createElement("div", { className: "late-what" }, r.parts.length ? r.parts.join(", ") : "no counts"))))), /* @__PURE__ */ React.createElement("div", { className: "metric-grid" }, /* @__PURE__ */ React.createElement("div", { className: "metric" }, /* @__PURE__ */ React.createElement("div", { className: "m-label" }, "Total payout"), /* @__PURE__ */ React.createElement("div", { className: "m-val" }, money(grand))), /* @__PURE__ */ React.createElement("div", { className: "metric" }, /* @__PURE__ */ React.createElement("div", { className: "m-label" }, "Consults"), /* @__PURE__ */ React.createElement("div", { className: "m-val" }, totalConsults)), /* @__PURE__ */ React.createElement("div", { className: "metric" }, /* @__PURE__ */ React.createElement("div", { className: "m-label" }, "Follow-ups"), /* @__PURE__ */ React.createElement("div", { className: "m-val" }, totalFollow)), /* @__PURE__ */ React.createElement("div", { className: "metric" }, /* @__PURE__ */ React.createElement("div", { className: "m-label" }, "Entries"), /* @__PURE__ */ React.createElement("div", { className: "m-val" }, filtered.length))), /* @__PURE__ */ React.createElement("div", { className: "scroll-x" }, /* @__PURE__ */ React.createElement("table", { className: "rollup-table" }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, sortTh("name", "Employee"), sortTh("pay", "Pay", true), sortTh("base", "Base", true), sortTh("variable", "Variable", true), sortTh("bonus", "Bonus", true), sortTh("reimb", "Reimburse", true), sortTh("stipend", "Stipend", true), sortTh("consults", "Cons", true), sortTh("followups", "F/U", true), sortTh("clinic_pts", "Clinic pts", true), sortTh("perdiem", "Per diem", true), sortTh("clinic_hr", "Clinic hr", true), sortTh("virtual_hr", "Virtual hr", true), sortTh("hosp_hr", "Hosp hr", true), sortTh("other", "Other", true), /* @__PURE__ */ React.createElement("th", { style: { whiteSpace: "nowrap" } }, "Notes"))), /* @__PURE__ */ React.createElement("tbody", null, sortedRows.map((r) => /* @__PURE__ */ React.createElement("tr", { key: r.emp.id }, /* @__PURE__ */ React.createElement("td", { style: { whiteSpace: "nowrap" } }, adminName(r.emp)), /* @__PURE__ */ React.createElement("td", { className: "num pay" }, money(r.pay)), /* @__PURE__ */ React.createElement("td", { className: "num", title: r.baseDays > 0 && r.baseDays < r.baseOf ? "Prorated: " + r.baseDays + " of " + r.baseOf + " weekdays in this period (start / last day)" : void 0 }, r.base ? money(r.base) : "", r.baseDays > 0 && r.baseDays < r.baseOf ? /* @__PURE__ */ React.createElement("span", { className: "hint-sm" }, " \xB7 ", r.baseDays, "/", r.baseOf, "wd") : null), ovCell(r, "variable", r.variable, "Variable"), ovCell(r, "bonus", r.bonus, "Bonus"), ovCell(r, "reimbursement", r.reimb, "Reimbursement"), ovCell(r, "stipend", r.stip, "Stipend"), cntCell(r, "consults", "Consults"), cntCell(r, "followups", "Follow-ups"), cntCell(r, "clinic_pts", "Clinic pts"), cntCell(r, "perdiem", "Per diem"), cntCell(r, "clinic_hr", "Clinic hr"), cntCell(r, "virtual_hr", "Virtual hr"), cntCell(r, "hosp_hr", "Hosp hr"), ovCell(r, "other", r.otherAmt, "Other"), /* @__PURE__ */ React.createElement("td", null, editable ? /* @__PURE__ */ React.createElement(
    "input",
    {
      className: "cell-in notes-in",
      type: "text",
      placeholder: "\u2014",
      value: r.adj.notes || "",
      onChange: (e) => setAdj(r.emp.id, "notes", e.target.value)
    }
  ) : r.notes || ""))), /* @__PURE__ */ React.createElement("tr", { className: "total-row" }, /* @__PURE__ */ React.createElement("td", null, "Total"), /* @__PURE__ */ React.createElement("td", { className: "num pay" }, money(grand)), /* @__PURE__ */ React.createElement("td", { className: "num" }, totalBase ? money(totalBase) : ""), /* @__PURE__ */ React.createElement("td", { className: "num" }, totalVariable ? money(totalVariable) : ""), /* @__PURE__ */ React.createElement("td", { className: "num" }, totalBonus ? money(totalBonus) : ""), /* @__PURE__ */ React.createElement("td", { className: "num" }, totalReimb ? money(totalReimb) : ""), /* @__PURE__ */ React.createElement("td", { className: "num" }, totalStipend ? money(totalStipend) : ""), /* @__PURE__ */ React.createElement("td", { className: "num" }, rows.reduce((s, r) => s + r.counts.consults, 0)), /* @__PURE__ */ React.createElement("td", { className: "num" }, rows.reduce((s, r) => s + r.counts.followups, 0)), /* @__PURE__ */ React.createElement("td", { className: "num" }, rows.reduce((s, r) => s + r.counts.clinic_pts, 0)), /* @__PURE__ */ React.createElement("td", { className: "num" }, rows.reduce((s, r) => s + r.counts.perdiem, 0)), /* @__PURE__ */ React.createElement("td", { className: "num" }, rows.reduce((s, r) => s + r.counts.clinic_hr, 0)), /* @__PURE__ */ React.createElement("td", { className: "num" }, rows.reduce((s, r) => s + r.counts.virtual_hr, 0)), /* @__PURE__ */ React.createElement("td", { className: "num" }, rows.reduce((s, r) => s + r.counts.hosp_hr, 0)), /* @__PURE__ */ React.createElement("td", { className: "num" }, totalOther ? money(totalOther) : ""), /* @__PURE__ */ React.createElement("td", null))))), rows.some((r) => r.otherNotes.length > 0) && /* @__PURE__ */ React.createElement("div", { className: "scroll-x", style: { marginTop: 18 } }, /* @__PURE__ */ React.createElement("label", { style: { marginBottom: 8 } }, "Other adjustments \u2014 explanations"), /* @__PURE__ */ React.createElement("table", null, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "Date"), /* @__PURE__ */ React.createElement("th", null, "Employee"), /* @__PURE__ */ React.createElement("th", { className: "num" }, "Amount"), /* @__PURE__ */ React.createElement("th", null, "Explanation"))), /* @__PURE__ */ React.createElement("tbody", null, rows.flatMap((r) => r.otherNotes.map((o, i) => /* @__PURE__ */ React.createElement("tr", { key: r.emp.id + "-o" + i }, /* @__PURE__ */ React.createElement("td", { style: { whiteSpace: "nowrap" } }, fmtShortYr(o.date)), /* @__PURE__ */ React.createElement("td", { style: { whiteSpace: "nowrap" } }, adminName(r.emp)), /* @__PURE__ */ React.createElement("td", { className: "num pay" }, money(o.amount)), /* @__PURE__ */ React.createElement("td", null, o.note || "\u2014"))))))), /* @__PURE__ */ React.createElement("div", { className: "actions", style: { marginTop: 18 } }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-primary", onClick: exportADP }, "Export ADP CSV"), mode === "period" && /* @__PURE__ */ React.createElement("span", { style: { alignSelf: "center", fontSize: 13, color: "var(--muted)" } }, "Period & payday auto-filled in the export.")));
}
function Rates({ employees, salaries, persistEmployees, persistSalaries, showToast }) {
  const [draft, setDraft] = useState(() => mergeSalaryDraft(JSON.parse(JSON.stringify(employees)), salaries));
  const salariesRef = useRef(salaries);
  useEffect(() => {
    salariesRef.current = salaries;
  }, [salaries]);
  const [newName, setNewName] = useState("");
  const [openIds, setOpenIds] = useState(() => /* @__PURE__ */ new Set());
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notSaved, setNotSaved] = useState(false);
  const savingRef = useRef(false);
  const [modalId, setModalId] = useState(null);
  const listRef = useRef(null);
  const draftRef = useRef(draft);
  const dirtyR = useRef(false);
  const markDirty = () => {
    dirtyR.current = true;
    setDirty(true);
  };
  const markClean = () => {
    dirtyR.current = false;
    setDirty(false);
  };
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);
  useEffect(() => {
    if (!dirtyR.current && !savingRef.current) {
      setDraft(mergeSalaryDraft(JSON.parse(JSON.stringify(employees)), salariesRef.current));
    }
  }, [employees, salaries]);
  const addEmp = () => {
    const name = newName.trim();
    const id = "emp_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
    const next = [...draft, { id, name, rates: {}, fixedEligible: false }];
    setDraft(next);
    setNewName("");
    if (name) markDirty();
    setModalId(id);
  };
  const cancelNewEmp = () => {
    if (modalId) {
      setDraft(draft.filter((e) => e.id !== modalId));
      markDirty();
    }
    setModalId(null);
  };
  const removeEmp = (id) => {
    const emp = draft.find((e) => e.id === id);
    const who = emp && emp.name && emp.name.trim() || "this person";
    if (!window.confirm("Remove " + who + " from the roster?\n\nThey'll be taken off the staff list and can no longer log in. Their past entries stay in the roll-up. You can re-add them later.")) return;
    setDraft(draft.filter((e) => e.id !== id));
    markDirty();
  };
  const setRate = (id, key, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, rates: { ...e.rates, [key]: val } } : e));
    markDirty();
  };
  const setName = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, name: val } : e));
    markDirty();
  };
  const setCompany = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, company: val } : e));
    markDirty();
  };
  const setRole = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, role: val } : e));
    markDirty();
  };
  const inUseRoles = [...new Set(draft.map((e) => String(e.role || "").trim()).filter(Boolean))];
  const roleOptions = [...ROLE_CANON, ...inUseRoles.filter((r) => !ROLE_CANON.some((c) => c.toLowerCase() === r.toLowerCase())).sort()];
  const roleGroups = (() => {
    const by = {};
    for (const e of draft) {
      const k = String(e.role || "").trim().toLowerCase();
      (by[k] = by[k] || []).push(e);
    }
    const keys = Object.keys(by).sort((a, b) => {
      const ra = a in ROLE_RANK ? ROLE_RANK[a] : a === "" ? 99 : 50;
      const rb = b in ROLE_RANK ? ROLE_RANK[b] : b === "" ? 99 : 50;
      return ra !== rb ? ra - rb : a.localeCompare(b);
    });
    return keys.map((k) => ({
      key: k || "_unassigned",
      label: k === "" ? "Unassigned" : ROLE_LABEL[k] || k.charAt(0).toUpperCase() + k.slice(1),
      emps: by[k].slice().sort(byAdminName)
    }));
  })();
  const setUsername = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, username: val } : e));
    markDirty();
  };
  const setFixedElig = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, fixedEligible: val } : e));
    markDirty();
  };
  const setEmail = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, email: val } : e));
    markDirty();
  };
  const setCap = (id, val) => {
    if (val !== "" && !/^\d*$/.test(val)) return;
    setDraft(draft.map((e) => e.id === id ? { ...e, patientCap: val } : e));
    markDirty();
  };
  const setIsManager = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, isManager: val, managedBy: "", fixedEligible: val ? false : e.fixedEligible, patientCap: val ? "" : e.patientCap } : e));
    markDirty();
  };
  const setManagedBy = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, managedBy: val } : e));
    markDirty();
  };
  const setSalary = (id, val) => {
    if (val !== "" && !/^\d*$/.test(val)) return;
    setDraft(draft.map((e) => e.id === id ? { ...e, annualSalary: val } : e));
    markDirty();
  };
  const setTaxType = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, taxType: val } : e));
    markDirty();
  };
  const setPtoDays = (id, val) => {
    if (val !== "" && !/^\d*\.?\d*$/.test(val)) return;
    setDraft(draft.map((e) => e.id === id ? { ...e, ptoDays: val } : e));
    markDirty();
  };
  const setShifts = (id, val) => {
    if (val !== "" && !/^\d*\.?\d*$/.test(val)) return;
    setDraft(draft.map((e) => e.id === id ? { ...e, shiftsPerMonth: val } : e));
    markDirty();
  };
  const setStartDate = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, startDate: val } : e));
    markDirty();
  };
  const setEndDate = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, endDate: val } : e));
    markDirty();
  };
  const setStipend = (id, val) => {
    if (val !== "" && !/^\d*\.?\d*$/.test(val)) return;
    setDraft(draft.map((e) => e.id === id ? { ...e, stipend: val } : e));
    markDirty();
  };
  const setStipendNote = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, stipendNote: val } : e));
    markDirty();
  };
  const setStipendStart = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, stipendStart: val } : e));
    markDirty();
  };
  const setSalaryOnly = (id, val) => {
    setDraft(draft.map((e) => e.id === id ? { ...e, salaryOnly: val, isManager: val ? false : e.isManager, managedBy: "", fixedEligible: val ? false : e.fixedEligible } : e));
    markDirty();
  };
  const toggleOpen = (id) => setOpenIds((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });
  const expandAll = () => setOpenIds(new Set(draft.map((e) => e.id)));
  const collapseAll = () => setOpenIds(/* @__PURE__ */ new Set());
  const empMeta = (emp) => {
    const u = normU(emp.username);
    const nRates = VARIABLE.filter((t) => Number(emp.rates?.[t.key]) > 0).length;
    const bits = [];
    if (emp.salaryOnly) {
      bits.push("salary only");
    } else if (emp.isManager) {
      bits.push("office manager");
    } else {
      if (emp.fixedEligible) bits.push("consults+FU");
      if (nRates) bits.push(nRates + " rate" + (nRates === 1 ? "" : "s"));
      if (Number(emp.patientCap) > 0) bits.push("cap " + Math.round(Number(emp.patientCap)));
      if (emp.managedBy) bits.push(emp.managedBy === "ADMIN" ? "admin-entered" : "manager-entered");
    }
    if (Number(emp.annualSalary) > 0) bits.push("$" + Math.round(Number(emp.annualSalary) / 1e3) + "k");
    if (emp.taxType === "w2" || emp.taxType === "1099") bits.push(emp.taxType === "w2" ? "W-2" : "1099");
    if (Number(emp.shiftsPerMonth) > 0) bits.push(Number(emp.shiftsPerMonth) + " shifts/mo");
    if (emp.endDate) bits.push("last day " + fmtShort(emp.endDate));
    if (Number(emp.stipend) > 0) bits.push("$" + Number(emp.stipend) + "/period " + String(emp.stipendNote || "stipend").toLowerCase());
    if (emp.role && String(emp.role).trim()) bits.unshift(String(emp.role).trim());
    const noLogin = emp.salaryOnly;
    const em = String(emp.email || "").trim();
    return { user: noLogin ? "no login" : em || "needs email", right: bits.length ? bits.join(" \xB7 ") : "no pay set", warn: !noLogin && !em };
  };
  const buildClean = (source) => {
    const hasContent = (e) => e.name.trim() || normU(e.username) || String(e.email || "").trim() || e.salaryOnly || e.isManager || e.managedBy || Number(e.annualSalary) > 0 || Number(e.stipend) > 0 || e.rates && Object.values(e.rates).some((v) => Number(v) > 0);
    const kept = source.filter(hasContent);
    const noName = kept.find((e) => !e.name.trim());
    if (noName) return { error: "Every person needs a name \u2014 finish typing and it'll save." };
    const missing = kept.find((e) => !e.salaryOnly && !e.managedBy && !String(e.email || "").trim());
    if (missing) return { error: "Add an email for " + missing.name.trim() + " \u2014 that's their login (or mark them salary-only)" };
    const seenE = {};
    for (const e of kept) {
      const em = String(e.email || "").trim().toLowerCase();
      if (!em) continue;
      if (seenE[em]) return { error: 'Email "' + em + '" is used by two people \u2014 make it unique' };
      seenE[em] = true;
    }
    const salariesMap = {};
    const clean = kept.map((e) => {
      const rates = {};
      for (const t of VARIABLE) {
        const v = e.rates?.[t.key];
        if (v !== "" && v != null && !isNaN(Number(v)) && Number(v) > 0) rates[t.key] = Number(v);
      }
      const out = { ...e, name: e.name.trim(), username: normU(e.username), email: String(e.email || "").trim().toLowerCase(), rates, fixedEligible: !!e.fixedEligible };
      if (e.role && String(e.role).trim()) out.role = String(e.role).trim();
      else delete out.role;
      if (e.company && String(e.company).trim()) out.company = String(e.company).trim();
      else delete out.company;
      const annual = Number(e.annualSalary);
      if (annual > 0) salariesMap[e.id] = Math.round(annual);
      delete out.annualSalary;
      const tt = String(e.taxType || "").toLowerCase();
      if (tt === "w2" || tt === "1099") out.taxType = tt;
      else delete out.taxType;
      if (e.salaryOnly) {
        out.salaryOnly = true;
        out.username = "";
        out.email = "";
        out.fixedEligible = false;
        out.rates = {};
        delete out.managedBy;
        delete out.isManager;
      } else delete out.salaryOnly;
      const cap = Number(e.patientCap);
      if (cap > 0 && !e.isManager && !e.salaryOnly) out.patientCap = Math.round(cap);
      else delete out.patientCap;
      const pto = Number(e.ptoDays);
      if (pto > 0) out.ptoDays = pto;
      else delete out.ptoDays;
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(e.startDate || ""))) out.startDate = e.startDate;
      else delete out.startDate;
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(e.endDate || ""))) out.endDate = e.endDate;
      else delete out.endDate;
      const spm = Number(e.shiftsPerMonth);
      if (spm > 0) out.shiftsPerMonth = spm;
      else delete out.shiftsPerMonth;
      const st = Number(e.stipend);
      if (st > 0) {
        out.stipend = Math.round(st * 100) / 100;
        out.stipendStart = /^\d{4}-\d{2}-\d{2}$/.test(String(e.stipendStart || "")) ? e.stipendStart : todayISO();
        const sn = String(e.stipendNote || "").trim();
        if (sn) out.stipendNote = sn;
        else delete out.stipendNote;
      } else {
        delete out.stipend;
        delete out.stipendStart;
        delete out.stipendNote;
      }
      if (out.isManager) {
        delete out.managedBy;
      } else if (!e.salaryOnly) {
        if (e.managedBy) out.managedBy = String(e.managedBy);
        else delete out.managedBy;
      }
      return out;
    });
    return { clean, salaries: salariesMap };
  };
  const persistClean = async (clean, salariesMap) => {
    setSaving(true);
    savingRef.current = true;
    markClean();
    salariesRef.current = salariesMap;
    try {
      const ok = await persistEmployees(clean) !== false && await persistSalaries(salariesMap) !== false;
      setNotSaved(!ok);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  const save = async (sourceArr) => {
    const r = buildClean(sourceArr || draftRef.current);
    if (r.error) {
      showToast(r.error);
      return;
    }
    await persistClean(r.clean, r.salaries);
  };
  const autoSave = async () => {
    const r = buildClean(draftRef.current);
    if (!r.error) await persistClean(r.clean, r.salaries);
  };
  useEffect(() => {
    if (!dirty) return;
    const id = setTimeout(() => autoSave(), 800);
    return () => clearTimeout(id);
  }, [dirty, draft]);
  const blockReason = dirty ? buildClean(draft).error || null : null;
  const editorFor = (emp) => /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "emp-section", style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement("div", { className: "field-row" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", null, "Name"), /* @__PURE__ */ React.createElement("input", { type: "text", value: emp.name, onChange: (e) => setName(emp.id, e.target.value), style: { fontWeight: 600 } })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", null, "Role"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      list: "hrg-role-options",
      value: emp.role ?? "",
      placeholder: "e.g. NP, Scribe, MA",
      autoComplete: "off",
      onChange: (e) => setRole(emp.id, e.target.value)
    }
  ))), !emp.salaryOnly && /* @__PURE__ */ React.createElement("div", { className: "field-row", style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", null, "Email (their sign-in)"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "email",
      value: emp.email ?? "",
      autoComplete: "off",
      placeholder: "name@houstonrenal.com",
      onChange: (e) => setEmail(emp.id, e.target.value)
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "field-row", style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", null, "ADP company (paid through)"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: emp.company ?? "",
      autoComplete: "off",
      placeholder: "Leave blank if paid as themselves",
      onChange: (e) => setCompany(emp.id, e.target.value)
    }
  )))), /* @__PURE__ */ React.createElement("div", { className: "emp-section" }, /* @__PURE__ */ React.createElement("div", { className: "check-cluster" }, emp.managedBy !== "ADMIN" && /* @__PURE__ */ React.createElement("label", null, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!emp.salaryOnly, onChange: (e) => setSalaryOnly(emp.id, e.target.checked) }), " Salary only ", /* @__PURE__ */ React.createElement("span", { className: "hint-sm" }, "no login \xB7 Base only")), !emp.salaryOnly && /* @__PURE__ */ React.createElement("label", null, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!emp.isManager, onChange: (e) => setIsManager(emp.id, e.target.checked) }), " Office manager ", /* @__PURE__ */ React.createElement("span", { className: "hint-sm" }, "enters for others")), !emp.salaryOnly && !emp.isManager && /* @__PURE__ */ React.createElement("label", null, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!emp.fixedEligible, onChange: (e) => setFixedElig(emp.id, e.target.checked) }), " Consults + follow-ups ", /* @__PURE__ */ React.createElement("span", { className: "hint-sm" }, "$60 / $30")))), /* @__PURE__ */ React.createElement("div", { className: "emp-section" }, /* @__PURE__ */ React.createElement("div", { className: "field-row" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", null, "Pay type ", /* @__PURE__ */ React.createElement("span", { className: "hint-sm" }, "ADP: W-2 or 1099")), /* @__PURE__ */ React.createElement("select", { value: emp.taxType || "", onChange: (e) => setTaxType(emp.id, e.target.value), style: { maxWidth: 340 } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Auto \u2014 W-2 if salaried, otherwise 1099"), /* @__PURE__ */ React.createElement("option", { value: "w2" }, "W-2 employee"), /* @__PURE__ */ React.createElement("option", { value: "1099" }, "1099 contractor"))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", null, "Annual salary ", /* @__PURE__ */ React.createElement("span", { className: "hint-sm" }, "base \xB7 paid by ADP")), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      inputMode: "numeric",
      value: emp.annualSalary ?? "",
      placeholder: "none",
      onChange: (e) => setSalary(emp.id, e.target.value)
    }
  ), Number(emp.annualSalary) > 0 && /* @__PURE__ */ React.createElement("div", { className: "fixed-note", style: { marginTop: 4 } }, money(fullPeriodBase(emp.annualSalary, emp)), " per full period \xB7 prorated by weekdays around a start / last day"))), /* @__PURE__ */ React.createElement("div", { className: "field-row" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", null, "PTO days ", /* @__PURE__ */ React.createElement("span", { className: "hint-sm" }, "per calendar year \xB7 resets Jan 1 \xB7 blank = none")), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      inputMode: "decimal",
      value: emp.ptoDays ?? "",
      placeholder: "none",
      onChange: (e) => setPtoDays(emp.id, e.target.value)
    }
  )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", null, "Shifts / month ", /* @__PURE__ */ React.createElement("span", { className: "hint-sm" }, "required \xB7 1099 \xB7 blank = none")), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      inputMode: "decimal",
      value: emp.shiftsPerMonth ?? "",
      placeholder: "none",
      onChange: (e) => setShifts(emp.id, e.target.value)
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "field-row" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", null, "Start date ", /* @__PURE__ */ React.createElement("span", { className: "hint-sm" }, "employment start \xB7 first period prorated")), /* @__PURE__ */ React.createElement("input", { type: "date", value: emp.startDate || "", onChange: (e) => setStartDate(emp.id, e.target.value) })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", null, "Last day ", /* @__PURE__ */ React.createElement("span", { className: "hint-sm" }, "final period prorated \xB7 blank = active")), /* @__PURE__ */ React.createElement("input", { type: "date", value: emp.endDate || "", onChange: (e) => setEndDate(emp.id, e.target.value) }))), /* @__PURE__ */ React.createElement("div", { className: "field-row" }, !emp.salaryOnly && !emp.isManager && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("label", null, "Patient cap ", /* @__PURE__ */ React.createElement("span", { className: "hint-sm" }, "salary-covered")), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      inputMode: "numeric",
      value: emp.patientCap ?? "",
      placeholder: "none",
      onChange: (e) => setCap(emp.id, e.target.value)
    }
  ), Number(emp.patientCap) > 0 && /* @__PURE__ */ React.createElement("div", { className: "fixed-note", style: { marginTop: 4 } }, "Certifies once/period; changing it re-prompts."))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement("label", null, "Stipend ", /* @__PURE__ */ React.createElement("span", { className: "hint-sm" }, "$ / pay period \xB7 paid automatically")), /* @__PURE__ */ React.createElement("div", { className: "stipend-row", style: { gridTemplateColumns: Number(emp.stipend) > 0 ? void 0 : "84px minmax(0,1fr)" } }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      inputMode: "decimal",
      value: emp.stipend ?? "",
      placeholder: "$",
      onChange: (e) => setStipend(emp.id, e.target.value)
    }
  ), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: emp.stipendNote ?? "",
      placeholder: "note \u2014 e.g. Parking",
      onChange: (e) => setStipendNote(emp.id, e.target.value)
    }
  ), Number(emp.stipend) > 0 && /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "date",
      title: "Start \u2014 first period containing this date",
      value: emp.stipendStart || "",
      onChange: (e) => setStipendStart(emp.id, e.target.value)
    }
  ))), !emp.salaryOnly && !emp.isManager && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "rate-grid", style: { marginTop: 12 } }, VARIABLE.map((t) => /* @__PURE__ */ React.createElement("div", { className: "rate-field", key: t.key }, /* @__PURE__ */ React.createElement("label", null, t.label, " ($/", t.unit, ")"), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      min: "0",
      step: "0.01",
      placeholder: "0",
      value: emp.rates?.[t.key] ?? "",
      onChange: (e) => setRate(emp.id, t.key, e.target.value)
    }
  )))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement("label", null, "Entered by"), /* @__PURE__ */ React.createElement("select", { value: emp.managedBy || "", onChange: (e) => setManagedBy(emp.id, e.target.value), style: { maxWidth: 340 } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Self \u2014 logs in & enters their own"), /* @__PURE__ */ React.createElement("option", { value: "ADMIN" }, "Administrator \u2014 you enter their hours"), draft.filter((m) => m.isManager && m.id !== emp.id).map((m) => /* @__PURE__ */ React.createElement("option", { key: m.id, value: m.id }, "Entered by ", lastFirst(m.name) || "(unnamed manager)"))))), !emp.salaryOnly && emp.isManager && /* @__PURE__ */ React.createElement("div", { className: "hint-sm", style: { marginTop: 6 } }, "Assign staff to this manager via each person's ", /* @__PURE__ */ React.createElement("strong", null, "Entered by"), " field.")));
  return /* @__PURE__ */ React.createElement("div", { className: "card" }, /* @__PURE__ */ React.createElement("h2", null, "Employees & pay rates"), /* @__PURE__ */ React.createElement("p", { className: "hint" }, "Each person signs in with their email. Consults ($60) and follow-ups ($30) are fixed; toggle eligibility per person. Set variable rates below \u2014 leave a field blank or 0 and that pay type won't appear in their entry screen."), /* @__PURE__ */ React.createElement("div", { className: "add-emp" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      placeholder: "Add employee name\u2026",
      value: newName,
      onChange: (e) => setNewName(e.target.value),
      onKeyDown: (e) => e.key === "Enter" && addEmp()
    }
  ), /* @__PURE__ */ React.createElement("button", { className: "btn btn-ghost", onClick: addEmp }, "Add")), draft.length === 0 && /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No employees yet. Add your first staff member above."), draft.length > 1 && /* @__PURE__ */ React.createElement("div", { className: "rates-toolbar" }, /* @__PURE__ */ React.createElement("button", { onClick: expandAll }, "Expand all"), /* @__PURE__ */ React.createElement("button", { onClick: collapseAll }, "Collapse all")), /* @__PURE__ */ React.createElement("datalist", { id: "hrg-role-options" }, roleOptions.map((r) => /* @__PURE__ */ React.createElement("option", { key: r, value: r }))), /* @__PURE__ */ React.createElement("div", null, roleGroups.map((g) => /* @__PURE__ */ React.createElement("div", { className: "role-group", key: g.key }, /* @__PURE__ */ React.createElement("div", { className: "role-header" }, g.label, " ", /* @__PURE__ */ React.createElement("span", { className: "role-count" }, g.emps.length)), g.emps.map((emp) => {
    const open = openIds.has(emp.id);
    const meta = empMeta(emp);
    return /* @__PURE__ */ React.createElement("div", { className: "emp-rate-block" + (open ? " open" : " collapsed"), key: emp.id }, /* @__PURE__ */ React.createElement("div", { className: "ename" }, /* @__PURE__ */ React.createElement("div", { className: "emp-head", onClick: () => toggleOpen(emp.id) }, /* @__PURE__ */ React.createElement("span", { className: "emp-chev" }, open ? "\u25BE" : "\u25B8"), /* @__PURE__ */ React.createElement("span", { className: "emp-name-txt" }, adminName(emp) || "Unnamed employee"), !open && /* @__PURE__ */ React.createElement("span", { className: "emp-meta" + (meta.warn ? " warn" : "") }, meta.user, " \xB7 ", meta.right)), open && /* @__PURE__ */ React.createElement("button", { className: "btn btn-danger", onClick: () => removeEmp(emp.id) }, "Remove")), open && editorFor(emp));
  })))), modalId && (() => {
    const emp = draft.find((e) => e.id === modalId);
    if (!emp) return null;
    return /* @__PURE__ */ React.createElement("div", { className: "modal-backdrop", onClick: () => setModalId(null) }, /* @__PURE__ */ React.createElement("div", { className: "modal emp-modal", onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { className: "pto-head" }, /* @__PURE__ */ React.createElement("h3", null, "Add employee"), /* @__PURE__ */ React.createElement("button", { className: "btn btn-ghost", onClick: cancelNewEmp }, "Cancel")), editorFor(emp), /* @__PURE__ */ React.createElement("div", { className: "modal-actions", style: { marginTop: 14, alignItems: "center", justifyContent: "space-between" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, fontWeight: 500, color: blockReason ? "var(--amber)" : "var(--accent-ink)" } }, saving ? "Saving\u2026" : blockReason ? blockReason : dirty ? "Saving\u2026" : "\u2713 Saved"), /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => setModalId(null) }, "Done"))));
  })(), draft.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "actions", style: { justifyContent: "flex-end", alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, fontWeight: 500, color: blockReason ? "var(--amber)" : "var(--accent-ink)" } }, saving ? "Saving\u2026" : blockReason ? blockReason : dirty ? "Saving\u2026" : notSaved ? "\u26A0 Last change NOT saved \u2014 re-enter it" : "\u2713 All changes saved")));
}
function AllEntries({ employees, entries, deleteEntry, showToast }) {
  const nameOf = (e) => {
    const m = employees.find((x) => x.id === e.empId);
    return m ? adminName(m) : e.username ? e.username + " (removed)" : "\u2014";
  };
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const del = async (entry) => {
    await deleteEntry(entry);
    showToast("Entry deleted");
  };
  const summarize = (entry) => {
    const parts = ALL_TYPES.filter((t) => Number(entry.counts?.[t.key] || 0) > 0).map((t) => `${entry.counts[t.key]} ${t.label.toLowerCase()}`);
    if (entry.other && Number(entry.other.amount) > 0)
      parts.push(`Other ${money(entry.other.amount)}${entry.other.note ? " (" + entry.other.note + ")" : ""}`);
    return parts.join(", ") || "\u2014";
  };
  if (!entries.length) return /* @__PURE__ */ React.createElement("div", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No entries logged yet."));
  return /* @__PURE__ */ React.createElement("div", { className: "card" }, /* @__PURE__ */ React.createElement("h2", null, "All entries"), /* @__PURE__ */ React.createElement("p", { className: "hint" }, "Every logged entry. Delete any mistakes here."), /* @__PURE__ */ React.createElement("div", { className: "scroll-x" }, /* @__PURE__ */ React.createElement("table", null, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "Date"), /* @__PURE__ */ React.createElement("th", null, "Employee"), /* @__PURE__ */ React.createElement("th", null, "Logged"), /* @__PURE__ */ React.createElement("th", { className: "num" }, "Pay"), /* @__PURE__ */ React.createElement("th", null))), /* @__PURE__ */ React.createElement("tbody", null, sorted.map((e) => {
    const emp = employees.find((x) => x.id === e.empId);
    return /* @__PURE__ */ React.createElement("tr", { key: (e._uid || "") + e.id }, /* @__PURE__ */ React.createElement("td", { style: { whiteSpace: "nowrap" } }, e.date), /* @__PURE__ */ React.createElement("td", null, nameOf(e)), /* @__PURE__ */ React.createElement("td", { style: { color: "var(--muted)" } }, summarize(e)), /* @__PURE__ */ React.createElement("td", { className: "num pay" }, money(payForEntry(emp, e))), /* @__PURE__ */ React.createElement("td", { style: { textAlign: "right" } }, /* @__PURE__ */ React.createElement("button", { className: "btn btn-danger", style: { padding: "5px 12px" }, onClick: () => del(e) }, "Delete")));
  })))));
}
function mountApp() {
  ReactDOM.createRoot(document.getElementById("root")).render(/* @__PURE__ */ React.createElement(App, null));
}
if (window._firebaseReady) {
  mountApp();
} else {
  window.addEventListener("firebase-ready", mountApp, { once: true });
  setTimeout(() => {
    if (!window._firebaseReady) {
      document.getElementById("root").innerHTML = '<div style="max-width:560px;margin:60px auto;padding:24px;border:1px solid #e6e4dc;border-radius:14px;font-family:-apple-system,sans-serif;color:#1c1c1a;background:#fff;"><h2 style="margin:0 0 8px;font-size:18px;">Can\u2019t reach the database</h2><p style="margin:0;color:#6b6b66;line-height:1.5;">The Firebase config at the top of this file is missing or incorrect, so data can\u2019t load. Double-check that you pasted your own Firebase config values (no <code>PASTE_</code> placeholders left).</p></div>';
    }
  }, 8e3);
}
