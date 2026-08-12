/* SIP Tracker — app logic. Config lives in config.js (SIP_CONFIG). */

const STORAGE_KEY = "sip-tracker-v1";

const PILLAR_COLORS = {
  fitness: "var(--health)",
  health: "var(--recovery)",
  finance: "var(--finance)",
  growth: "var(--growth)",
  sleep: "var(--sleep)",
};

// Flat id -> habit lookup, so toggle logic can read a habit's group/tag.
const HABIT_BY_ID = {};
for (const p of SIP_CONFIG.pillars) {
  for (const h of p.habits) HABIT_BY_ID[h.id] = h;
}

/* ---------- Storage ---------- */

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* corrupt data — start fresh */ }
  return { days: {} };
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// Rewrite any stored habit ids that were renamed/repillared (per SIP_ID_MIGRATIONS)
// so old logged days keep scoring under their new pillar/points. Ids with no mapping
// (genuinely removed habits) are left untouched — they're picked up as legacy entries
// in the day-detail sheet instead of being lost. Idempotent: safe to run on every load.
function migrateHabitIds(rawData) {
  let changed = false;
  for (const key of Object.keys(rawData.days)) {
    const entry = rawData.days[key];
    if (!entry.habits || entry.habits.length === 0) continue;
    const migrated = [];
    for (const id of entry.habits) {
      const newId = SIP_ID_MIGRATIONS[id] || id;
      if (newId !== id) changed = true;
      if (!migrated.includes(newId)) migrated.push(newId);
    }
    entry.habits = migrated;
  }
  return changed;
}

const data = loadData();
if (migrateHabitIds(data)) saveData();

function getDay(dateStr) {
  return data.days[dateStr] || { habits: [], notes: "" };
}

function setDay(dateStr, entry) {
  if (entry.habits.length === 0 && !entry.notes.trim()) {
    delete data.days[dateStr]; // keep storage clean for untouched days
  } else {
    data.days[dateStr] = entry;
  }
  saveData();
}

/* ---------- Dates (local time, YYYY-MM-DD keys) ---------- */

function toKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fromKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function todayKey() {
  return toKey(new Date());
}

function addDays(key, n) {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

// Monday of the standard calendar week (Mon–Sun) containing this date.
// Weeks are not month-bounded: the returned week can span two calendar months.
function startOfWeek(key) {
  const d = fromKey(key);
  const dow = (d.getDay() + 6) % 7; // 0 = Monday
  d.setDate(d.getDate() - dow);
  return toKey(d);
}

function weekKeys(mondayKey) {
  const keys = [];
  for (let i = 0; i < 7; i++) keys.push(addDays(mondayKey, i));
  return keys;
}

function monthKeys(year, month) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const keys = [];
  for (let day = 1; day <= daysInMonth; day++) keys.push(toKey(new Date(year, month, day)));
  return keys;
}

/* ---------- Scoring ---------- */

function round2(x) {
  return Math.round(x * 100) / 100;
}

function fmtPts(x) {
  return String(round2(x));
}

function scoreDay(entry) {
  const set = new Set(entry.habits);
  const pillars = {};
  let total = 0;
  for (const p of SIP_CONFIG.pillars) {
    let raw = 0;
    for (const h of p.habits) if (set.has(h.id)) raw += h.points;
    raw = round2(raw);
    const capped = Math.min(raw, p.cap);
    pillars[p.id] = { raw, capped, cap: p.cap };
    total += capped;
  }
  total = round2(total);
  return { pillars, total, tier: tierFor(total) };
}

function tierFor(score) {
  for (const t of SIP_CONFIG.tiers) {
    if (score >= t.min) return t;
  }
  return SIP_CONFIG.tiers[SIP_CONFIG.tiers.length - 1];
}

