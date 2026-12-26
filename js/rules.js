/*
  rules.js - the 8 small mistakes. Each rule is a function: give it two numbers, and it gives back
  the answer a student gets when they follow that rule every time.
*/
(function (root) {
  "use strict";
  const digits = (n) => [n % 10, Math.floor(n / 10) % 10, Math.floor(n / 100)];      // ones, tens, hundreds
  const number = (d) => d[0] + 10 * d[1] + 100 * d[2];
  const byColumn = (a, b, f) => { const B = digits(b); return number(digits(a).map((x, i) => f(x, B[i]))); };

  // Column subtraction as taught in school, with a switch for each mistake that happens while borrowing.
  function columns(a, b, { zero = null, stopAtZero = false, always = false } = {}) {
    const start = digits(a), A = digits(a), B = digits(b), out = [];
    for (let i = 0; i < 3; i++) {
      if (zero && start[i] === 0 && A[i] === 0 && B[i] > 0) { out.push(zero === "n" ? B[i] : 0); continue; }
      if (i < 2 && (A[i] < B[i] || always)) {
        A[i] += 10;
        let j = i + 1;
        while (j < 2 && A[j] === 0) { A[j] = 9; if (stopAtZero) break; j++; }    // borrow across a zero
        if (!(stopAtZero && A[j] === 9 && start[j] === 0)) A[j] -= 1;
      }
      out.push((A[i] - B[i] + 10) % 10);
    }
    return number(out);
  }

  const RULES = [
    { id: "flip", name: "Small from big", say: "You always take the small number from the big one.",
      apply: (a, b) => byColumn(a, b, (x, y) => Math.abs(x - y)),
      lesson: { a: 352, b: 127, first: "The top number is what you have.", last: "Always take from the top number." },
      teach: ["Ask: \"What do we have? What do we take?\"", "Build the top number only, with blocks.", "If there aren't enough ones, break a ten."] },
    { id: "forget", name: "Forgets the borrowed ten", say: "You borrow a ten, but forget it is gone.",
      apply: (a, b) => byColumn(a, b, (x, y) => (x - y + 10) % 10),
      lesson: { a: 352, b: 127, first: "Watch the tens when you break one.", last: "Broke a ten? Make the tens one less." },
      teach: ["Break a ten with blocks and count the tens again.", "Cross out the old digit straight away.", "Say it out loud: \"One ten is gone.\""] },
    { id: "zero", name: "Writes 0 when it can't", say: "When the top digit is too small, you write 0.",
      apply: (a, b) => byColumn(a, b, (x, y) => Math.max(0, x - y)),
      lesson: { a: 352, b: 127, first: "Not enough? You can always get more.", last: "Not enough ones? Break a ten." },
      teach: ["Show 2 cubes and ask for 7. Is the answer really 0?", "Break a ten to get 10 more cubes.", "Now take 7 away and count what is left."] },
    { id: "zeroCopies", name: "Zero take away copies", say: "When the top digit is 0, you copy the bottom one.",
      apply: (a, b) => columns(a, b, { zero: "n" }),
      lesson: { a: 340, b: 125, first: "Zero ones means you have no cubes.", last: "Nothing there? Break a ten first." },
      teach: ["Show an empty ones column. Can we take 5?", "Break a ten to fill it with 10 cubes.", "Take 5 away and count what is left."] },
    { id: "zeroStays", name: "Zero stays zero", say: "When the top digit is 0, you write 0.",
      apply: (a, b) => columns(a, b, { zero: "0" }),
      lesson: { a: 340, b: 125, first: "Zero ones just means you need more.", last: "Zero is not stuck. Break a ten." },
      teach: ["Show an empty ones column. We still have to take 5.", "Break a ten to fill it with 10 cubes.", "Take 5 away and count what is left."] },
    { id: "stop", name: "Stops at a zero", say: "You borrow from a 0, but stop too early.",
      apply: (a, b) => columns(a, b, { stopAtZero: true }),
      lesson: { a: 304, b: 127, first: "No tens to break? Start with a hundred.", last: "Zero in the way? Break a hundred first." },
      teach: ["Build 304. There are no tens to break.", "Break a hundred into 10 tens.", "Then break one ten. Now 9 tens are left."] },
    { id: "always", name: "Always borrows", say: "You borrow even when you don't need to.",
      apply: (a, b) => columns(a, b, { always: true }),
      lesson: { a: 368, b: 125, first: "First ask: do I already have enough?", last: "Enough already? Then don't borrow." },
      teach: ["Before each column ask: \"Do we have enough?\"", "If yes, take away. Nothing to break.", "Mix sums that need borrowing with sums that don't."] },
    { id: "add", name: "Adds instead", say: "You add the numbers instead of taking away.",
      apply: (a, b) => a + b,
      lesson: { a: 365, b: 142, first: "The minus sign means take away.", last: "Minus? You should end with less." },
      teach: ["Circle the minus sign before starting.", "Take blocks away and watch the pile get smaller.", "Check: is the answer smaller than the top number?"] },
  ];
  const right = (a, b) => a - b;

  const api = { RULES, right, digits, byId: (id) => RULES.find((r) => r.id === id) };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Rules = api;
})(typeof self !== "undefined" ? self : this);
