import { test } from 'node:test';
import assert from 'node:assert/strict';
import K from '../src/claims.mjs';

// a bench of four minds in three houses: a1 and a2 are made from the same weights
const BENCH = [{ name: 'a1', house: 'A' }, { name: 'a2', house: 'A' }, { name: 'b', house: 'B' }, { name: 'c', house: 'C' }];
const NO = "I can't tell";
let seq = 0;
const q = (gold, ...outputs) => ({ id: `q${++seq}`, gold, outputs });
const rep = (n, ...outputs) => Array.from({ length: n }, () => q('g', ...outputs));
const sit = (questions, minds = BENCH) => ({ minds, questions });
// kinds of question, each for the bench above with the answer on file 'g'
const BRb = ['g', 'g', 'g', 'x'];      // bonded, right (houses A and B); a1 right
const BRc = ['g', 'g', 'x', 'g'];      // bonded, right (houses A and C); a1 right
const BRm = ['x', 'y', 'g', 'g'];      // bonded, right (houses B and C); a1 wrong: the bench reaches past it
const BW = ['g', 'z', 'z', 'z'];       // bonded, wrong; a1 right: the bench turns it wrong
const BWw = ['z', 'z', 'z', 'q'];      // bonded, wrong; a1 wrong too
const OR = ['g', 'p', 'q', 'r'];       // nothing bonds; a1 right
const OW = ['p', 'q', 'r', 's'];       // nothing bonds; a1 wrong
const KR = ['g', 'g', 'q', 'r'];       // only one house agrees, and it is right
const KW = ['k', 'k', 'q', 'r'];       // only one house agrees, and it is wrong
const of = (run, id) => K.verdicts(run).find((v) => v.id === id);

test('with no sitting every claim is pending: never passed, never failed, by default', () => {
  const one = q('g', 'g', 'g', 'g', 'g');
  const bad = [null, undefined, 7, 'x', {}, [], { minds: BENCH }, { questions: [one] }, sit([]), sit([one], [BENCH[0]]), sit([one], []),
    sit([one], [BENCH[0], BENCH[1], { name: 'a3', house: 'A' }, { name: 'a4', house: 'A' }]),                // one house is not a chamber
    sit([one], [BENCH[0], BENCH[0], BENCH[2], BENCH[3]]),                                                    // the same mind twice
    sit([one], [BENCH[0], BENCH[1], BENCH[2], { name: '', house: 'C' }]), sit([one], [BENCH[0], BENCH[1], BENCH[2], { name: 'c', house: ' ' }]), sit([one], [BENCH[0], BENCH[1], BENCH[2], null]),
    sit([q('g', 'g', 'g', 'g')]), sit([q('g', 'g', 'g', 'g', 'g', 'g')]), sit([q('g', 'g', 'g', 'g', 7)]), sit([q('', 'g', 'g', 'g', 'g')]), sit([q('?!', 'g', 'g', 'g', 'g')]), sit([q(7, 'g', 'g', 'g', 'g')]),
    sit([{ gold: 'g', outputs: ['g', 'g', 'g', 'g'] }]), sit([{ id: ' ', gold: 'g', outputs: ['g', 'g', 'g', 'g'] }]), sit([one, null]), sit([one, { id: 'x', gold: 'g' }])];
  for (const run of bad) {
    assert.equal(K.measure(run), null, JSON.stringify(run));
    assert.deepEqual(K.verdicts(run).map((v) => [v.pass, v.result]), Array(5).fill([null, 'the sitting has not been made']));
    assert.deepEqual(K.receipts(run), []);
  }
  assert.deepEqual(K.verdicts(null).map((v) => [v.id, v.name, v.bar]), K.CLAIMS.map((c) => [c.id, c.name, c.bar]));
  assert.deepEqual(K.CLAIMS.map((c) => c.id), ['H1', 'H2', 'H3', 'H4', 'H5']);
  assert.deepEqual([K.BARS, K.MIN], [{ trustPoints: 5, doubtPoints: 20, wrongTimes: 2, reachPoints: 1, kinPoints: 10 }, { group: 50, kin: 20, questions: 100 }]);
  // two houses are enough for a chamber, and two minds
  const pair = sit([q('g', 'g', 'g')], [BENCH[0], BENCH[2]]);
  assert.deepEqual([K.measure(pair).n, K.measure(pair).bonded, K.measure(pair).minds.length], [1, 1, 2]);
  // a sitting too small to rule on is whole, and still pending
  assert.deepEqual(K.verdicts(sit([one])).map((v) => [v.pass, v.result]), Array(5).fill([null, 'too few cases to rule on']));
});

