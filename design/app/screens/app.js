/* msehomekit · Home screens — behaviour shared by the pages in this folder
   (role chooser, parent home, therapist home). */
"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* localStorage, with a memory fallback where storage is blocked */
const STORE = {
  _mem: {},
  get(k) { try { const v = localStorage.getItem(k); return v === null ? (k in this._mem ? this._mem[k] : null) : v; } catch (e) { return k in this._mem ? this._mem[k] : null; } },
  set(k, v) { this._mem[k] = v; try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { delete this._mem[k]; try { localStorage.removeItem(k); } catch (e) {} },
  json(k, fallback) { try { const v = JSON.parse(this.get(k)); return v === null ? fallback : v; } catch (e) { return fallback; } }
};

const SENSES = [["sound", "צליל"], ["light", "אור"], ["colour", "צבע"], ["scent", "ריח"], ["vibration", "רטט"], ["movement", "תנועה"]];

/* ---------- Children ----------
   c1 is the parent's child; its profile is the one saved on the child profile screen.
   The others belong to other families the therapist works with (sample data). */
const CHILDREN = {
  sample: {
    c1: { name: "יואב", dob: "2018-04-12", photo: "", prefs: { sound: "seek", light: "neutral", colour: "seek", scent: "avoid", vibration: "seek", movement: "neutral" } },
    c2: { name: "נועה", dob: "2020-09-03", photo: "", prefs: { sound: "avoid", light: "seek", colour: "seek", scent: "neutral", vibration: "neutral", movement: "seek" } },
    c3: { name: "איתי", dob: "2016-02-20", photo: "", prefs: { sound: "seek", light: "avoid", colour: "neutral", scent: "neutral", vibration: "seek", movement: "seek" } }
  },
  get(id) {
    const base = this.sample[id];
    if (id === "c1") return Object.assign({}, base, STORE.json("msehomekit.child", {}));
    return base;
  }
};

/* The therapist using the therapist app (sample) */
const THERAPIST = { name: "דנה לוי", first: "דנה", role: "ריפוי בעיסוק" };

/* Families the therapist works with (sample). A family is a parent account. */
const FAMILIES = {
  f1: { name: "משפחת אברהם", parents: "רונית ואבי", children: ["c1"] },
  f2: { name: "משפחת מזרחי", parents: "שירן", children: ["c2"] },
  f3: { name: "משפחת פרץ", parents: "גל ותומר", children: ["c3"] }
};

/* ---------- Plans ----------
   Made by the therapist in the planning screens; the parent only plays them.
   The same list the planning screens save to. Until anything is saved, sample plans are shown. */
const PLANS = {
  KEY: "msehomekit.plans",
  SAMPLE: [
    { id: "s1", name: "ערב רגוע", minutes: 20, savedAt: "2026-12-20", childId: "c1", by: "דנה לוי" },
    { id: "s2", name: "בוקר מעורר", minutes: 15, savedAt: "2026-12-27", childId: "c1", by: "דנה לוי" },
    { id: "s3", name: "הרגעה לפני שינה", minutes: 30, savedAt: "2026-12-24", childId: "c2", by: "דנה לוי" }
  ],
  all() { const a = STORE.json(this.KEY, null); return Array.isArray(a) ? a : this.SAMPLE.map(p => ({ ...p })); },
  forChild(id) {
    return this.all().filter(p => (p.childId || "c1") === id).sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
  },
  remove(id) { STORE.set(this.KEY, JSON.stringify(this.all().filter(p => p.id !== id))); },
  /* Open a plan in the planning screens (therapist): it becomes the plan being edited */
  edit(p) {
    STORE.set("msehomekit.planId", p.id); STORE.set("msehomekit.planName", p.name);
    STORE.set("msehomekit.planMinutes", String(p.minutes)); STORE.set("msehomekit.planChild", p.childId || "c1");
  },
  /* Start a new plan for a child (therapist) */
  startNew(childId) {
    ["msehomekit.planId", "msehomekit.planName", "msehomekit.planMinutes"].forEach(k => STORE.del(k));
    STORE.set("msehomekit.planChild", childId);
  }
};

/* ---------- Text ---------- */
function ageText(dob, today = new Date()) {
  const b = new Date(dob + "T00:00:00");
  if (!dob || isNaN(b)) return "";
  let m = (today.getFullYear() - b.getFullYear()) * 12 + today.getMonth() - b.getMonth();
  if (today.getDate() < b.getDate()) m--;
  if (m < 0) return "";
  const y = Math.floor(m / 12), r = m % 12;
  if (!y) return r === 1 ? "גיל חודש" : `גיל ${r} חודשים`;
  return r ? `גיל ${y} ו-${r === 1 ? "חודש" : r + " חודשים"}` : `גיל ${y}`;
}
const dateText = iso => { const [y, m, d] = String(iso || "").split("-"); return d ? `${+d}.${+m}.${y}` : ""; };
const greeting = (h = new Date().getHours()) => h < 12 ? "בוקר טוב" : h < 18 ? "צהריים טובים" : "ערב טוב";
const sensesBy = (child, p) => SENSES.filter(([k]) => (child.prefs || {})[k] === p).map(([, n]) => n).join(" · ") || "—";

/* Child card: photo or first letter, name, age, seeks / avoids */
function renderChild(child, ids) {
  const name = (child.name || "").trim() || "ללא שם";
  $(ids.name).textContent = name;
  $(ids.age).textContent = ageText(child.dob);
  $(ids.avatar).innerHTML = child.photo ? `<img src="${esc(child.photo)}" alt="">` : esc(name[0]);
  $(ids.seek).textContent = sensesBy(child, "seek");
  $(ids.avoid).textContent = sensesBy(child, "avoid");
}

/* ---------- UI ---------- */
const UI = {
  toast(msg) {
    $("noticeText").textContent = msg;
    $("notice").classList.add("is-on");
    clearTimeout(this._t);
    this._t = setTimeout(() => $("notice").classList.remove("is-on"), 2400);
  },
  /* Buttons for screens that are not built yet: data-soon="<screen name>" */
  soon() {
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-soon]");
      if (b) { e.preventDefault(); this.toast(`${b.dataset.soon} — המסך הזה עוד לא מוכן`); }
    });
  },
  /* Confirm dialog: resolves true when confirmed */
  confirm({ title, text, ok, danger = true }) {
    return new Promise(done => {
      const m = $("confirm"), back = document.activeElement;
      $("confirmTitle").textContent = title; $("confirmText").textContent = text;
      $("confirmOk").textContent = ok; $("confirmOk").className = "key " + (danger ? "key--danger" : "key--primary");
      m.classList.add("is-open"); $("confirmNo").focus();
      const close = v => { m.classList.remove("is-open"); m.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); if (back) back.focus(); done(v); };
      const onClick = e => { if (e.target === m || e.target.id === "confirmNo") close(false); else if (e.target.id === "confirmOk") close(true); };
      const onKey = e => { if (e.key === "Escape") close(false); };
      m.addEventListener("click", onClick); document.addEventListener("keydown", onKey);
    });
  }
};
