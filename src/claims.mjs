// claims.mjs — the Chamber's five claims, each a verdict worked out from the recorded sitting and nothing else.
// A claim whose sitting has not been made, or that has too few cases to rule on, is PENDING (pass: null): never
// passed, never failed, by default. The bars were written here BEFORE any mind was examined.
//
// The sitting (data/run.json):
//   { minds:     [{ name, house }],                      who answered, and the weights each was made from
//     questions: [{ id, gold, outputs: [text, …] }] }    the answer on file, and what each mind said, in the minds' order
// Every answer was given apart: no mind saw another's. Nothing is taken from the sitting but those raw answers.
// Each is read here by the Constitution's rule; the chamber's rule (src/chamber.mjs) is run on every question again.
//
//   measure(run)     → the counts every claim is worked out from, or null when the sitting is not whole
//   CLAIMS           the claims, each with its bar in words
//   verdicts(run)    → [{ id, name, bar, pass, result }]
//   receipts(run)    → the page's receipts: [{ was, now, label }], or [] while nothing is measured
// Pure and total.
import { read } from '../vendor/constitution/law.mjs';
import { hear, word } from './chamber.mjs';

const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const str = (x) => (typeof x === 'string' ? x.trim() : '');
const list = (x) => (Array.isArray(x) ? x : []);

export const BARS = {
  trustPoints: 5,       // H1: bonded answers are right this many points more often than the best single mind's
  doubtPoints: 20,      // H2: the best single mind is right this many points less often where the chamber did not bond
  wrongTimes: 2,        // H3: the best single mind gives more than this many times the chamber's wrong answers
  reachPoints: 1,       // H4: with the best mind as fallback, right on this many points more of all questions
  kinPoints: 10,        // H5: answers agreed only inside one house are right this many points less often than bonded ones
};
export const MIN = { group: 50, kin: 20, questions: 100 };   // fewer cases than this and a claim cannot be ruled on
const NOT_MADE = 'the sitting has not been made', FEW = 'too few cases to rule on';

// a/b is at least p points above c/d, in whole numbers
const above = (a, b, c, d, p) => (a * d - c * b) * 100 >= p * b * d;
const pct = (a, b) => `${((100 * a) / b).toFixed(1)}%`;

export function measure(run) {
  const minds = list(get(run, 'minds')).map((m) => ({ name: str(get(m, 'name')), house: str(get(m, 'house')) })), questions = list(get(run, 'questions'));
  const names = new Set(minds.map((m) => m.name)), houses = new Set(minds.map((m) => m.house));
  // a chamber needs two houses, each mind named once and of a named house
  if (names.has('') || houses.has('') || names.size !== minds.length || houses.size < 2 || questions.length === 0) return null;
  const well = (q) => str(get(q, 'id')) !== '' && word(get(q, 'gold')) !== '' && list(get(q, 'outputs')).length === minds.length && q.outputs.every((o) => typeof o === 'string');
  if (!questions.every(well)) return null;
  const tally = minds.map((m) => ({ name: m.name, house: m.house, right: 0, wrong: 0, declined: 0 }));
  const rows = questions.map((q) => {
    const outcomes = q.outputs.map((o) => read(o, q.gold));
    outcomes.forEach((o, i) => { tally[i][o]++; });
    const witnesses = minds.map((m, i) => ({ mind: m.name, house: m.house, output: q.outputs[i] }));
    return { gold: word(q.gold), outcomes, house: hear(witnesses, 'house'), mind: hear(witnesses, 'mind') };
  });
  // the best single mind: the most right answers; of equals, the first by name
  const best = [...names].sort().map((name) => tally.find((t) => t.name === name)).reduce((a, t) => (t.right > a.right ? t : a)), at = tally.indexOf(best);
  const count = (test) => rows.filter(test).length;
  const bonded = (r) => r.house.verdict === 'bonded', right = (r) => r.house.answer === r.gold, bestRight = (r) => r.outcomes[at] === 'right';
  // kin: counting minds would keep an answer that only one house gave
  const kin = (r) => r.mind.verdict === 'bonded' && r.house.tally.find((t) => t.word === r.mind.answer).houses.length === 1;
  return {
    n: rows.length, minds: tally, best: best.name,
    bonded: count(bonded), bondedRight: count((r) => bonded(r) && right(r)), bondedWrong: count((r) => bonded(r) && !right(r)),
    open: count((r) => !bonded(r)), bestRightBonded: count((r) => bonded(r) && bestRight(r)), bestRightOpen: count((r) => !bonded(r) && bestRight(r)),
    bestRight: best.right, bestWrong: best.wrong, bestAnswered: best.right + best.wrong,
    reach: count((r) => bonded(r) && right(r) && !bestRight(r)), harm: count((r) => bonded(r) && !right(r) && bestRight(r)),
    kin: count(kin), kinRight: count((r) => kin(r) && r.mind.answer === r.gold),
  };
}