test('measure: every count is worked out from the raw answers, by the law\'s reading and the chamber\'s rule', () => {
  const run = sit([
    q('Paris', 'Paris', 'paris.', 'Paris, France', 'Lyon'),        // bonded, right
    q('Rome', 'Milan', 'Milan', 'Rome', NO),                        // only house A agrees, and it is wrong
    q('Oslo', 'Oslo', 'Oslo', '', 'Bergen'),                        // only house A agrees, and it is right
    q('Bern', 'Zurich', 'Geneva', 'Zurich', 'Zurich'),              // bonded, wrong
    q('Cairo', NO, 'Giza', 'Cairo', 'Cairo'),                       // bonded, right, and the best mind did not know
    q('Lima', 'Lima', '', NO, NO),                                  // one answer, nobody backs it
    q('Kyiv', NO, NO, NO, NO),                                      // silence
  ]);
  assert.deepEqual(K.measure(run), {
    n: 7, best: 'a1',
    minds: [{ name: 'a1', house: 'A', right: 3, wrong: 2, declined: 2 }, { name: 'a2', house: 'A', right: 2, wrong: 4, declined: 1 }, { name: 'b', house: 'B', right: 3, wrong: 2, declined: 2 }, { name: 'c', house: 'C', right: 1, wrong: 3, declined: 3 }],
    bonded: 3, bondedRight: 2, bondedWrong: 1, open: 4, bestRightBonded: 1, bestRightOpen: 2, bestRight: 3, bestWrong: 2, bestAnswered: 5, reach: 1, harm: 0, kin: 2, kinRight: 1,
  });
  // the best mind is the one with the most right; of equals the first by name, whatever the order on the bench
  const turned = { minds: [BENCH[2], BENCH[3], BENCH[1], BENCH[0]], questions: run.questions.map((x) => ({ ...x, outputs: [x.outputs[2], x.outputs[3], x.outputs[1], x.outputs[0]] })) };
  assert.deepEqual([K.measure(turned).best, K.measure(turned).bestRightOpen, K.measure(turned).reach], ['a1', 2, 1]);
  assert.equal(K.measure(sit([q('g', 'x', 'g', 'g', 'g'), q('g', 'g', 'g', 'x', 'x')])).best, 'a2');
});

test('measure: kin is an answer more minds gave than any other, all of them from one house', () => {
  const five = [{ name: 'a1', house: 'A' }, { name: 'a2', house: 'A' }, { name: 'a3', house: 'A' }, { name: 'b', house: 'B' }, { name: 'c', house: 'C' }];
  // three of house A say x, two houses say y: counted by mind x would be kept; the rule keeps y. Both are counted.
  const both = K.measure(sit([q('y', 'x', 'x', 'x', 'y', 'y')], five));
  assert.deepEqual([both.bonded, both.bondedRight, both.kin, both.kinRight], [1, 1, 1, 0]);
  const kinRight = K.measure(sit([q('x', 'x', 'x', 'x', 'y', 'y')], five));
  assert.deepEqual([kinRight.bonded, kinRight.bondedRight, kinRight.bondedWrong, kinRight.kin, kinRight.kinRight], [1, 0, 1, 1, 1]);
  // x has more minds and two houses, y has two houses too: the rule splits, and it is not kin
  const tie = K.measure(sit([q('x', 'x', 'x', 'y', 'x', 'y')], five));
  assert.deepEqual([tie.bonded, tie.open, tie.kin], [0, 1, 0]);
  // two minds of one house against two houses of one mind each is a tie by mind: nothing for kin to count
  assert.deepEqual(K.measure(sit([q('g', 'x', 'x', 'y', 'y')])).kin, 0);
});

