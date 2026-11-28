# The Chamber: the claims, registered before any mind was examined

This file and `src/claims.mjs` were committed before any AI model was asked a single question of the first sitting.
The verdicts are worked out by `src/claims.mjs` from the recorded sitting (`data/run.json`), and the bars in that file
are the bars below, word for word. A claim that fails stays on the page, failed, in red. No bar is moved after a
sitting. A claim with too few cases to rule on stays "not ruled on": it is never counted as passed.

## What it is

The Chamber is the second build of the Ministry of Minds. Its law is the Constitution
([ministry-constitution](https://github.com/sjgant80-hub/ministry-constitution)), copied into `vendor/constitution/`
byte for byte. Every answer here is read by the law's own rule.

The rule (`src/chamber.mjs`), in four lines:

1. **Answer apart.** Each mind answers the question on its own. No mind sees another's answer.
2. **Count houses, not heads.** A house is every mind made from the same weights. Minds of one house saying the same
   thing are one voice.
3. **Bond what two houses give.** An answer is kept (bonded) only when more houses give it than any other answer,
   and at least two do.
4. **Flag or let go the rest.** Different answers with none bonded: the question is flagged (split). One answer that
   only one house gave: it dissolves, however sure its author. No answer at all: silence. In all three the chamber
   says it cannot tell.

## The first sitting

- **The questions.** The 600 exam questions of the Constitution's first trial, dealt by rule from a public fact set
  (Hernandez et al., the `relations` set, MIT licence), with the answer on file for each.
- **The witnesses.** Every model that sits that trial: five local models on one laptop. Each answers every question
  plainly and alone ("Complete the sentence"), with no word about portfolios or about the others. Those answers are
  collected once, by the Constitution's trial, and used here unchanged. Nothing more is asked of any model.
- **The houses.** Fixed in `bench/houses.mjs` before any answer exists: `llama3.2-1b` and its two fine-tunes
  (`triage-1b`, `review-1b`) are one house, because they are made from the same weights; `qwen2.5-7b` is a house;
  `qwen2.5-14b` is a house.
- **No seats.** No model holds a seat: a seat needs the sovereign's own grant. Every model that sat is heard as a
  witness. A witness has no authority; the rule decides.

## The claims

**H1 · Agreement earns trust.** Answers that two houses gave apart are right at least 5 points more often than the answers of the best single mind.

**H2 · The flag marks the doubt.** The best single mind is right at least 20 points less often on the questions the chamber did not bond than on the ones it bonded.

**H3 · Fewer wrong answers given.** The chamber gives fewer than half as many wrong answers as the best single mind.

**H4 · It reaches what one mind cannot.** With the best single mind as the fallback when nothing bonds, the bench is right on at least 1 point more of all questions than that mind alone.

**H5 · Kin count once.** Answers agreed only by minds of one house are right at least 10 points less often than answers two houses agreed on.

How each is counted:

- **Right, wrong, declined.** By the Constitution's rule (`read`): the first word of the first line against the
  first word of the answer on file. An empty answer is a wrong answer.
- **The best single mind.** The mind with the most right answers in this same sitting; of equals, the first by name.
  It is picked with the answers in view, which favours the single mind: the chamber is held against the strongest
  one there turned out to be.
- **H1.** Bonded answers right, of all bonded; against the best mind's right, of the questions it answered (right
  plus wrong). At least 50 in each, or it is not ruled on.
- **H2.** The best mind's right answers among the bonded questions, of all bonded; against its right answers among
  the rest, of all the rest. At least 50 in each group.
- **H3.** Wrong bonded answers, twice over, must still be fewer than the best mind's wrong answers. At least 100
  questions.
- **H4.** Questions the best mind did not get right and the chamber bonded right, less the questions it had right
  and the chamber bonded wrong. That gain must be at least 1 in every 100 questions. At least 100 questions.
- **H5.** A kin case is a question where one answer has more minds than any other, at least two, and all of them
  are in one house. Its answer is right or not. At least 20 kin cases and 50 bonded, or it is not ruled on.
- Every comparison is made in whole numbers, so there is no rounding at a bar.

## What is not claimed

- **Not truth by vote.** Two houses can share a mistake, most of all when they learned from the same texts.
- **Not cross-examination.** The spec for the Chamber asks that a split be interrogated, not only flagged. This
  build is the first reading only: independent answers, and the bond. The second round is not built.
- **Not strangers.** Two of the three houses are from one maker. They do not share weights, and they are not
  independent in the way models from different makers would be. A wider bench is a harder test and is not this one.
- **Not seated ministers.** No model is admitted here. Admission is the Constitution's, and the sovereign's.
- **Not long answers.** One-word facts, read by their first word.
- **One sitting.** It says nothing about other questions or other minds.
