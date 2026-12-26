// Tests the detective on computer-made students.   node tools/simulate.js
const R = require("../js/rules.js"), E = require("../js/engine.js");
const N = 1000, pct = (x, n) => (n ? (100 * x / n).toFixed(1) + "%" : "-");

// A careless slip: one digit is off by one.
function slip(answer, random) {
  const place = [1, 10, 100][Math.floor(random() * 3)], digit = Math.floor(answer / place) % 10;
  return answer + place * (digit === 9 || (digit > 0 && random() < 0.5) ? -1 : 1);
}
function meet(student, random) {
  let s = E.start();
  const ask = (n) => { for (let i = 0; i < n; i++) { const q = E.nextQuestion(s, random); s = E.add(s, q, student(q, random)); } };
  ask(E.FIRST);
  let v = E.verdict(s);
  if (v.kind === "unclear") { ask(E.EXTRA); v = E.verdict(s); }
  if (v.kind !== "rule") return { v };
  const sealed = E.seal(s, v.rule.id, random);
  return { v, hit: student(sealed.question, random) === sealed.guess };
}
const isMix = (who) => who.startsWith("Mix");
function run() {
  const rows = [], random = E.dice(2026);
  for (const careless of [0, 0.1, 0.2]) {
    let named = 0, correct = 0, hits = 0;
    for (const rule of R.RULES) for (let i = 0; i < N; i++) {
      const out = meet((q, r) => { const x = rule.apply(q.a, q.b); return r() < careless ? slip(x, r) : x; }, random);
      if (out.v.kind === "rule") { named++; correct += out.v.rule === rule; hits += out.hit; }
    }
    rows.push({ who: `Follow one rule, ${careless * 100}% careless slips`, students: N * 8, named: pct(named, N * 8), correct: pct(correct, named), hits: pct(hits, named) });
  }
  const others = {
    "Write random numbers": (q, r) => 100 + Math.floor(r() * 900),
    "Know how, 20% careless slips": (q, r) => (r() < 0.2 ? slip(q.a - q.b, r) : q.a - q.b),
    "Mix two rules at random": null,
  };
  for (const who in others) {
    let named = 0, correct = 0;
    for (let i = 0; i < N; i++) {
      let f = others[who], two = [];
      if (!f) { const x = R.RULES[Math.floor(random() * 8)], y = R.RULES[Math.floor(random() * 8)]; two = [x, y]; f = x === y ? others["Write random numbers"] : (q, r) => (r() < 0.5 ? x : y).apply(q.a, q.b); }
      const { v } = meet(f, random);
      if (v.kind === "rule") { named++; correct += two.includes(v.rule); }
    }
    rows.push({ who, students: N, named: pct(named, N), correct: isMix(who) ? pct(correct, named) + " (one of the two)" : "-", hits: "-" });
  }
  return rows;
}
const table = () => ["| Computer-made students | How many | We named a rule | It was the right rule | Our sealed guess was right |", "|---|---|---|---|---|",
  ...run().map((r) => `| ${r.who} | ${r.students.toLocaleString("en-GB")} | ${r.named} | ${r.correct} | ${r.hits} |`)].join("\n");
module.exports = { run, table, meet, slip };
if (require.main === module) { console.time("time"); console.log(table()); console.timeEnd("time"); }