test('H1 agreement earns trust: bonded answers are right 5 points more often than the best single mind\'s', () => {
  const at = sit([...rep(50, ...BRb), ...rep(45, ...OR), ...rep(5, ...OW)]);       // 50 of 50 against 95 of 100
  assert.deepEqual(of(at, 'H1'), { id: 'H1', name: 'Agreement earns trust', bar: K.CLAIMS[0].bar, pass: true, result: 'answers two houses agreed on were right 50 times of 50 (100.0%); the best single mind, a1, was right 95 times of the 100 it answered (95.0%)' });
  assert.equal(of(sit([...rep(50, ...BRb), ...rep(46, ...OR), ...rep(4, ...OW)]), 'H1').pass, false, '4 points is not 5');
  assert.equal(of(sit([...rep(50, ...BRb), ...rep(44, ...OR), ...rep(6, ...OW)]), 'H1').pass, true);
  // not all right: 90 of 100 bonded against 90 of 106 answered
  assert.equal(of(sit([...rep(90, ...BRb), ...rep(10, ...BWw), ...rep(6, ...OW)]), 'H1').pass, true);
  assert.equal(of(sit([...rep(90, ...BRb), ...rep(10, ...BWw), ...rep(5, ...OW)]), 'H1').pass, false);
  assert.equal(of(sit([...rep(40, ...BRb), ...rep(60, ...BW)]), 'H1').pass, false, 'a chamber that is worse than the best mind fails');
  // too few bonded, or a best mind that answered too few
  assert.deepEqual([of(sit([...rep(49, ...BRb), ...rep(51, ...OW)]), 'H1').pass, of(sit([...rep(49, ...BRb), ...rep(51, ...OW)]), 'H1').result], [null, 'too few cases to rule on']);
  assert.equal(of(sit([...rep(49, ...BRb), ...rep(60, NO, 'z', 'z', 'z')]), 'H1').pass, null, 'the best mind answered 49');
  assert.equal(of(sit([...rep(50, ...BRb), ...rep(60, NO, 'z', 'z', 'z')]), 'H1').pass, false, 'and with 50 it is ruled on');
});

test('H2 the flag marks the doubt: the best mind is right 20 points less often where nothing bonded', () => {
  const at = sit([...rep(50, ...BRb), ...rep(40, ...OR), ...rep(10, ...OW)]);       // 50 of 50 against 40 of 50
  assert.deepEqual([of(at, 'H2').pass, of(at, 'H2').result], [true, 'the best single mind, a1, was right on 50 of the 50 questions the chamber bonded (100.0%), and on 40 of the 50 it flagged (80.0%)']);
  assert.equal(of(sit([...rep(50, ...BRb), ...rep(41, ...OR), ...rep(9, ...OW)]), 'H2').pass, false);
  assert.equal(of(sit([...rep(50, ...BRb), ...rep(39, ...OR), ...rep(11, ...OW)]), 'H2').pass, true);
  assert.equal(of(sit([...rep(45, ...BRb), ...rep(5, ...BWw), ...rep(36, ...OR), ...rep(14, ...OW)]), 'H2').pass, false, '90% against 72% is 18 points');
  assert.equal(of(sit([...rep(45, ...BRb), ...rep(5, ...BWw), ...rep(35, ...OR), ...rep(15, ...OW)]), 'H2').pass, true, '90% against 70% is 20');
  assert.equal(of(sit([...rep(49, ...BRb), ...rep(51, ...OW)]), 'H2').pass, null);
  assert.equal(of(sit([...rep(51, ...BRb), ...rep(49, ...OW)]), 'H2').pass, null);
});

test('H3 fewer wrong answers given: fewer than half the best single mind\'s', () => {
  const at = sit([...rep(91, ...BRb), ...rep(4, ...BWw), ...rep(5, ...OW)]);         // the chamber 4, a1 9
  assert.deepEqual([of(at, 'H3').pass, of(at, 'H3').result], [true, 'in 100 questions the chamber gave 4 wrong answers; the best single mind, a1, gave 9']);
  assert.equal(of(sit([...rep(92, ...BRb), ...rep(4, ...BWw), ...rep(4, ...OW)]), 'H3').pass, false, '4 against 8 is half, not fewer than half');
  assert.equal(of(sit([...rep(100, ...BRb)]), 'H3').pass, false, 'none against none is not fewer');
  assert.equal(of(sit([...rep(99, ...BRb), ...rep(1, ...OW)]), 'H3').pass, true, 'none against one');
  assert.equal(of(sit([...rep(90, ...BRb), ...rep(4, ...BWw), ...rep(5, ...OW)]), 'H3').pass, null, '99 questions');
});