// Week/month tiers scale the daily thresholds by (period max / daily max), so a
// change to the daily tier config automatically stays consistent at every scale
// (e.g. weekly max 105 -> ratio 7 -> Gold 13.5*7 = 94.5, matching the spec exactly).
function periodTierFor(total, max) {
  const ratio = max / SIP_CONFIG.maxScore;
  for (const t of SIP_CONFIG.tiers) {
    if (total >= t.min * ratio) return t;
  }
  return SIP_CONFIG.tiers[SIP_CONFIG.tiers.length - 1];
}

function periodThresholds(max) {
  const ratio = max / SIP_CONFIG.maxScore;
  return SIP_CONFIG.tiers.filter((t) => t.min > 0).map((t) => ({ ...t, value: round2(t.min * ratio) }));
}

// Sums points across whatever dates in `keys` have a logged entry; dates with no
// entry are simply skipped (consistent with how the calendar treats un-logged days).
// Future dates never count, mirroring the calendar's isFuture guard — a real day can
// never carry a future-dated entry through the UI, but this keeps totals correct
// regardless (e.g. if the range includes days after today, as month ranges do).
function computePeriodStats(keys) {
  let total = 0;
  let loggedCount = 0;
  const tierCounts = { gold: 0, silver: 0, bronze: 0, missed: 0 };
  const tKey = todayKey();
  for (const key of keys) {
    if (key > tKey) continue;
    const dayEntry = data.days[key];
    if (!dayEntry) continue;
    loggedCount++;
    const s = scoreDay(dayEntry);
    total += s.total;
    tierCounts[s.tier.id] = (tierCounts[s.tier.id] || 0) + 1;
  }
  return { total: round2(total), loggedCount, tierCounts };
}

/* ---------- State ---------- */

let trackerDate = todayKey();
let historyMonth = (() => {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() };
})();

/* ---------- Tracker view ---------- */

const el = (id) => document.getElementById(id);

function renderTracker() {
  const entry = getDay(trackerDate);
  const set = new Set(entry.habits);
  const scores = scoreDay(entry);
  const isToday = trackerDate === todayKey();

  const d = fromKey(trackerDate);
  el("date-title").textContent = isToday
    ? "Today"
    : d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
  el("date-sub").textContent = isToday
    ? d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : "";
  el("date-next").disabled = isToday;
  el("date-today").classList.toggle("hidden", isToday);

  el("score-total").textContent = fmtPts(scores.total);
  el("score-tier").textContent = `${scores.tier.emoji} ${scores.tier.name}`;

  const list = el("pillar-list");
  list.innerHTML = "";
  for (const p of SIP_CONFIG.pillars) {
    const ps = scores.pillars[p.id];
    const color = PILLAR_COLORS[p.id];
    const card = document.createElement("div");
    card.className = "pillar";

    const capped = ps.raw > ps.cap;
    const pct = Math.min(100, (ps.capped / ps.cap) * 100);
    card.innerHTML = `
      <div class="pillar-head">
        <span class="pillar-title" style="color:${color}">${p.emoji} ${p.name}</span>
        <span class="pillar-subtotal ${capped ? "capped" : ""}">${fmtPts(ps.capped)} / ${fmtPts(ps.cap)}${capped ? " · capped" : ""}</span>
      </div>
      <div class="pillar-bar"><div class="pillar-bar-fill" style="width:${pct}%;background:${color}"></div></div>
    `;

    for (const h of p.habits) {
      const done = set.has(h.id);
      const btn = document.createElement("button");
      btn.className = "habit" + (done ? " done" : "");
      const checkClass = "habit-check" + (h.group ? " radio" : "");
      const tag = h.tag ? `<span class="habit-tag">${h.tag}</span>` : "";
      btn.innerHTML = `
        <span class="${checkClass}" style="${done ? `background:${color}` : ""}">✓</span>
        <span class="habit-name">${h.name}${tag}</span>
        <span class="habit-pts">${fmtPts(h.points)}</span>
      `;
      btn.addEventListener("click", () => toggleHabit(h.id));
      card.appendChild(btn);
    }
    list.appendChild(card);
  }

  const notes = el("day-notes");
  if (notes.value !== entry.notes) notes.value = entry.notes;
}

