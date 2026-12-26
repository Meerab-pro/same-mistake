// worksheet.js - the 6 questions on the teacher page. A test checks that they tell all 8 rules apart.
(function (root) {
  "use strict";
  const node = typeof module !== "undefined" && module.exports, R = node ? require("./rules.js") : root.Rules, E = node ? require("./engine.js") : root.Engine;
  const QUESTIONS = [[503, 127], [542, 268], [730, 415], [604, 238], [840, 326], [952, 417]];
  function check(answers) {
    let s = E.start();
    QUESTIONS.forEach(([a, b], i) => { s = E.add(s, { a, b }, Number.isFinite(answers[i]) ? answers[i] : null); });
    return E.verdict(s);
  }
  // "AB: 424, 326" -> { who: "AB", answers: [424, 326] }. Empty or odd answers are skipped, not guessed.
  function read(text) {
    return text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
      const [who, rest = ""] = l.includes(":") ? [l.slice(0, l.indexOf(":")), l.slice(l.indexOf(":") + 1)] : ["?", l];
      return { who: who.trim().slice(0, 12), answers: rest.split(/[,;\t]|\s+(?=\S)/).map((x) => x.trim()).filter((x) => x !== "").map((x) => (/^\d{1,4}$/.test(x) ? Number(x) : NaN)) };
    });
  }
  const api = { QUESTIONS, check, read, R };
  if (node) module.exports = api; else root.Worksheet = api;
})(typeof self !== "undefined" ? self : this);