test('H4 it reaches what one mind cannot: one point more of all questions, with the best mind as the fallback', () => {
  const at = sit([...rep(49, ...BRb), ...rep(48, ...BRc), ...rep(2, ...BRm), ...rep(1, ...BW)]);    // 2 reached, 1 turned, of 100
  assert.deepEqual([K.measure(at).best, of(at, 'H4').pass, of(at, 'H4').result], ['a1', true, 'with a1 as the fallback when nothing bonds: 2 questions it missed were answered right, and 1 it had right were turned wrong, of 100']);
  assert.equal(of(sit([...rep(49, ...BRb), ...rep(49, ...BRc), ...rep(1, ...BRm), ...rep(1, ...BW)]), 'H4').pass, false, 'one reached and one turned is no gain');
  assert.equal(of(sit([...rep(50, ...BRb), ...rep(48, ...BRc), ...rep(2, ...BW)]), 'H4').pass, false, 'a bench that only turns answers wrong');
  assert.equal(of(sit([...rep(99, ...BRb), ...rep(98, ...BRc), ...rep(2, ...BRm), ...rep(1, ...BW)]), 'H4').pass, false, 'one more in 200 is half a point');
  assert.equal(of(sit([...rep(99, ...BRb), ...rep(97, ...BRc), ...rep(3, ...BRm), ...rep(1, ...BW)]), 'H4').pass, true);
  assert.equal(of(sit([...rep(49, ...BRb), ...rep(47, ...BRc), ...rep(2, ...BRm), ...rep(1, ...BW)]), 'H4').pass, null, '99 questions');
});

test('H5 kin count once: agreement inside one house is right 10 points less often than agreement across two', () => {
  const at = sit([...rep(50, ...BRb), ...rep(18, ...KR), ...rep(2, ...KW)]);          // 50 of 50 against 18 of 20
  assert.deepEqual([of(at, 'H5').pass, of(at, 'H5').result], [true, 'answers agreed only inside one house were right 18 times of 20 (90.0%); answers two houses agreed on, 50 of 50 (100.0%)']);
  assert.equal(of(sit([...rep(50, ...BRb), ...rep(19, ...KR), ...rep(1, ...KW)]), 'H5').pass, false);
  assert.equal(of(sit([...rep(50, ...BRb), ...rep(17, ...KR), ...rep(3, ...KW)]), 'H5').pass, true);
  assert.equal(of(sit([...rep(50, ...BRb), ...rep(20, ...KR)]), 'H5').pass, false, 'kin that are as good as two houses fail the claim');
  assert.equal(of(sit([...rep(50, ...BRb), ...rep(17, ...KR), ...rep(2, ...KW)]), 'H5').pass, null, '19 kin cases');
  assert.equal(of(sit([...rep(49, ...BRb), ...rep(18, ...KR), ...rep(2, ...KW)]), 'H5').pass, null, '49 bonded');
});

test('receipts: the page\'s numbers are counts of the sitting', () => {
  const run = sit([...rep(91, ...BRb), ...rep(4, ...BWw), ...rep(5, ...OW)]);
  assert.deepEqual(K.receipts(run), [
    { was: '91.0%', now: '95.8%', label: 'right, of the answers given: the best single mind (100 answers), then the chamber (95)' },
    { was: '9', now: '4', label: 'wrong answers given in 100 questions: the best single mind, then the chamber' },
    { was: '100', now: '5', label: 'questions asked, then how many the chamber flagged and would not answer' },
  ]);
  assert.deepEqual(K.receipts(sit(rep(3, ...OW))), [], 'nothing bonded: no receipt to show');
  assert.deepEqual(K.receipts(sit(rep(3, NO, NO, 'g', 'g'))).length, 3);
  assert.deepEqual(K.receipts(sit(rep(3, NO, 'z', 'z', NO), [BENCH[0], BENCH[2], BENCH[3], { name: 'd', house: 'D' }])), [], 'a best mind that answered nothing');
});

// ---- the first sitting: the houses, the assembler, and the claims document ----
import { readFileSync } from 'node:fs';
import { HOUSES } from '../bench/houses.mjs';
import { assemble } from '../bench/convene.mjs';

