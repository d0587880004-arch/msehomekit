/* msehomekit · Child screens — behaviour shared by the screens in this folder. */
"use strict";
const $ = id => document.getElementById(id);

const ICON = {
  trash: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  x: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'
};

/* The child's profile. Kept in localStorage so the mockups remember it;
   falls back to memory where storage is blocked. */
const CHILD = {
  KEY: "msehomekit.child",
  NAME_MAX: 40, NOTES_MAX: 1000,
  SENSES: [
    ["sound", "צליל"], ["light", "אור"], ["colour", "צבע"],
    ["scent", "ריח"], ["vibration", "רטט"], ["movement", "תנועה"]
  ],
  LIMITS: [["volume", "עוצמת שמע"], ["brightness", "בהירות"], ["vibration", "רטט"]],
  sample() {
    return {
      name: "יואב", dob: "2018-04-12", photo: "",
      prefs: { sound: "seek", light: "neutral", colour: "seek", scent: "avoid", vibration: "seek", movement: "neutral" },
      limits: { volume: 70, brightness: 80, vibration: 60 },
      avoid: ["אור מהבהב", "צליל חד"],
      notes: [{ id: "n1", at: "2026-12-01", text: "נרגע מהר כשהאור עמום והמוזיקה שקטה." }]
    };
  },
  get() {
    let raw = this._mem;
    try { raw = localStorage.getItem(this.KEY) || raw; } catch (e) {}
    try {
      if (raw) {
        const d = Object.assign(this.sample(), JSON.parse(raw));
        if (!Array.isArray(d.notes)) d.notes = d.notes ? [{ id: "n0", at: new Date().toISOString().slice(0, 10), text: String(d.notes) }] : [];   /* older single-text notes */
        return d;
      }
    } catch (e) {}
    return this.sample();
  },
  set(data) {
    this._mem = JSON.stringify(data);
    try { localStorage.setItem(this.KEY, this._mem); return true; } catch (e) { return false; }
  }
};

/* The child's therapists (sample data for the mockups). */
const THERAPISTS = [
  { id: "t1", name: "דנה לוי", role: "ריפוי בעיסוק" },
  { id: "t2", name: "אורי כהן", role: "טיפול במוזיקה" },
  { id: "t3", name: "מיכל ברק", role: "פיזיותרפיה" }
];

/* Chat: one conversation per therapist. A message is { id, from: "parent" | "therapist", text, at }. */
const CHAT = {
  KEY: "msehomekit.chat", MAX: 1000,
  sample(now = Date.now()) {
    const at = (daysAgo, h, m) => { const x = new Date(now - daysAgo * 864e5); x.setHours(h, m, 0, 0); return x.toISOString(); };
    const msg = (id, from, text, t) => ({ id, from, text, at: t });
    return {
      t1: [
        msg("a1", "therapist", "שלום! איך עבר הטיפול אתמול בערב?", at(1, 18, 2)),
        msg("a2", "parent", "טוב מאוד. הוא נרגע מהר כשהאור היה עמום והמוזיקה שקטה.", at(1, 18, 10)),
        msg("a3", "therapist", "מצוין. בטיפול הבא נסו להאריך את החלק השקט בחמש דקות.", at(0, 9, 15))
      ],
      t2: [
        msg("b1", "parent", "אפשר לשלוח רשימת שירים שהוא אוהב?", at(3, 20, 40)),
        msg("b2", "therapist", "בטח, אכין רשימה עד סוף השבוע.", at(2, 8, 5))
      ],
      t3: []
    };
  },
  get() {
    let raw = this._mem;
    try { raw = localStorage.getItem(this.KEY) || raw; } catch (e) {}
    try { if (raw) { const d = JSON.parse(raw); if (d && typeof d === "object") return d; } } catch (e) {}
    return this.sample();
  },
  set(data) {
    this._mem = JSON.stringify(data);
    try { localStorage.setItem(this.KEY, this._mem); } catch (e) {}
  }
};

/* Age from a yyyy-mm-dd date of birth, e.g. "גיל 7 ו-3 חודשים". */
function ageText(dob, today = new Date()) {
  if (!dob) return "";
  const b = new Date(dob + "T00:00:00");
  if (isNaN(b)) return "";
  let m = (today.getFullYear() - b.getFullYear()) * 12 + today.getMonth() - b.getMonth();
  if (today.getDate() < b.getDate()) m--;
  if (m < 0) return "";
  const y = Math.floor(m / 12), r = m % 12;
  if (!y) return r === 1 ? "גיל חודש" : `גיל ${r} חודשים`;
  if (!r) return `גיל ${y}`;
  return `גיל ${y} ו-${r === 1 ? "חודש" : r + " חודשים"}`;
}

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

  /* Ask before leaving the page with unsaved changes. */
  guard() {
    addEventListener("beforeunload", e => { if (this.dirty) { e.preventDefault(); e.returnValue = ""; } });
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
      const live = (group.id && $(group.id)) || group;
      const target = live.querySelectorAll("[role=radio]")[idx];
      if (target) target.focus();
    });
    new MutationObserver(() => this.roving()).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-checked"] });
    this.roving();
  },

  /* Range fill to the thumb. */
  fill(input) {
    const min = +input.min, max = +input.max;
    input.style.setProperty("--pct", ((+input.value - min) / (max - min) * 100) + "%");
  }
};

/* Escape text before putting it into markup. */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
