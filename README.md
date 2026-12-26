# Same Mistake

**It's not you. It's one small mistake.** An app that finds the hidden rule behind a student's subtraction slips, guesses their next answer before they type it, and then helps them fix it with blocks.

**Live website:** https://meerab-pro.github.io/same-mistake/

## The problem

A student gets five questions wrong and thinks "I'm bad at maths". Often it is one small rule, used again and again, like "always take the small number from the big one". A mark shows that an answer is wrong. It doesn't show why.

It is for students aged about 8 to 12, and for their teachers.

## How to use it

1. Press **Start** and answer 5 questions.
2. The app seals its guess in an envelope. Answer one more question, and the envelope opens.
3. See your one small mistake, and fix it with blocks you can break apart.

In a hurry? Press **See how it works** and watch Sam, a sample student. Good at maths? Finish once, then press **Can you fool me?** Teachers can open **For teachers** and paste a class's answers.

Everything runs in the browser. To run it yourself, download the project and open `index.html`.

## How it works

- **`js/rules.js`** has the 8 mistakes. Each one is a small function that gives the answer a student with that habit would write.
- **`js/engine.js`** keeps a score for every rule. After each answer, the rules that match it become more likely. One odd answer never decides it. It asks the question that separates the remaining rules best.
- It names a rule only when it is at least 90% sure **and** at least 2 answers match. If not, it asks 3 more questions, and then says it can't see a clear pattern.
- **The sealed guess** is made and frozen before the question appears. A test checks that it can't change.

## Test results

These are computer-made students, **not real children**. Run them with `node tools/simulate.js`.

| Computer-made students | How many | We named a rule | It was the right rule | Our sealed guess was right |
|---|---|---|---|---|
| Follow one rule, 0% careless slips | 8,000 | 100.0% | 100.0% | 100.0% |
| Follow one rule, 10% careless slips | 8,000 | 100.0% | 100.0% | 89.9% |
| Follow one rule, 20% careless slips | 8,000 | 99.1% | 100.0% | 80.2% |
| Write random numbers | 1,000 | 0.0% | - | - |
| Know how, 20% careless slips | 1,000 | 0.6% | - | - |
| Mix two rules at random | 1,000 | 87.5% | 100.0% (one of the two) | - |

With careless slips the sealed guess misses more often, because a slip is luck and not a rule. For students who mix two rules, the app usually names one of them and can miss the other.

Run all the tests with `node --test tests/` (needs [Node.js](https://nodejs.org)). One test checks that this table is what the code really gives.

**Real people:** not tested yet. Notes go in `real-test.md`.

## Limits

- Only subtraction with 3-digit numbers, and only 8 mistakes. Researchers have found many more.
- Not tested with a real class.
- The questions are chosen to catch mistakes, so "Before" and "Now" are not a fair school score.
- It is a helper, not a school test.

## Source

Brown, J. S., and Burton, R. R. (1978). Diagnostic models for procedural bugs in basic mathematical skills. *Cognitive Science, 2*(2), 155–192. https://doi.org/10.1207/s15516709cog0202_4 (We read the publication record and summaries, not the full paper.)

Finding hidden rules is their idea, not ours. We add the sealed guess, and a short lesson made for that exact mistake.

## How AI helped

AI (Claude Code by Anthropic) suggested this idea and the 8 rules, and wrote the code, design, tests and first draft of this file. The student chose the idea and asked for the Apple style.
