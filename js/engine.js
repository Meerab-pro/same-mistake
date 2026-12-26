/*
  engine.js - the detective. It keeps a score for every rule, asks the question that tells the rules
  apart best, and only names a rule when it is at least 90% sure.
*/
(function (root) {
  "use strict";
  const R = typeof module !== "undefined" && module.exports ? require("./rules.js") : root.Rules;
  const HIT = 0.86, MISS = 0.012, ANY = 0.06;   // chance of an answer: from its own rule, from another rule by a slip, from no rule at all
  const SURE = 0.9, PROOF = 2, FIRST = 5, EXTRA = 3, MOST = 13;

  // Random numbers we can repeat, so the tests always give the same result.
  function dice(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  const answers = (q) => { const out = { right: R.right(q.a, q.b) }; for (const r of R.RULES) out[r.id] = r.apply(q.a, q.b); return out; };

  function start() {
    const chance = { right: 1, none: 1 };
    for (const r of R.RULES) chance[r.id] = 1;
    return tidy({ chance, log: [] });
  }
  function tidy(state) {
    const sum = Object.values(state.chance).reduce((n, x) => n + x, 0);
    for (const k in state.chance) state.chance[k] /= sum;
    return state;
  }
  function add(state, q, answer) {
    const log = [...state.log, { ...q, answer }], chance = { ...state.chance };
    if (answer === null) return { chance, log };           // "I don't know" tells us nothing about the rule
    const would = answers(q);
    for (const k in chance) chance[k] *= k === "none" ? ANY : would[k] === answer ? HIT : MISS;
    return tidy({ chance, log });
  }

  function question(random) {
    const pick = (lo, hi) => lo + Math.floor(random() * (hi - lo + 1));
    for (;;) {
      const top = pick(3, 9), q = { a: 100 * top + 10 * pick(0, 9) + pick(0, 9), b: 100 * pick(1, top - 2) + 10 * pick(1, 9) + pick(1, 9) };
      if (q.a % 10 !== q.b % 10) return q;                 // the hundreds always have room, so no rule goes below zero
    }
  }
  const best = (state) => R.RULES.map((r) => r.id).sort((x, y) => state.chance[y] - state.chance[x])[0];

  // Ask the question where the rules that are still possible give the most different answers.
  function nextQuestion(state, random = Math.random) {
    const top = best(state), close = state.chance[top] > 0.5;
    let pick = null, low = Infinity;
    for (let i = 0; i < 90; i++) {
      const q = question(random), would = answers(q), groups = new Map();
      if (state.log.some((l) => l.a === q.a || l.b === q.b)) continue;
      if (close && would[top] === would.right) continue;   // we have a suspect, so ask something where it shows
      for (const k in would) groups.set(would[k], (groups.get(would[k]) || 0) + state.chance[k] + 0.001);
      let mixed = 0;
      for (const v of groups.values()) mixed += v * v;
      if (mixed < low) { low = mixed; pick = q; }
    }
    return pick || question(random);
  }

  function verdict(state) {
    const done = state.log.filter((l) => l.answer !== null), top = best(state), rule = R.byId(top);
    const off = done.filter((l) => l.answer !== R.right(l.a, l.b)), proof = off.filter((l) => l.answer === rule.apply(l.a, l.b));
    const base = { off: off.length, good: done.length - off.length, asked: state.log.length };
    if (state.chance[top] >= SURE && proof.length >= PROOF) return { kind: "rule", rule, proof, ...base };
    if (done.length >= FIRST && !off.length) return { kind: "allRight", ...base };
    if (state.chance.right >= SURE) return { kind: "slip", ...base };
    return { kind: "unclear", ...base };
  }

  // A question where this rule gives an answer that no other rule gives.
  function tellTale(ruleId, used, random = Math.random) {
    let spare = null;
    for (let i = 0; i < 600; i++) {
      const q = question(random), would = answers(q), mine = would[ruleId];
      if (mine === would.right || used.some((l) => l.a === q.a || l.b === q.b)) continue;
      spare = spare || q;
      if (Object.keys(would).every((k) => k === ruleId || would[k] !== mine)) return q;
    }
    return spare;
  }

  // The sealed guess. It is frozen, so it cannot change after the student starts typing.
  function seal(state, ruleId, random = Math.random) {
    const q = tellTale(ruleId, state.log, random);
    return Object.freeze({ question: Object.freeze({ a: q.a, b: q.b }), rule: ruleId, guess: R.byId(ruleId).apply(q.a, q.b) });
  }

  const api = { dice, start, add, question, nextQuestion, verdict, tellTale, seal, answers, best, FIRST, EXTRA, MOST, SURE, PROOF };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Engine = api;
})(typeof self !== "undefined" ? self : this);
