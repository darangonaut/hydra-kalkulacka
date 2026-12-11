const test = require("node:test");
const assert = require("node:assert/strict");
const {parseAmt, fmt, totals, chestFor, KEYS} = require("../calc.js");

test("parseAmt: prípony, čiarka, medzery", () => {
  assert.equal(parseAmt("300M"), 300e6);
  assert.equal(parseAmt("1.2B"), 1.2e9);
  assert.equal(parseAmt("1,2b"), 1.2e9);
  assert.equal(parseAmt(" 70 m "), 70e6);
  assert.equal(parseAmt("15k"), 15000);
  assert.equal(parseAmt(".5M"), 500000);
  assert.equal(parseAmt("42"), 42);
  assert.equal(parseAmt("0"), 0);
});

test("parseAmt: neplatné vstupy → null", () => {
  for (const t of ["", "abc", "-5M", "1.2.3B", "1,2,3", "5X", "M", null, undefined]) {
    assert.equal(parseAmt(t), null, String(t));
  }
});

test("fmt: jednotky a zaokrúhľovanie", () => {
  assert.equal(fmt(NaN), "–");
  assert.equal(fmt(500), "500");
  assert.equal(fmt(1.2e9), "1,2B");
  assert.equal(fmt(300e6), "300M");
  assert.equal(fmt(20.4e6), "20,4M");
  assert.equal(fmt(999.6e6), "1B"); // 1 000M sa zobrazí ako 1B
  assert.equal(fmt(266_666_667, true), "267M"); // nahor
  assert.equal(fmt(266_400_000), "266M");
  assert.equal(fmt(266_400_000, true), "267M");
});

test("totals: súčet s násobkami a zvyšok", () => {
  const r = totals({Nightmare: "200M", Brutal: "100M", Hard: "50M"}, 1.2e9);
  assert.equal(r.planned, 1.2e9);
  assert.equal(r.left, 0);
  assert.equal(r.keys, 3);
  assert.deepEqual(r.uncounted, []);
});

test("totals: neplatné pole sa nepočíta, 0 nespotrebuje kľúč", () => {
  const r = totals({Nightmare: "100M", Brutal: "xx", Hard: "0"}, 1e9);
  assert.equal(r.planned, 400e6);
  assert.equal(r.left, 600e6);
  assert.deepEqual(r.bad, ["Brutal"]);
  assert.equal(r.keys, 1);
});

test("totals: bez cieľa je zvyšok NaN", () => {
  assert.ok(Number.isNaN(totals({}, null).left));
});

test("totals: viac ako 3 obtiažnosti → započíta 3 s najviac bodmi", () => {
  // body: Nightmare 40M, Brutal 300M, Hard 200M, Normal 150M → vypadne Nightmare
  const r = totals({Nightmare: "10M", Brutal: "100M", Hard: "100M", Normal: "150M"}, 1e9);
  assert.equal(r.keys, KEYS);
  assert.deepEqual(r.uncounted, ["Nightmare"]);
  assert.deepEqual(r.counted.sort(), ["Brutal", "Hard", "Normal"]);
  assert.equal(r.planned, 650e6);
  assert.equal(r.left, 350e6);
});

test("totals: pri zhode bodov ostane vyššia obtiažnosť", () => {
  // všetky 4 po 120M bodov → vypadne Normal (posledná v poradí)
  const r = totals({Nightmare: "30M", Brutal: "40M", Hard: "60M", Normal: "120M"}, null);
  assert.deepEqual(r.uncounted, ["Normal"]);
  assert.equal(r.planned, 360e6);
});

test("chestFor: najvyššia dosiahnutá truhlica", () => {
  assert.equal(chestFor("Nightmare", 5e6), null);
  assert.deepEqual(chestFor("Nightmare", 36.6e6), ["Grandmaster", 36.6e6]);
  assert.deepEqual(chestFor("Hard", 14e6), ["Warrior", 13.6e6]);
});