function toggleHabit(habitId) {
  const entry = getDay(trackerDate);
  const idx = entry.habits.indexOf(habitId);
  if (idx >= 0) {
    entry.habits.splice(idx, 1);
  } else {
    // Radio-button pairs: selecting one clears any other habit in its group.
    const group = HABIT_BY_ID[habitId]?.group;
    if (group) {
      entry.habits = entry.habits.filter((id) => HABIT_BY_ID[id]?.group !== group);
    }
    entry.habits.push(habitId);
  }
  setDay(trackerDate, entry);
  if (navigator.vibrate) navigator.vibrate(10);
  renderTracker();
}

let notesTimer = null;
function onNotesInput() {
  clearTimeout(notesTimer);
  notesTimer = setTimeout(() => {
    const entry = getDay(trackerDate);
    entry.notes = el("day-notes").value;
    setDay(trackerDate, entry);
  }, 300);
}

/* ---------- History view ---------- */

function renderHistory() {
  const { year, month } = historyMonth;
  const first = new Date(year, month, 1);
  el("month-title").textContent = first.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  const grid = el("cal-grid");
  grid.innerHTML = "";

  const offset = (first.getDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const tKey = todayKey();

  for (let i = 0; i < offset; i++) {
    const cell = document.createElement("div");
    cell.className = "cal-cell empty";
    grid.appendChild(cell);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const key = toKey(new Date(year, month, day));
    const cell = document.createElement("div");
    const isFuture = key > tKey;
    const logged = !!data.days[key];

    cell.className = "cal-cell";
    if (key === tKey) cell.classList.add("today");
    if (isFuture) cell.classList.add("future");

    let inner = `<span class="cal-daynum">${day}</span>`;
    if (logged && !isFuture) {
      const s = scoreDay(getDay(key));
      cell.classList.add(`tier-${s.tier.id}`);
      inner += `<span class="cal-emoji">${s.tier.emoji}</span><span class="cal-score">${fmtPts(s.total)}</span>`;
    }
    cell.innerHTML = inner;

    if (!isFuture) cell.addEventListener("click", () => openDaySheet(key));
    grid.appendChild(cell);
  }

  el("cal-legend").innerHTML = SIP_CONFIG.tiers
    .map((t) => `<span>${t.emoji} ${t.name}${t.min > 0 ? ` ${fmtPts(t.min)}+` : ""}</span>`)
    .join("");

  renderWeekMonthProgress();
}

function formatWeekRange(startKey, endKey) {
  const s = fromKey(startKey), e = fromKey(endKey);
  const sameMonth = s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear();
  const startLabel = s.toLocaleDateString("en-GB", sameMonth ? { day: "numeric" } : { day: "numeric", month: "short" });
  const endLabel = e.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${startLabel} – ${endLabel}`;
}

// "This Week" / "This Month" always track today's actual week/month — independent of
// whichever month the calendar above is currently browsing — so they read as a live
// current-progress widget rather than something that moves when you navigate history.
function renderWeekMonthProgress() {
  const tKey = todayKey();

  const monday = startOfWeek(tKey);
  const wKeys = weekKeys(monday);
  renderPeriodCard("week-progress", "This Week", formatWeekRange(wKeys[0], wKeys[6]), wKeys, 15 * 7);

  const td = fromKey(tKey);
  const year = td.getFullYear(), month = td.getMonth();
  const mKeys = monthKeys(year, month);
  const monthLabel = td.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  renderPeriodCard("month-progress", "This Month", monthLabel, mKeys, 15 * mKeys.length);
}

function renderPeriodCard(containerId, label, sublabel, keys, max) {
  const stats = computePeriodStats(keys);
  const tier = periodTierFor(stats.total, max);
  const thresholds = periodThresholds(max);
  const fillPct = Math.min(100, (stats.total / max) * 100);
  const tierColor = `var(--${tier.id})`;

  const markers = thresholds
    .map((t) => {
      const leftPct = Math.min(100, (t.value / max) * 100);
      return `<div class="period-marker" style="left:${leftPct}%" title="${t.name} ${fmtPts(t.value)}+">
        <span class="period-marker-tick"></span>
      </div>`;
    })
    .join("");

  const breakdown = SIP_CONFIG.tiers
    .map((t) => `<span class="period-chip">${t.emoji} ${stats.tierCounts[t.id] || 0}</span>`)
    .join("");

  el(containerId).innerHTML = `
    <div class="period-head">
      <div>
        <div class="period-title">${label}</div>
        <div class="period-sub">${sublabel}</div>
      </div>
      <div class="period-tier" style="color:${tierColor}">${tier.emoji} ${tier.name}</div>
    </div>
    <div class="period-score">${fmtPts(stats.total)}<span class="period-max"> / ${fmtPts(max)}</span></div>
    <div class="period-days">${stats.loggedCount} of ${keys.length} days logged</div>
    <div class="period-bar">
      <div class="period-bar-fill" style="width:${fillPct}%;background:${tierColor}"></div>
      ${markers}
    </div>
    <div class="period-breakdown">${breakdown}</div>
  `;
}

function shiftMonth(delta) {
  let { year, month } = historyMonth;
  month += delta;
  if (month < 0) { month = 11; year--; }
  if (month > 11) { month = 0; year++; }
  historyMonth = { year, month };
  renderHistory();
}

/* ---------- Day detail sheet ---------- */

function openDaySheet(key) {
  const entry = getDay(key);
  const scores = scoreDay(entry);
  const set = new Set(entry.habits);
  const d = fromKey(key);

  let html = `
    <div class="sheet-title">${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
    <div class="sheet-score">${scores.tier.emoji} ${scores.tier.name} · ${fmtPts(scores.total)} / 15</div>
  `;

  if (entry.habits.length === 0) {
    html += `<div class="sheet-empty">Nothing logged for this day.</div>`;
  } else {
    for (const p of SIP_CONFIG.pillars) {
      const done = p.habits.filter((h) => set.has(h.id));
      if (done.length === 0) continue;
      const ps = scores.pillars[p.id];
      html += `<div class="sheet-pillar">
        <div class="sheet-pillar-head" style="color:${PILLAR_COLORS[p.id]}">
          <span>${p.emoji} ${p.name}</span><span>${fmtPts(ps.capped)} / ${fmtPts(ps.cap)}</span>
        </div>
        ${done.map((h) => `<div class="sheet-habit"><span>${h.name}</span><span>${fmtPts(h.points)}</span></div>`).join("")}
      </div>`;
    }

    // Habits logged under an id that no longer exists in any pillar (removed in a
    // later config update) — shown for the record but excluded from scoring.
    const legacyIds = entry.habits.filter((id) => !HABIT_BY_ID[id]);
    if (legacyIds.length > 0) {
      html += `<div class="sheet-pillar sheet-legacy">
        <div class="sheet-pillar-head"><span>🗄️ No longer tracked</span></div>
        ${legacyIds.map((id) => `<div class="sheet-habit"><span>${SIP_LEGACY_HABIT_LABELS[id] || id}</span><span>not scored</span></div>`).join("")}
      </div>`;
    }
  }

  if (entry.notes.trim()) {
    html += `<div class="sheet-notes">${escapeHtml(entry.notes)}</div>`;
  }

  html += `<button class="sheet-edit" id="sheet-edit-btn">Edit this day</button>`;

  el("sheet-content").innerHTML = html;
  el("sheet-backdrop").classList.remove("hidden");
  el("sheet-edit-btn").addEventListener("click", () => {
    closeDaySheet();
    trackerDate = key;
    switchView("tracker");
  });
}

function closeDaySheet() {
  el("sheet-backdrop").classList.add("hidden");
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---------- Pillars reference view ---------- */

function renderReference() {
  el("ref-list").innerHTML = SIP_CONFIG.pillars
    .map((p) => {
      const color = PILLAR_COLORS[p.id];
      return `<div class="ref-pillar" data-pillar="${p.id}">
        <button class="ref-pillar-head" aria-expanded="false">
          <span class="ref-pillar-title" style="color:${color}">${p.emoji} ${p.name}</span>
          <span class="ref-pillar-capchip" style="color:${color}">${fmtPts(p.cap)} max</span>
          <span class="ref-chevron">▸</span>
        </button>
        <div class="ref-pillar-body">
        ${p.habits.map((h) => {
          // refLabel replaces the whole label outright (e.g. "Skincare Routine");
          // detail appends a bracketed aside to the clean name (e.g. "Diet (Home-cooked meals)").
          const label = h.refLabel ? h.refLabel : h.detail ? `${h.name} <span class="ref-detail">(${h.detail})</span>` : h.name;
          const marks = [];
          if (h.group) marks.push(`<span class="ref-mark">pick one</span>`);
          if (h.tag) marks.push(`<span class="ref-mark">${h.tag}</span>`);
          return `<div class="ref-habit"><span>${label}${marks.join("")}</span><span>${fmtPts(h.points)}</span></div>`;
        }).join("")}
        </div>
      </div>`;
    })
    .join("");

  el("ref-list").querySelectorAll(".ref-pillar-head").forEach((head) => {
    head.addEventListener("click", () => {
      const pillar = head.closest(".ref-pillar");
      const open = pillar.classList.toggle("open");
      head.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  el("tier-table").innerHTML = SIP_CONFIG.tiers
    .map((t, i) => {
      const upper = i === 0 ? null : round2(SIP_CONFIG.tiers[i - 1].min - 0.1);
      const range = i === 0 ? `${fmtPts(t.min)}+` : t.min > 0 ? `${fmtPts(t.min)} – ${fmtPts(upper)}` : `below ${fmtPts(SIP_CONFIG.tiers[i - 1].min)}`;
      return `<div class="tier-row"><span>${t.emoji} ${t.name}</span><span>${range}</span></div>`;
    })
    .join("");
}

/* ---------- Views / tabs ---------- */

function switchView(name) {
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${name}`));
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.view === name));
  if (name === "tracker") renderTracker();
  if (name === "history") renderHistory();
  if (name === "pillars") renderReference();
  window.scrollTo(0, 0);
}

/* ---------- Init ---------- */

document.querySelectorAll(".tab").forEach((t) => {
  t.addEventListener("click", () => switchView(t.dataset.view));
});

el("date-prev").addEventListener("click", () => { trackerDate = addDays(trackerDate, -1); renderTracker(); });
el("date-next").addEventListener("click", () => { trackerDate = addDays(trackerDate, 1); renderTracker(); });
el("date-today").addEventListener("click", () => { trackerDate = todayKey(); renderTracker(); });
el("day-notes").addEventListener("input", onNotesInput);
el("month-prev").addEventListener("click", () => shiftMonth(-1));
el("month-next").addEventListener("click", () => shiftMonth(1));
el("sheet-backdrop").addEventListener("click", (e) => {
  if (e.target === el("sheet-backdrop")) closeDaySheet();
});

// Refresh "today" if the app sits open across midnight
setInterval(() => {
  const t = todayKey();
  if (trackerDate !== t && el("date-next").disabled) {
    // was viewing "today" — follow the new day
    trackerDate = t;
    if (document.querySelector("#view-tracker.active")) renderTracker();
  }
}, 60_000);

renderTracker();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => { /* offline install unavailable */ });
  });
}