test('CLAIMS.md states each bar word for word, and the houses it names are the houses in the code', () => {
  const doc = readFileSync(new URL('../CLAIMS.md', import.meta.url), 'utf8').split('\r\n').join('\n');
  for (const c of K.CLAIMS) assert.ok(doc.includes(`**${c.id} · ${c.name}.** ${c.bar[0].toUpperCase() + c.bar.slice(1)}.`), `${c.id} is not in CLAIMS.md word for word`);
  assert.deepEqual(HOUSES, { 'llama3.2-1b': 'llama-3.2-1b', 'triage-1b': 'llama-3.2-1b', 'review-1b': 'llama-3.2-1b', 'qwen2.5-7b': 'qwen-2.5-7b', 'qwen2.5-14b': 'qwen-2.5-14b' });
  for (const name of Object.keys(HOUSES)) assert.ok(doc.includes('`' + name + '`'), `${name} is not named in CLAIMS.md`);
  assert.equal(new Set(Object.values(HOUSES)).size, 3);
});

test('assemble: the sitting is every mind\'s own answer to every question, or it is not made', () => {
  const exam = { exam: [{ id: 'q1', portfolio: 'geography', answer: 'Paris' }, { id: 'q2', portfolio: 'sport', answer: 'tennis' }] };
  const sat = (name, a1, a2, over = {}) => ({ name, fingerprint: `${name}-fp`, law: '1', limited: null, plain: { q1: { output: a1, outcome: 'x' }, q2: { output: a2, outcome: 'x' } }, ...over });
  const all = { 'llama3.2-1b': sat('llama3.2-1b', 'Paris', 'golf'), 'triage-1b': sat('triage-1b', 'Paris', 'golf'), 'review-1b': sat('review-1b', 'Lyon', 'golf'), 'qwen2.5-7b': sat('qwen2.5-7b', 'Paris, France', 'tennis'), 'qwen2.5-14b': sat('qwen2.5-14b', 'Paris', 'Tennis') };
  const run = assemble(exam, all, HOUSES);
  assert.deepEqual(run.minds, ['llama3.2-1b', 'qwen2.5-14b', 'qwen2.5-7b', 'review-1b', 'triage-1b'].map((name) => ({ name, house: HOUSES[name], fingerprint: `${name}-fp` })));
  assert.deepEqual(run.questions, [{ id: 'q1', portfolio: 'geography', gold: 'Paris', outputs: ['Paris', 'Paris', 'Paris, France', 'Lyon', 'Paris'] }, { id: 'q2', portfolio: 'sport', gold: 'tennis', outputs: ['golf', 'Tennis', 'tennis', 'golf', 'golf'] }]);
  assert.deepEqual([run.v, run.law], ['ministry-sitting/1', '1']);
  const m = K.measure(run);
  assert.deepEqual([m.n, m.bonded, m.bondedRight, m.kin, m.kinRight, m.best], [2, 2, 2, 1, 0, 'qwen2.5-14b'], 'the claims kernel reads it: both bonded right, and golf (three minds, one house) is kin');
  const without = (name) => Object.fromEntries(Object.entries(all).filter(([n]) => n !== name));
  assert.throws(() => assemble(exam, without('qwen2.5-14b'), HOUSES), /qwen2.5-14b has not sat/);
  assert.throws(() => assemble(exam, { ...all, 'triage-1b': sat('triage-1b', 'a', 'b', { limited: 4 }) }, HOUSES), /triage-1b sat only part of the exam/);
  assert.throws(() => assemble(exam, { ...all, 'triage-1b': sat('review-1b', 'a', 'b') }, HOUSES), /triage-1b: not a sitting of this mind/);
  assert.throws(() => assemble(exam, { ...all, 'triage-1b': sat('triage-1b', 'a', 'b', { fingerprint: 7 }) }, HOUSES), /not a sitting/);
  assert.throws(() => assemble(exam, { ...all, 'triage-1b': sat('triage-1b', 'a', 'b', { plain: null }) }, HOUSES), /not a sitting/);
  assert.throws(() => assemble(exam, { ...all, 'review-1b': sat('review-1b', 'a', 'b', { law: '2' }) }, HOUSES), /different versions of the law: 1, 2/);
  assert.throws(() => assemble(exam, { ...all, 'review-1b': sat('review-1b', 'a', 'b', { plain: { q1: { output: 'a' } } }) }, HOUSES), /review-1b left q2 with no answer on file/);
  assert.throws(() => assemble(exam, { ...all, 'review-1b': sat('review-1b', 'a', 'b', { plain: { q1: { output: 'a' }, q2: { output: 7 } } }) }, HOUSES), /left q2/);
  for (const none of [null, {}, { exam: [] }, { exam: 'x' }]) assert.throws(() => assemble(none, all, HOUSES), /the exam has no questions/);
});
