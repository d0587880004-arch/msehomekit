/* msehomekit · Plan console — shared behaviour for every component screen. */
"use strict";
const $ = id => document.getElementById(id);
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ICON = {
  pause: '<svg class="ico" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>',
  play: '<svg class="ico" viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z"/></svg>',
  plus: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  trash: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  up: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  x: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  check: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>'
};

/* Plan length (10–60 minutes), set on the main screen and shared by every component screen.
   Kept in localStorage so the mockups stay in step; falls back to memory where storage is blocked. */
const PLAN_LEN = {
  MIN: 10, MAX: 60, DEFAULT: 20, KEY: "msehomekit.planMinutes",
  clamp(n) { return Math.min(this.MAX, Math.max(this.MIN, Math.round(n))); },
  get() {
    let v = this._mem;
    try { v = Number(localStorage.getItem(this.KEY)) || v; } catch (e) {}
    return this.clamp(v || this.DEFAULT);
  },
  set(n) {
    this._mem = this.clamp(n);
    try { localStorage.setItem(this.KEY, String(this._mem)); } catch (e) {}
    return this._mem;
  }
};

/* Plan name, set on the first screen of the new-plan flow. */
const PLAN_NAME = {
  MAX: 40, DEFAULT: "תכנית חדשה", KEY: "msehomekit.planName",
  get() {
    let v = this._mem;
    try { v = localStorage.getItem(this.KEY) || v; } catch (e) {}
    return (v || "").trim() || this.DEFAULT;
  },
  has() { try { return !!(localStorage.getItem(this.KEY) || this._mem); } catch (e) { return !!this._mem; } },
  stored() { let v = this._mem || ""; try { v = localStorage.getItem(this.KEY) || v; } catch (e) {} return v; },
  set(v) {
    this._mem = String(v).trim().slice(0, this.MAX);
    try { localStorage.setItem(this.KEY, this._mem); } catch (e) {}
    return this._mem;
  }
};

/* Saved plans list. The plan being built has an id once it is saved, so saving it
   again updates the same entry instead of adding a copy. */
