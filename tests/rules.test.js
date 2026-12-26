// Run with:  node --test tests/
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const R = require("../js/rules.js"), E = require("../js/engine.js"), sim = require("../tools/simulate.js");
const file = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

const QUESTIONS = [[503, 127], [542, 268], [604, 238], [730, 415]];
const TABLE = { right: [376, 274, 366, 315], flip: [424, 326, 434, 325], forget: [486, 384, 476, 325], zero: [400, 300, 400, 320],
  zeroCopies: [376, 274, 366, 325], zeroStays: [376, 274, 366, 320], stop: [476, 274, 466, 315], always: [276, 274, 266, 215], add: [630, 810, 842, 1145] };

for (const [id, wanted] of Object.entries(TABLE)) test(`${id} gives the checked answers`, () => {
  const f = id === "right" ? R.right : R.byId(id).apply;
  assert.deepEqual(QUESTIONS.map(([a, b]) => f(a, b)), wanted);
});

test("without a mistake, every borrow is right, also across zeros", () => {
  // "Stops at a zero" only differs when there is a zero to stop at, and "copies zero" only when the top digit is 0.
  for (let a = 200; a < 1000; a++) for (let b = 100; b < a; b += 7) {
    const [, t] = R.digits(a), [o] = R.digits(a);
    if (t !== 0) assert.equal(R.byId("stop").apply(a, b), a - b, `${a}-${b}`);
    if (t !== 0 && o !== 0) assert.equal(R.byId("zeroCopies").apply(a, b), a - b, `${a}-${b}`);
  }
  assert.equal(R.byId("stop").apply(504, 237), 367);     // right is 267: the hundred was never made smaller
});

test("questions are fair: 3 digits, and no rule ever goes below zero", () => {
  const random = E.dice(1);
  for (let i = 0; i < 5000; i++) {
    const q = E.question(random);
    assert.ok(q.a >= 300 && q.a <= 999 && q.b >= 100 && q.b < q.a);
    for (const x of Object.values(E.answers(q))) assert.ok(Number.isInteger(x) && x >= 0);
  }
});

test("the guess is sealed before the answer and cannot change", () => {
  "use strict";
  const random = E.dice(5);
  let s = E.start();
  for (let i = 0; i < 5; i++) { const q = E.nextQuestion(s, random); s = E.add(s, q, R.byId("flip").apply(q.a, q.b)); }
  const v = E.verdict(s);
  assert.equal(v.kind, "rule"); assert.equal(v.rule.id, "flip");
  const sealed = E.seal(s, "flip", random), copy = JSON.stringify(sealed);
  assert.throws(() => { sealed.guess = 1; }, TypeError);
  assert.throws(() => { sealed.question.a = 1; }, TypeError);
  E.add(s, sealed.question, 999);
  assert.equal(JSON.stringify(sealed), copy);
  assert.notEqual(sealed.guess, sealed.question.a - sealed.question.b);    // it predicts a mistake, not the right answer
});

test("it does not name a rule without proof", () => {
  const random = E.dice(9), play = (f) => { let s = E.start(); for (let i = 0; i < 5; i++) { const q = E.nextQuestion(s, random); s = E.add(s, q, f(q, i)); } return E.verdict(s); };
  assert.equal(play((q) => q.a - q.b).kind, "allRight");
  assert.equal(play((q, i) => q.a - q.b + (i === 2 ? 1 : 0)).kind, "slip");
  assert.equal(play(() => null).kind, "unclear");
  assert.equal(play((q, i) => 111 + 97 * i).kind, "unclear");
});

test("every rule has its own lesson, and the lesson shows that mistake", () => {
  for (const r of R.RULES) {
    assert.equal(r.teach.length, 3);
    assert.notEqual(r.apply(r.lesson.a, r.lesson.b), r.lesson.a - r.lesson.b, r.id);
    for (const words of [r.say, r.lesson.first, r.lesson.last]) assert.ok(words.split(" ").length <= 15, words);
  }
});

test("it never blames the student", () => {
  const words = file("js/app.js") + file("index.html") + JSON.stringify(R.RULES);
  assert.doesNotMatch(words.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ""), /\b(wrong|bad|failed|stupid|misconception|algorithm|diagnosis)\b/i);
});

test("the teacher worksheet tells all 8 rules apart", () => {
  const W = require("../js/worksheet.js");
  for (const r of R.RULES) assert.equal(W.check(W.QUESTIONS.map(([a, b]) => r.apply(a, b))).rule?.id, r.id, r.id);
  assert.equal(W.check(W.QUESTIONS.map(([a, b]) => a - b)).kind, "allRight");
});

test("the results table in the README is what the simulation gives", () => {
  const rows = sim.table();
  assert.ok(file("README.md").includes(rows));
  for (const x of rows.match(/[\d.]+%/g)) assert.ok(file("about.html").includes(x), x + " is missing on the \"Does it work?\" page");
});