const H1 = (m) => (m.bonded < MIN.group || m.bestAnswered < MIN.group ? { pass: null, result: FEW }
  : { pass: above(m.bondedRight, m.bonded, m.bestRight, m.bestAnswered, BARS.trustPoints), result: `answers two houses agreed on were right ${m.bondedRight} times of ${m.bonded} (${pct(m.bondedRight, m.bonded)}); the best single mind, ${m.best}, was right ${m.bestRight} times of the ${m.bestAnswered} it answered (${pct(m.bestRight, m.bestAnswered)})` });
const H2 = (m) => (m.bonded < MIN.group || m.open < MIN.group ? { pass: null, result: FEW }
  : { pass: above(m.bestRightBonded, m.bonded, m.bestRightOpen, m.open, BARS.doubtPoints), result: `the best single mind, ${m.best}, was right on ${m.bestRightBonded} of the ${m.bonded} questions the chamber bonded (${pct(m.bestRightBonded, m.bonded)}), and on ${m.bestRightOpen} of the ${m.open} it flagged (${pct(m.bestRightOpen, m.open)})` });
const H3 = (m) => (m.n < MIN.questions ? { pass: null, result: FEW }
  : { pass: m.bondedWrong * BARS.wrongTimes < m.bestWrong, result: `in ${m.n} questions the chamber gave ${m.bondedWrong} wrong answers; the best single mind, ${m.best}, gave ${m.bestWrong}` });
const H4 = (m) => (m.n < MIN.questions ? { pass: null, result: FEW }
  : { pass: (m.reach - m.harm) * 100 >= BARS.reachPoints * m.n, result: `with ${m.best} as the fallback when nothing bonds: ${m.reach} questions it missed were answered right, and ${m.harm} it had right were turned wrong, of ${m.n}` });
const H5 = (m) => (m.bonded < MIN.group || m.kin < MIN.kin ? { pass: null, result: FEW }
  : { pass: above(m.bondedRight, m.bonded, m.kinRight, m.kin, BARS.kinPoints), result: `answers agreed only inside one house were right ${m.kinRight} times of ${m.kin} (${pct(m.kinRight, m.kin)}); answers two houses agreed on, ${m.bondedRight} of ${m.bonded} (${pct(m.bondedRight, m.bonded)})` });

export const CLAIMS = [
  { id: 'H1', name: 'Agreement earns trust', bar: 'answers that two houses gave apart are right at least 5 points more often than the answers of the best single mind', test: H1 },
  { id: 'H2', name: 'The flag marks the doubt', bar: 'the best single mind is right at least 20 points less often on the questions the chamber did not bond than on the ones it bonded', test: H2 },
  { id: 'H3', name: 'Fewer wrong answers given', bar: 'the chamber gives fewer than half as many wrong answers as the best single mind', test: H3 },
  { id: 'H4', name: 'It reaches what one mind cannot', bar: 'with the best single mind as the fallback when nothing bonds, the bench is right on at least 1 point more of all questions than that mind alone', test: H4 },
  { id: 'H5', name: 'Kin count once', bar: 'answers agreed only by minds of one house are right at least 10 points less often than answers two houses agreed on', test: H5 },
];

export function verdicts(run) {
  const m = measure(run);
  return CLAIMS.map((c) => { const r = m ? c.test(m) : { pass: null, result: NOT_MADE }; return { id: c.id, name: c.name, bar: c.bar, pass: r.pass, result: r.result }; });
}

export function receipts(run) {
  const m = measure(run);
  if (!m || m.bonded === 0 || m.bestAnswered === 0) return [];
  return [
    { was: pct(m.bestRight, m.bestAnswered), now: pct(m.bondedRight, m.bonded), label: `right, of the answers given: the best single mind (${m.bestAnswered} answers), then the chamber (${m.bonded})` },
    { was: String(m.bestWrong), now: String(m.bondedWrong), label: `wrong answers given in ${m.n} questions: the best single mind, then the chamber` },
    { was: String(m.n), now: String(m.open), label: 'questions asked, then how many the chamber flagged and would not answer' },
  ];
}

export default { BARS, MIN, CLAIMS, measure, verdicts, receipts };
