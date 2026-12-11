// Čisté výpočtové funkcie Hydra kalkulačky – bez DOM, aby sa dali testovať v Node (test/calc.test.js).
// V prehliadači sa načíta ako obyčajný <script> (funguje aj z file:// a na GitHub Pages).

// Clash Points multiplier za prvý kľúč na obtiažnosti
const DIFFS = [["Nightmare", 4], ["Brutal", 3], ["Hard", 2], ["Normal", 1]];
const KEYS = 3; // kľúče na Hydru týždenne
// minimálne poškodenie na Hydra truhlicu (ayumilove.net / hellhades.com), posledná = najvyššia
const CHESTS = {
  Normal: [["Novice", 1.67e6], ["Novice", 2.22e6], ["Adept", 4.44e6], ["Warrior", 6.66e6]],
  Hard: [["Adept", 5.1e6], ["Adept", 6.8e6], ["Warrior", 13.6e6], ["Knight", 20.4e6]],
  Brutal: [["Warrior", 7.35e6], ["Warrior", 9.8e6], ["Knight", 19.6e6], ["Guardian", 29.4e6]],
  Nightmare: [["Knight", 9.15e6], ["Guardian", 12.2e6], ["Master", 24.4e6], ["Grandmaster", 36.6e6]],
};
const chestFor = (d, dmg) => { let c = null; for (const t of CHESTS[d]) if (dmg >= t[1]) c = t; return c; };

// nezáporné číslo s jedným desatinným oddeľovačom a voliteľnou príponou K/M/B; inak null
function parseAmt(t) {
  const m = String(t ?? "").replace(/\s/g, "").replace(",", ".").match(/^(\d+(?:\.\d*)?|\.\d+)([kmb])?$/i);
  if (!m) return null;
  const v = Math.round(parseFloat(m[1]) * ({k: 1e3, m: 1e6, b: 1e9}[(m[2] || "").toLowerCase()] || 1));
  return Number.isFinite(v) ? v : null;
}

// up = zaokrúhliť nahor (koľko ešte treba nahrať), aby zobrazené číslo stačilo
function fmt(v, up = false) {
  if (!Number.isFinite(v)) return "–";
  const units = [[1, ""], [1e3, "K"], [1e6, "M"], [1e9, "B"]];
  let i = 0;
  while (i < units.length - 1 && Math.abs(v) >= units[i + 1][0]) i++;
  for (;; i++) {
    const [d, u] = units[i], x = v / d, f = Math.abs(x) >= 100 ? 1 : 100;
    const r = (up ? Math.ceil(x * f - 1e-9) : Math.round(x * f)) / f;
    // 999,6M sa zaokrúhli na 1 000M → zobraziť ako 1B
    if (Math.abs(r) < 1000 || i === units.length - 1) return r.toLocaleString("sk-SK", {maximumFractionDigits: 2}) + u;
  }
}

// Súčty plánu. plan = {Nightmare: "200M", ...} (texty z polí), goal = číslo alebo null.
// Každé pole = prvý kľúč na danej obtiažnosti. Ak je vyplnených viac obtiažností než KEYS,
// započíta sa KEYS s najviac Clash bodmi (pri zhode vyššia obtiažnosť), ostatné sú v `uncounted`.
function totals(plan, goal) {
  const values = {}, bad = [], filled = [];
  for (const [d, mult] of DIFFS) {
    if (!plan[d]) continue;
    const v = parseAmt(plan[d]);
    if (v == null) bad.push(d);
    else { values[d] = v; if (v > 0) filled.push({d, pts: v * mult}); } // „0“ kľúč nespotrebuje
  }
  const ranked = filled.slice().sort((a, b) => b.pts - a.pts); // stabilné: pri zhode poradie DIFFS
  const counted = ranked.slice(0, KEYS).map(x => x.d);
  const uncounted = ranked.slice(KEYS).map(x => x.d);
  const planned = ranked.slice(0, KEYS).reduce((s, x) => s + x.pts, 0);
  const left = goal == null ? NaN : Math.max(0, goal - planned);
  return {values, bad, counted, uncounted, keys: counted.length, planned, left};
}

if (typeof module !== "undefined") module.exports = {DIFFS, KEYS, CHESTS, chestFor, parseAmt, fmt, totals};
