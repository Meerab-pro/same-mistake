/* app.js - the screens. The maths is in rules.js and engine.js. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), view = $("view");
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");

  // ---------- Runs: every time someone starts again, the old run simply stops ----------
  let run = 0, sam = null;                  // sam = { paused } while the sample student plays
  const never = () => new Promise(() => {});
  async function wait(ms, mine) {
    for (let left = ms; left > 0; left -= 50) {
      await new Promise((go) => setTimeout(go, Math.min(50, left)));
      if (mine !== run) return never();
      while (sam?.paused) { await new Promise((go) => setTimeout(go, 100)); if (mine !== run) return never(); }
    }
    if (mine !== run) return never();
  }

  // ---------- Drawing screens ----------
  function show(html, { part = "", name = "", back = false } = {}) {
    const next = document.createElement("section");
    next.className = "screen " + name;
    next.innerHTML = html;
    const old = view.querySelector(".screen:not(.out)");
    if (old && !calm()) {
      old.classList.add("out", back ? "right" : "left"); old.inert = true;
      next.classList.add(back ? "from-left" : "from-right");
      setTimeout(() => old.remove(), 420);
    } else if (old) old.remove();
    view.append(next);
    document.querySelectorAll("#path li").forEach((li) => li.classList.toggle("on", li.dataset.part === part));
    const title = next.querySelector("h2");
    if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
    return next;
  }
  // Wait until a button is pressed. Sam presses the first one himself.
  function press(screen, mine, samWaits = 1800) {
    return new Promise((done) => {
      screen.querySelectorAll("[data-go]").forEach((b) => { b.onclick = () => { if (mine === run) done(b.dataset.go); }; });
      if (sam) wait(samWaits, mine).then(async () => { const b = screen.querySelector("[data-go]"); if (b) { b.classList.add("pressed"); await wait(260, mine); b.click(); } });
    });
  }
  const button = (words, go = "next", look = "main") => `<button type="button" class="${look}" data-go="${go}">${words}</button>`;

  // ---------- A sum in columns, like on paper ----------
  const three = (n) => String(n).padStart(3, " ").split("");
  function sum(q, answer = "", { mark = -1, boxes = true, busy = false } = {}) {
    const cells = String(answer).padStart(4, " ").split(""), typed = String(answer).length;
    const row = (list, look) => list.map((c, i) => `<span class="${look} ${mark === 2 - i ? "mark" : ""}">${c.trim()}</span>`).join("");
    const words = `${q.a} take away ${q.b}` + (answer !== "" ? `, answer ${answer}` : "");
    return `<div class="sum" role="img" aria-label="${words}">
      <div class="line"><span></span>${row(three(q.a), "digit")}</div>
      <div class="line"><span class="minus">−</span>${row(three(q.b), "digit")}</div>
      <div class="rule"></div>
      ${boxes ? `<div class="line answer">${cells.map((c, i) => {
        const place = 3 - i, now = busy && place === typed && typed < 4;
        return i === 0 && typed < 4 && !(now && typed === 3) ? "<span></span>" : i === 0 && typed < 4 ? "<span></span>"
          : `<span class="box ${c.trim() ? "full" : ""} ${now ? "now" : ""} ${mark === place ? "mark" : ""}">${c.trim()}</span>`;
      }).join("")}</div>` : ""}
    </div>`;
  }

  const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "del", "0", "ok"];
  const pad = () => `<div class="pad">${KEYS.map((k) => `<button type="button" class="key ${k}" data-key="${k}" aria-label="${k === "del" ? "Delete" : k === "ok" ? "Done" : k}">${k === "del" ? "⌫" : k === "ok" ? "Done" : k}</button>`).join("")}</div>`;

  // Ask one question. The answer is typed from the right, like on paper.
  function ask(q, mine, { top = "", part = "ask", progress = null, samAnswer = null, speed = 1, skip = true } = {}) {
    const screen = show(`
      <div class="ask-top">${progress === null ? "" : `<div class="bar" role="img" aria-label="${Math.round(progress * 100)}% done"><i style="width:${progress * 100}%"></i></div>`}${top}</div>
      <h2 class="hide">${q.a} take away ${q.b}</h2>
      <div class="paper">${sum(q, "", { busy: true })}</div>
      ${skip ? '<button type="button" class="link dunno">I don’t know</button>' : '<span class="dunno"></span>'}
      ${pad()}`, { part, name: "ask" });
    const paper = screen.querySelector(".paper");
    let text = "";                          // the answer so far. New digits go on the left.
    return new Promise((done) => {
      let over = false;
      const finish = (answer) => { if (over || mine !== run) return; over = true; removeEventListener("keydown", keys); done(answer); };
      const draw = () => { paper.innerHTML = sum(q, text, { busy: true }); screen.querySelector(".ok").disabled = !text; };
      const key = (k) => {
        if (over) return;
        if (k === "ok") return text ? finish(Number(text)) : undefined;
        text = k === "del" ? text.slice(1) : text.length < 4 ? k + text : text;
        draw();
      };
      const keys = (e) => {
        if (mine !== run) return removeEventListener("keydown", keys);
        if (sam || e.metaKey || e.ctrlKey || e.altKey) return;
        if (/^\d$/.test(e.key)) key(e.key);
        else if (e.key === "Backspace") key("del");
        else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement && !e.target.dataset.key)) { e.preventDefault(); key("ok"); }
      };
      addEventListener("keydown", keys);
      screen.querySelectorAll(".key").forEach((b) => { b.onclick = () => { if (!sam || b.classList.contains("pressed")) key(b.dataset.key); }; });
      const dunno = screen.querySelector("button.dunno");
      if (dunno) dunno.onclick = () => { if (!sam) finish(null); };
      draw();
      if (sam) (async () => {
        await wait(650 * speed, mine);
        for (const k of [...String(samAnswer)].reverse().concat("ok")) {
          const b = screen.querySelector(`[data-key="${k}"]`);
          b.classList.add("pressed"); b.click();
          await wait(230 * speed, mine);
          b.classList.remove("pressed");
        }
      })();
    });
  }

  const envelope = (guess, { small = false, open = false } = {}) => `
    <div class="envelope ${small ? "small" : ""} ${open ? "open" : ""}" aria-hidden="true">
      <div class="back"></div><div class="letter">${open ? guess : ""}</div><div class="front"></div><div class="flap"></div><div class="seal"></div>
    </div>`;

  // ---------- 1. Start ----------
  function home(back = false) {
    run++; sam = null; $("sam").hidden = true;
    const mine = run;
    const s = show(`
      <div class="grow center">
        ${envelope("")}
        <h2 class="huge">It’s not you.<br><em>It’s one small mistake.</em></h2>
        <p class="soft">Do 5 take-away sums. We’ll find the one thing to fix.</p>
      </div>
      <div class="foot">${button("Start", "start")}${button("See how it works", "sam", "second")}<p class="tiny"><a href="about.html">Does it work?</a><a href="teacher.html">For teachers</a></p></div>`, { name: "home", back });
    press(s, mine).then((go) => (go === "sam" ? story({ asSam: true }) : story()));
  }

  // ---------- 2 to 6. The story ----------
  async function story({ asSam = false, fool = false } = {}) {
    const mine = ++run;
    sam = asSam ? { paused: false } : null;
    $("sam").hidden = !asSam; $("pause").textContent = "Pause";
    const random = asSam ? Engine.dice(11) : Math.random, habit = Rules.byId("flip");
    let state = Engine.start(), result;

    if (fool) {
      const s = show(`<h2>Pick a rule in secret.</h2><p class="soft">Don’t tap it. Just remember it. Then answer 5 questions its way.</p>${ruleCards()}
        <div class="foot">${button("I’ve picked one")}</div>`, { part: "ask", name: "cards" });
      await press(s, mine);
    }

    const questions = async (many, words) => {
      for (let i = 0; i < many; i++) {
        const q = Engine.nextQuestion(state, random);
        const answer = await ask(q, mine, { progress: i / many, samAnswer: habit.apply(q.a, q.b), speed: i < 2 ? 1 : 0.55,
          top: `<p class="count">${words || `Question ${i + 1} of ${many}`}</p>${fool ? peek() : ""}` });
        state = Engine.add(state, q, answer);
        await toast("Got it", mine, asSam && i > 1 ? 260 : 480);
      }
    };

    await questions(Engine.FIRST);
    const firstGood = Engine.verdict(state).good;
    let hit = null;
    for (;;) {
      result = Engine.verdict(state);
      if (result.kind !== "rule") {
        if (result.kind === "unclear" && state.log.length + Engine.EXTRA <= Engine.MOST) {
          const s = show(`<div class="grow center"><h2>I can’t see one clear pattern yet.</h2><p class="soft">Three more questions will help.</p></div><div class="foot">${button("Keep going")}</div>`, { part: "ask" });
          await press(s, mine);
          await questions(Engine.EXTRA);
          continue;
        }
        return noRule(result, mine);
      }

      // The sealed guess: made and frozen here, before the question is even on the screen.
      const sealed = Engine.seal(state, result.rule.id, random);
      const s = show(`<div class="grow center">${envelope("")}<h2>I’ve already guessed what you’ll write.</h2><p class="soft">My guess is sealed. Now do the next one.</p></div><div class="foot">${button("Show me the question")}</div>`, { part: "guess" });
      await press(s, mine, 2600);
      const answer = await ask(sealed.question, mine, { part: "guess", skip: false, samAnswer: sealed.guess, top: `${envelope("", { small: true })}<p class="count">My guess is in here</p>${fool ? peek() : ""}` });
      state = Engine.add(state, sealed.question, answer);
      hit = answer === sealed.guess;
      const right = Rules.right(sealed.question.a, sealed.question.b);
      const r = show(`<div class="grow center">${envelope("")}
          <div class="reveal" hidden><h2>I guessed ${sealed.guess}.<br>You wrote ${answer}.</h2>
          <p class="soft">${hit ? "You’re not just guessing. You’re following a rule." : answer === right ? "And you got it right! Let me look again." : "That one surprised me. Let me look again."}</p></div>
        </div><div class="foot" hidden>${button(hit ? "What’s my rule?" : "Two more questions")}</div>`, { part: "guess", name: "opening" });
      await wait(700, mine);
      r.querySelector(".letter").textContent = sealed.guess;
      r.querySelector(".envelope").classList.add("open");
      await wait(calm() ? 100 : 1500, mine);
      r.querySelector(".reveal").hidden = false; r.querySelector(".foot").hidden = false;
      const h = r.querySelector("h2"); h.tabIndex = -1; h.focus({ preventScroll: true });
      await press(r, mine, 2600);
      if (hit) break;
      if (state.log.length + 2 > Engine.MOST) return noRule({ ...Engine.verdict(state), kind: "unclear" }, mine);
      await questions(2);
    }

    // Your rule
    result = Engine.verdict(state);
    if (result.kind !== "rule") return noRule(result, mine);
    const rule = result.rule;
    // Show the student's clearest example: the slip as far right as possible, with no confusing zeros.
    const slipAt = (l) => { const real = Rules.digits(Rules.right(l.a, l.b)), theirs = Rules.digits(l.answer); return real.findIndex((d, i) => d !== theirs[i]); };
    const zeros = (l) => String(l.a).split("0").length - 1;
    const own = [...result.proof].sort((x, y) => slipAt(x) - slipAt(y) || zeros(x) - zeros(y))[0], column = slipAt(own);
    const y = show(`<div class="grow">
        <p class="eyebrow">${fool ? "Did I find it?" : "Found it"}</p>
        <h2>${fool ? "Your secret rule:" : asSam ? "Here’s Sam’s one small mistake." : "Here’s your one small mistake."}</h2>
        <div class="paper">${sum(own, own.answer, { mark: column })}</div>
        <p class="say">${rule.say}</p>
        <p class="soft">This one thing changed ${plural(result.proof.length, "answer")}.</p>
      </div><div class="foot">${fool ? button("Play again", "again") + button("Done", "home", "second") : button("Fix it")}</div>`, { part: "guess", name: "found" });
    const go = await press(y, mine, 3800);
    if (fool) return go === "again" ? story({ fool: true }) : home(true);

    // The fix, then 3 questions that would catch the old habit
    let good = 0;
    for (let round = 0; round < 3; round++) {
      await lesson(rule, mine, round);
      good = 0;
      const used = [...state.log];
      for (let i = 0; i < 3; i++) {
        const q = Engine.tellTale(rule.id, used, random); used.push(q);
        const answer = await ask(q, mine, { part: "fix", progress: i / 3, samAnswer: Rules.right(q.a, q.b), speed: 0.55, top: `<p class="count">Your turn: ${i + 1} of 3</p>` });
        const ok = answer === Rules.right(q.a, q.b);
        good += ok;
        await toast(ok ? "Yes!" : "Got it", mine, asSam ? 380 : 560, ok);
      }
      if (good === 3 || round === 2) break;
      const n = show(`<div class="grow center"><h2>Nearly. ${good} out of 3.</h2><p class="soft">Let’s do it once more with blocks.</p></div><div class="foot">${button("Show me the blocks")}</div>`, { part: "fix" });
      await press(n, mine);
    }
    const e = show(`<div class="grow center">
        <h2>${good === 3 ? (asSam ? "Sam fixed it." : "You fixed it.") : "You’re getting there."}</h2>
        <div class="score"><div><span>Before</span><b>${firstGood}<small> of 5</small></b></div><div class="${good === 3 ? "good" : ""}"><span>Now</span><b>${good}<small> of 3</small></b></div></div>
        <p class="say">${rule.lesson.last}</p>
        ${asSam ? '<p class="soft">Now you try.</p>' : ""}
      </div><div class="foot">${asSam ? button("My turn", "start") : button("Start again", "start")}${button("Can you fool me?", "fool", "second")}</div>`, { part: "fix", name: "end" });
    if (asSam) { sam = null; $("sam").hidden = true; }
    const last = await press(e, mine);
    story({ fool: last === "fool" });
  }

  function noRule(result, mine) {
    const words = {
      allRight: ["No mistakes to fix.", "Every answer was right. Nice work!"],
      slip: ["That looks like one slip.", `You got ${result.good} right. No pattern to fix.`],
      unclear: result.off + result.good < 3 ? ["That’s OK.", "Try again with someone who can help."] : ["I can’t see one clear pattern.", "Your slips look different each time. A teacher can help."],
    }[result.kind];
    const s = show(`<div class="grow center"><h2>${words[0]}</h2><p class="soft">${words[1]}</p></div>
      <div class="foot">${button("Can you fool me?", "fool")}${button("Start again", "start", "second")}</div>`);
    press(s, mine).then((go) => story({ fool: go === "fool" }));
  }

  // Card examples where every rule gives its own answer.
  const example = (r) => (["flip", "forget", "zero"].includes(r.id) ? { a: 542, b: 268 } : r.lesson);
  const ruleCards = () => `<ul class="rules">${Rules.RULES.map((r) => `<li><span>${r.say.replace(/^You always /, "Always ").replace(/^You /, "").replace(/^./, (c) => c.toUpperCase()).replace(/\byou write\b/, "write").replace(/\byou copy\b/, "copy")}</span><b>${example(r).a} − ${example(r).b} = ${r.apply(example(r).a, example(r).b)}</b></li>`).join("")}</ul>`;
  const peek = () => `<details class="peek"><summary>See the rules</summary>${ruleCards()}</details>`;

  async function toast(words, mine, ms, good = false) {
    if (mine !== run) return never();
    const t = document.createElement("div");
    t.className = "toast" + (good ? " good" : ""); t.textContent = words; t.setAttribute("role", "status");
    view.append(t);
    await new Promise((go) => setTimeout(go, ms)); t.remove();
    return wait(1, mine);
  }

  // ---------- 5. The blocks ----------
  async function lesson(rule, mine, round) {
    const q = rule.lesson, take = Rules.digits(q.b), have = Rules.digits(q.a), start = [...have], out = ["", "", ""];
    const NAMES = ["ones", "tens", "hundreds"], ONE = ["one", "ten", "hundred"];
    let col = 0, fresh = -1, say = q.first;
    const s = show(`<h2 class="tell"></h2><div class="work"></div><div class="blocks"></div><div class="foot"><button type="button" class="main"></button></div>`, { part: "fix", name: "lesson" });
    const tell = s.querySelector(".tell"), work = s.querySelector(".work"), blocks = s.querySelector(".blocks"), main = s.querySelector(".main");

    const piece = (i, n, live) => {
      const kind = ["cube", "stick", "flat"][i], label = `Break one ${ONE[i]}`;
      return Array.from({ length: n }, (_, k) => i > 0 && live && k === n - 1
        ? `<button type="button" class="${kind} tap" data-break="${i}" aria-label="${label}"></button>`
        : `<i class="${kind} ${fresh === i && k >= n - 10 ? "new" : ""}" style="--k:${fresh === i ? k - (n - 10) : 0}"></i>`).join("");
    };
    function draw() {
      tell.textContent = say;
      work.innerHTML = `<div class="sum mini" role="img" aria-label="${q.a} take away ${q.b}">
        <div class="line"><span></span>${[2, 1, 0].map((i) => `<span class="digit ${i === col ? "mark" : ""}">${have0[i] !== start[i] ? `<s>${start[i]}</s><em class="${have0[i] > 9 ? "two" : ""}">${have0[i]}</em>` : start[i]}</span>`).join("")}</div>
        <div class="line"><span class="minus">−</span>${[2, 1, 0].map((i) => `<span class="digit ${i === col ? "mark" : ""}">${take[i]}</span>`).join("")}</div>
        <div class="rule"></div>
        <div class="line answer"><span></span>${[2, 1, 0].map((i) => `<span class="box ${out[i] !== "" ? "full" : ""} ${i === col ? "now" : ""}">${out[i]}</span>`).join("")}</div></div>`;
      blocks.innerHTML = [2, 1, 0].map((i) => `<div class="pile ${i === col ? "now" : ""}"><div class="set">${piece(i, have[i], col < 3 && i > col)}</div><span>${NAMES[i]}</span></div>`).join("");
      main.textContent = col < 3 ? `Take ${take[col]} ${take[col] === 1 ? ONE[col] : NAMES[col]} away` : "Now you try";
      blocks.querySelectorAll("[data-break]").forEach((b) => { b.onclick = () => { if (mine === run && !busy) split(Number(b.dataset.break)); }; });
      fresh = -1;
    }
    const have0 = [...have];                 // what is written at the top of each column
    let busy = false, finish;
    const done = new Promise((go) => { finish = go; });

    async function split(i) {
      const from = i;
      if (have[col] >= take[col]) { say = `You have ${have[col]} ${have[col] === 1 ? ONE[col] : NAMES[col]}. That is enough.`; return draw(); }
      if (from > col + 1 && have[col + 1] > 0) { say = `Break a ${ONE[col + 1]} first. It is closer.`; return draw(); }
      busy = true;
      const b = blocks.querySelector(`[data-break="${from}"]`); b?.classList.add("break");
      await wait(calm() ? 20 : 380, mine);
      have[from]--; have[from - 1] += 10; have0[from] = have[from]; have0[from - 1] = have[from - 1];
      fresh = from - 1;
      say = `One ${ONE[from]} became 10 ${NAMES[from - 1]}. Now ${have[from]} ${have[from] === 1 ? ONE[from] : NAMES[from]} ${have[from] === 1 ? "is" : "are"} left.`;
      busy = false;
      draw();
    }
    async function takeAway() {
      if (busy || mine !== run) return;
      if (col === 3) return finish();
      if (have[col] < take[col]) {
        const source = have[col + 1] > 0 ? ONE[col + 1] : ONE[col + 2];
        say = have[col] === 0 ? `No ${NAMES[col]} here. Tap a ${source} to break it.` : `Only ${have[col]} here. Tap a ${source} to break it.`;
        draw();
        blocks.querySelector(have[col + 1] > 0 ? `[data-break="${col + 1}"]` : `[data-break="${col + 2}"]`)?.classList.add("hintme");
        return;
      }
      busy = true;
      [...blocks.querySelectorAll(".pile")][2 - col].querySelectorAll(".set > *").forEach((x, k) => { if (k < take[col]) { x.classList.add("gone"); x.style.setProperty("--k", k); } });
      await wait(calm() ? 20 : 620, mine);
      have[col] -= take[col]; out[col] = have[col];
      col++;
      while (col < 3 && take[col] === 0) { out[col] = have[col]; col++; }
      say = col < 3 ? `${out[col - 1]} left. Next, the ${NAMES[col]}.` : `${q.last}`;
      busy = false;
      draw();
    }
    main.onclick = () => { if (!sam || main.classList.contains("pressed")) takeAway(); };
    if (round) say = "Let’s go slowly this time. " + q.first;
    draw();

    if (sam) (async () => {
      await wait(1500, mine);
      const tapMain = async () => { main.classList.add("pressed"); main.click(); await wait(300, mine); main.classList.remove("pressed"); };
      while (col < 3) {
        if (have[col] < take[col]) {
          await tapMain(); await wait(1200, mine);
          const b = blocks.querySelector(have[col + 1] > 0 ? `[data-break="${col + 1}"]` : `[data-break="${col + 2}"]`);
          b.click(); await wait(2200, mine);
        }
        await tapMain(); await wait(1000, mine);
      }
      await wait(1500, mine); await tapMain();
    })();
    return done;
  }

  $("pause").onclick = () => { if (!sam) return; sam.paused = !sam.paused; $("pause").textContent = sam.paused ? "Play" : "Pause"; };
  $("skip").onclick = () => home(true);
  document.querySelector(".hero .name").onclick = () => home(true);
  view.replaceChildren();                  // swap the plain start screen for the real one
  home();
})();