const PLANS = {
  KEY: "msehomekit.plans", CUR: "msehomekit.planId",
  _read(k) { try { return localStorage.getItem(k); } catch (e) { return this["_" + k] || null; } },
  _write(k, v) { this["_" + k] = v; try { localStorage.setItem(k, v); } catch (e) {} },
  /* Same sample plans as the home screens, until anything is saved */
  SAMPLE: [
    { id: "s1", name: "ערב רגוע", minutes: 20, savedAt: "2026-12-20", childId: "c1", by: "דנה לוי" },
    { id: "s2", name: "בוקר מעורר", minutes: 15, savedAt: "2026-12-27", childId: "c1", by: "דנה לוי" },
    { id: "s3", name: "הרגעה לפני שינה", minutes: 30, savedAt: "2026-12-24", childId: "c2", by: "דנה לוי" }
  ],
  THERAPIST: "דנה לוי",
  list() {
    const raw = this._read(this.KEY);
    if (raw === null) return this.SAMPLE.map(p => ({ ...p }));
    try { const a = JSON.parse(raw); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  },
  childId() { return this._read("msehomekit.planChild") || "c1"; },
  currentId() { return this._read(this.CUR) || ""; },
  isSaved() { const id = this.currentId(); return !!id && this.list().some(p => p.id === id); },
  /* Adds the current plan, or updates it when it is already in the list. Returns true for a new entry. */
  save(name, minutes) {
    const list = this.list(), id = this.currentId(), at = new Date().toISOString().slice(0, 10);
    const hit = id && list.find(p => p.id === id);
    if (hit) { Object.assign(hit, { name, minutes, savedAt: at }); }
    else {
      const nid = "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      list.push({ id: nid, name, minutes, savedAt: at, childId: this.childId(), by: this.THERAPIST });
      this._write(this.CUR, nid);
    }
    this._write(this.KEY, JSON.stringify(list));
    return !hit;
  }
};

const UI = {
  dirty: false,

  setDirty(v = true) {
    this.dirty = v;
    document.documentElement.classList.toggle("is-dirty", v);
    const s = $("saveState");
    if (s) s.textContent = v ? "לא נשמר" : "נשמר";
  },

  toast(msg) {
    $("noticeText").textContent = msg;
    $("notice").classList.add("is-on");
    clearTimeout(this._t);
    this._t = setTimeout(() => $("notice").classList.remove("is-on"), 2400);
  },

  /* Component screens return to the plan's component list (step 3 of the new-plan flow). */
  home(delay = 0) { setTimeout(() => { location.href = "plan.html"; }, delay); },

  openModal() { $("leave").classList.add("is-open"); $("leave").querySelector('[data-leave="save"]').focus(); },
  closeModal(refocus) { $("leave").classList.remove("is-open"); if (refocus) $("back").focus(); },
  modalOpen() { return $("leave").classList.contains("is-open"); },

  /* Top bar + leave dialog. */
  shell({ savedMsg }) {
    $("back").addEventListener("click", () => { if (this.dirty) this.openModal(); else this.home(); });
    /* Saving returns to the plan's component list */
    $("save").addEventListener("click", () => {
      if (this._leaving) return;
      this._leaving = true;
      $("save").disabled = true;
      if (!this.dirty) { this.toast("אין שינויים — חזרה לתכנית"); return this.home(700); }
      this.setDirty(false);
      this.toast(savedMsg + " — חזרה לתכנית");
      this.home(700);
    });
    $("leave").addEventListener("click", e => {
      if (e.target === $("leave")) return this.closeModal(false);
      const b = e.target.closest("[data-leave]");
      if (!b) return;
      const a = b.dataset.leave;
      this.closeModal(a === "stay");
      if (a === "save") { this.setDirty(false); this.toast("נשמר — חזרה לתכנית"); this.home(700); }
      if (a === "discard") { this.setDirty(false); this.toast("השינויים בוטלו — חזרה לתכנית"); this.home(700); }
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && this.modalOpen()) { this.closeModal(true); e.stopImmediatePropagation(); } });
    this.setDirty(false);
    this.radios();
  },

  /* Radio key banks: one tab stop per bank; arrows move and select (RTL: left = next). */
  roving() {
    document.querySelectorAll("[role=radiogroup]").forEach(g => {
      const items = [...g.querySelectorAll("[role=radio]")];
      const sel = items.find(b => b.getAttribute("aria-checked") === "true") || items[0];
      items.forEach(b => { b.tabIndex = b === sel ? 0 : -1; });
    });
  },
  radios() {
    document.addEventListener("keydown", e => {
      const btn = e.target.closest && e.target.closest("[role=radio]");
      const group = btn && btn.closest("[role=radiogroup]");
      if (!group || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      const items = [...group.querySelectorAll("[role=radio]")];
      const idx = (items.indexOf(btn) + ((e.key === "ArrowLeft" || e.key === "ArrowDown") ? 1 : -1) + items.length) % items.length;
      items[idx].click();
      this.roving();
      const live = (group.id && $(group.id)) || group;   // every bank has an id, so re-rendered banks are found again
      const target = live.querySelectorAll("[role=radio]")[idx];
      if (target) target.focus();
    });
    new MutationObserver(() => this.roving()).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-checked"] });
    this.roving();
  },

  /* Range timeline. Minute 0 sits on the right (RTL).
     segs:    [{ key, from, to, title, sub, fill, v, ink, bg, sel, off, pick }]  — pick:false renders a plain block; bg overrides the fill
     handles: [{ key, at, min, max, label, kind: "edge"|"dot"|"cur", sel, fixed }]
     endAt:   minute of the plan-end marker (when the content runs past it) */
  track(el, { max, segs = [], handles = [], endAt }) {
    const span = el._frozen || max, pos = m => (m / span * 100).toFixed(3) + "%";
    const two = n => String(n).padStart(2, "0");
    const seg = s => {
      const style = `inset-inline-start:${pos(s.from)};width:${((s.to - s.from) / span * 100).toFixed(3)}%;` +
        (s.fill ? `--fill:${s.fill};` : "") + (s.v !== undefined ? `--v:${s.v};` : "") + (s.ink ? `--ink:${s.ink};` : "") + (s.bg ? `background:${s.bg};` : "");
      const cls = `rng__seg${s.sel ? " is-sel" : ""}${s.off ? " is-off" : ""}`;
      const body = `<b>${s.title || ""}</b>${s.sub ? `<small>${s.sub}</small>` : ""}`;
      return s.pick === false
        ? `<div class="${cls}" style="${style}" title="${s.title || ""}">${body}</div>`
        : `<button class="${cls}" style="${style}" data-seg="${s.key}" tabindex="${s.sel ? 0 : -1}" aria-pressed="${!!s.sel}"
             aria-label="${s.title || ""} · דקה ${s.from} עד ${s.to}">${body}</button>`;
    };
    const handle = h => {
      const cls = `rng__h rng__h--${h.kind || "edge"}${h.sel ? " is-sel" : ""}${h.fixed ? " is-fixed" : ""}`;
      const common = `class="${cls}" data-v="${two(h.at)}′" style="inset-inline-start:${pos(h.at)}"`;
      return h.fixed
        ? `<span ${common} aria-hidden="true"></span>`
        : `<span ${common} data-h="${h.key}" data-min="${h.min}" data-max="${h.max}" role="slider" tabindex="0"
             aria-label="${h.label}" aria-valuemin="${h.min}" aria-valuemax="${h.max}" aria-valuenow="${h.at}" aria-valuetext="דקה ${h.at}"></span>`;
    };
    const step = span <= 15 ? 5 : span <= 40 ? 10 : 15;
    const ticks = [];
    for (let m = 0; m < span - step / 2; m += step) ticks.push(m);
    ticks.push(span);
    el.innerHTML = `<div class="rng__rail">${segs.map(seg).join("")}${endAt !== undefined ? `<span class="rng__end" style="inset-inline-start:${pos(endAt)}" title="סוף התכנית"></span>` : ""}${handles.map(handle).join("")}</div>
      <div class="rng__ticks" aria-hidden="true">${ticks.map((m, i) => `<span class="${i === 0 ? "is-first" : i === ticks.length - 1 ? "is-last" : ""}" style="inset-inline-start:${pos(m)}">${m}′</span>`).join("")}</div>`;
  },

  /* Behaviour for UI.track: drag or arrow-key the handles, pick segments, click the rail.
     move(key, minute) · select(segKey) · pick(minute) (optional) · max() → the current span */
  bindTrack(el, { move, select, pick, max }) {
    let drag = null;
    const minuteAt = x => {
      const r = el.querySelector(".rng__rail").getBoundingClientRect();
      return r.width ? Math.round((r.right - x) / r.width * (el._frozen || max())) : 0;
    };
    const limits = key => { const h = el.querySelector(`[data-h="${key}"]`); return h ? [+h.dataset.min, +h.dataset.max] : null; };
    const apply = (key, m) => {
      const lim = limits(key);
      if (!lim) return;
      const v = Math.min(lim[1], Math.max(lim[0], m));
      if (v !== +el.querySelector(`[data-h="${key}"]`).getAttribute("aria-valuenow")) move(key, v);
    };
    el.addEventListener("pointerdown", e => {
      const h = e.target.closest("[data-h]");
      if (h) {
        e.preventDefault();
        drag = h.dataset.h;
        el._frozen = max();
        el.setPointerCapture && el.setPointerCapture(e.pointerId);
        el.classList.add("is-drag");
        h.focus();
        return;
      }
      if (pick && !e.target.closest("[data-seg]") && e.target.closest(".rng__rail")) pick(minuteAt(e.clientX));
    });
    el.addEventListener("pointermove", e => { if (drag) apply(drag, minuteAt(e.clientX)); });
    const end = () => {
      if (!drag) return;
      const key = drag;
      drag = null; el._frozen = 0;
      el.classList.remove("is-drag");
      move(key, null);   /* null = drag finished: re-render at the settled scale */
      const h = el.querySelector(`[data-h="${key}"]`); if (h) h.focus();
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("click", e => { const s = e.target.closest("[data-seg]"); if (s) select(s.dataset.seg); });
    el.addEventListener("keydown", e => {
      const h = e.target.closest("[data-h]");
      if (h) {
        const now = +h.getAttribute("aria-valuenow"), key = h.dataset.h;
        const to = { ArrowLeft: now + 1, ArrowUp: now + 1, ArrowRight: now - 1, ArrowDown: now - 1,
                     PageUp: now + 5, PageDown: now - 5, Home: +h.dataset.min, End: +h.dataset.max }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        apply(key, to);
        const again = el.querySelector(`[data-h="${key}"]`); if (again) again.focus();
        return;
      }
      const s = e.target.closest("[data-seg]");
      if (!s || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault();
      const all = [...el.querySelectorAll("[data-seg]")], i = all.indexOf(s) + (e.key === "ArrowLeft" ? 1 : -1);
      if (!all[i]) return;
      const key = all[i].dataset.seg;
      select(key);
      const again = el.querySelector(`[data-seg="${key}"]`); if (again) again.focus();
    });
  },

  /* Point timeline on a range track (bubbles, projectors, vibrator).
     A plan is a list of points { at, … }; each point holds its settings until the next one.
     Minute 0 always has a point. The selected segment shows two handles: dragging the start
     moves this point, dragging the end moves the next one. Fixed ends (0, plan end) show as caps.
     opts: el, insp, plan, list() → points array, cur() → selected point, select(point),
           describe(point) → { title, fill, v, ink, off }, clone(point), render(), locked() → bool,
           whole() → { title, sub } when the whole plan is edited at once (e.g. following the music) */
  pointTrack(o) {
    const two = n => String(n).padStart(2, "0");
    const sorted = () => [...o.list()].sort((a, b) => a.at - b.at);
    const around = () => {
      const pts = sorted(), cur = o.cur(), i = pts.indexOf(cur);
      return { pts, cur, i, prev: pts[i - 1], next: pts[i + 1], after: pts[i + 2], to: pts[i + 1] ? pts[i + 1].at : o.plan };
    };
    const render = () => {
      const { pts, cur, prev, next, after, to } = around(), locked = o.locked ? o.locked() : false;
      UI.track(o.el, {
        max: o.plan,
        segs: pts.map((K, j) => {
          const end = pts[j + 1] ? pts[j + 1].at : o.plan;
          return { key: j, from: K.at, to: end, sel: K === cur, sub: `${two(K.at)}′–${two(end)}′`, ...o.describe(K) };
        }),
        handles: locked ? [] : [
          cur.at === 0 ? { key: "s", at: 0, fixed: true }
                       : { key: "s", at: cur.at, min: prev.at + 1, max: to - 1, label: "תחילת הקטע" },
          next ? { key: "e", at: next.at, min: cur.at + 1, max: (after ? after.at : o.plan) - 1, label: "סוף הקטע" }
               : { key: "e", at: o.plan, fixed: true }
        ].map(h => ({ ...h, kind: "edge", sel: true }))
      });
      const whole = o.whole && o.whole();
      let actions = "";
      if (!whole) {
        if (to - cur.at >= 2) actions += `<button class="key key--primary" data-split>${ICON.plus}פיצול הקטע</button>`;
        if (cur.at !== 0) actions += `<button class="key key--danger" data-del aria-label="מחיקת הקטע מדקה ${cur.at}">${ICON.trash}מחיקה</button>`;
      }
      o.insp.innerHTML = `<span class="insp__range">${two(whole ? 0 : cur.at)}<small>—</small>${two(whole ? o.plan : to)}</span>
        <div class="insp__txt"><b>${whole ? whole.title : cur.at === 0 ? "קטע ההתחלה" : `הקטע מדקה ${cur.at}`}</b>
        <small>${whole ? whole.sub : `ההגדרות חלות מדקה ${cur.at} עד דקה ${to} · גררו את הידיות כדי להזיז את הקצוות`}</small></div>
        ${actions ? `<div class="insp__keys">${actions}</div>` : ""}`;
    };
    UI.bindTrack(o.el, {
      max: () => o.plan,
      select: j => { o.select(sorted()[+j]); o.render(); },
      move: (key, m) => {
        if (m !== null) {
          const { cur, next } = around();
          (key === "s" ? cur : next).at = m;
          UI.setDirty();
        }
        o.render();
      }
    });
    o.insp.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      const { cur, prev, to } = around(), list = o.list();
      if ("split" in b.dataset) {
        const mid = cur.at + Math.floor((to - cur.at) / 2), fresh = { ...o.clone(cur), at: mid };
        list.push(fresh); o.select(fresh); UI.setDirty(); o.render();
        UI.toast(`נוסף קטע חדש מדקה ${mid} — שנו את ההגדרות שלו`);
      }
      if ("del" in b.dataset) {
        list.splice(list.indexOf(cur), 1); o.select(prev); UI.setDirty(); o.render();
        UI.toast(`הקטע נמחק — הקטע הקודם נמשך עד דקה ${to}`);
      }
    });
    return { render, sorted };
  },

  motionKey(el, on) {
    el.setAttribute("aria-pressed", String(!on));
    el.innerHTML = on ? `${ICON.pause}עצירת התנועה בתצוגה` : `${ICON.play}הפעלת התנועה בתצוגה`;
  },

  /* Fader fill: RTL range fills from the right. */
  fill(input) {
    const min = +input.min, max = +input.max;
    input.style.setProperty("--pct", ((+input.value - min) / (max - min) * 100) + "%");
  }
};
