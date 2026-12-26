/* teacher.js - groups a class by the small mistake they share. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), W = Worksheet;
  $("sheet").innerHTML = W.QUESTIONS.map(([a, b]) => `<li>${a} − ${b}</li>`).join("");
  const el = (tag, text, look = "") => { const e = document.createElement(tag); e.textContent = text; e.className = look; return e; };

  function group(title, who, steps) {
    const box = el("div", "", "card group");
    box.append(el("h3", title), el("p", `${who.length} ${who.length === 1 ? "student" : "students"}: ${who.join(", ")}`, "who"));
    if (steps) { const list = el("ol", ""); steps.forEach((s) => list.append(el("li", s))); box.append(list); }
    return box;
  }
  function check() {
    const students = W.read($("answers").value), groups = new Map(), other = { allRight: [], slip: [], unclear: [] }, short = [];
    if (!students.length) { $("note").textContent = "Paste some answers first, or load the sample class."; return $("groups").replaceChildren(); }
    for (const s of students) {
      if (s.answers.filter(Number.isFinite).length < 5) { short.push(s.who); continue; }     // too few answers to say anything
      const v = W.check(s.answers);
      if (v.kind === "rule") groups.set(v.rule, [...(groups.get(v.rule) || []), s.who]); else other[v.kind].push(s.who);
    }
    const boxes = [...groups].sort((a, b) => b[1].length - a[1].length).map(([rule, who]) => group(rule.name, who, rule.teach));
    if (other.slip.length) boxes.push(group("One careless slip. No pattern.", other.slip));
    if (other.unclear.length) boxes.push(group("No clear pattern. Talk it through together.", other.unclear));
    if (short.length) boxes.push(group("Not enough answers yet.", short));
    if (other.allRight.length) boxes.push(group("All right. Ready for harder ones.", other.allRight));
    $("groups").replaceChildren(...boxes);
  }
  $("check").onclick = () => { $("note").textContent = ""; check(); };
  $("sample").onclick = () => {
    const plan = [["flip", 6], ["zeroCopies", 3], ["forget", 3], ["stop", 2], [null, 5]], names = "AB CD EF GH IJ KL MN OP QR ST UV WX YZ AC BD CE DF EG FH".split(" ");
    let i = 0;
    const lines = plan.flatMap(([id, n]) => Array.from({ length: n }, () => `${names[i++]}: ${W.QUESTIONS.map(([a, b]) => (id ? Rules.byId(id).apply(a, b) : a - b)).join(", ")}`));
    $("answers").value = [...lines, "GI: 376, 274, 315, 366, 514, 545", "HJ: 120, 55, 700, 32, 9, 41"].join("\n");
    check();
    $("note").textContent = "This sample class is made up. They are not real students.";
  };
})();
