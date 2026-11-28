import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import Ch from '../src/chamber.mjs';
import LAW from '../vendor/constitution/law.mjs';

const HOSTILE = [null, undefined, 7, {}, [], () => 1, NaN, Symbol('s')];
const w = (mind, house, output) => ({ mind, house, output });
const NO = "I can't tell";
const row = (word, houses, minds) => ({ word, houses, minds });

test('the Constitution in this repository is the Constitution, byte for byte', () => {
  const p = JSON.parse(readFileSync(new URL('../vendor/constitution/PROVENANCE.json', import.meta.url), 'utf8'));
  for (const [file, f] of Object.entries(p.files)) assert.equal(createHash('sha256').update(readFileSync(new URL(`../vendor/constitution/${file}`, import.meta.url))).digest('hex'), f.sha256, file);
  assert.deepEqual([LAW.VERSION, LAW.LAW.refusal, p.law], ['1', NO, 'version 1']);
  assert.deepEqual([Ch.QUORUM, Ch.VERDICTS], [2, ['bonded', 'split', 'dissolved', 'silent']]);
});

test('word: an answer is read as the law reads it, by the first word of its first line', () => {
  assert.equal(Ch.word('Paris'), 'paris');
  assert.equal(Ch.word('  \n\n  Paris, France.\nLyon'), 'paris');
  assert.equal(Ch.word('"Ünïcode-word" and more'), 'ünïcode');
  assert.equal(Ch.word('42 km'), '42');
  assert.equal(Ch.word("It's Paris"), 'it');
  for (const none of ['', '   ', '\n\n', '?!', '...']) assert.equal(Ch.word(none), '');
  for (const x of HOSTILE) assert.equal(Ch.word(x), '');
  // two answers have the same word exactly when the law would mark one right against the other
  const said = ['Paris', 'paris.', 'Paris, France', 'PARIS!', 'Lyon', ' lyon\nParis', 'The city of Paris', 'the', 'Saint-Denis', 'saint denis', '42', '42nd'];
  for (const a of said) for (const b of said) assert.equal(Ch.word(a) === Ch.word(b), LAW.read(a, b) === 'right', `${a} / ${b}`);
});

test('testimony: an answer, the law\'s words for not knowing, or nothing', () => {
  for (const a of ['Paris', 'i cant tell', "Paris\nI can't tell", 'tell']) assert.equal(Ch.testimony(a), 'answer', a);
  for (const d of [NO, "i can't tell.", "Paris. I CAN'T TELL", "  I can't tell\nParis"]) assert.equal(Ch.testimony(d), 'declined', d);
  for (const n of ['', '  \n ', '?!', ...HOSTILE]) assert.equal(Ch.testimony(n), 'nothing');
});

test('hear: an answer two houses gave apart is bonded', () => {
  assert.deepEqual(Ch.hear([w('a', 'A', 'Paris'), w('b', 'B', 'paris.'), w('c', 'C', 'Lyon')]), { verdict: 'bonded', answer: 'paris', tally: [row('paris', ['A', 'B'], ['a', 'b']), row('lyon', ['C'], ['c'])] });
  assert.deepEqual(Ch.hear([w('b', 'B', 'Paris'), w('a', 'A', 'Paris')], 'house'), { verdict: 'bonded', answer: 'paris', tally: [row('paris', ['A', 'B'], ['a', 'b'])] }, 'two of two, and the tally is in order whatever order they spoke in');
  // more houses than any other answer: three against two is kept, two against two is not
  const bench = [w('a', 'A', 'x'), w('b', 'B', 'x'), w('c', 'C', 'y'), w('d', 'D', 'y')];
  assert.deepEqual(Ch.hear([...bench, w('e', 'E', 'x')]).answer, 'x');
  assert.deepEqual(Ch.hear([...bench, w('e', 'E', 'y')]).answer, 'y');
  assert.deepEqual(Ch.hear(bench), { verdict: 'split', answer: null, tally: [row('x', ['A', 'B'], ['a', 'b']), row('y', ['C', 'D'], ['c', 'd'])] });
  assert.deepEqual(Ch.hear([...bench, w('e', 'E', 'z')]).tally.map((t) => t.word), ['x', 'y', 'z'], 'most houses first; of equals, by the alphabet');
  assert.deepEqual(Ch.hear([w('c', 'C', 'y'), w('d', 'D', 'y'), w('a', 'A', 'x'), w('b', 'B', 'x')]).tally.map((t) => t.word), ['x', 'y']);
  // a house whose minds differ backs both answers
  assert.deepEqual(Ch.hear([w('a1', 'A', 'x'), w('a2', 'A', 'y'), w('b', 'B', 'x')]), { verdict: 'bonded', answer: 'x', tally: [row('x', ['A', 'B'], ['a1', 'b']), row('y', ['A'], ['a2'])] });
});

test('hear: minds of one house are one voice', () => {
  const kin = [w('a3', 'A', 'Paris'), w('a1', 'A', 'Paris'), w('a2', 'A', 'paris'), w('b', 'B', 'Lyon')];
  assert.deepEqual(Ch.hear(kin), { verdict: 'split', answer: null, tally: [row('lyon', ['B'], ['b']), row('paris', ['A'], ['a1', 'a2', 'a3'])] });
  assert.deepEqual(Ch.hear(kin, 'mind'), { verdict: 'bonded', answer: 'paris', tally: [row('paris', ['a1', 'a2', 'a3'], ['a1', 'a2', 'a3']), row('lyon', ['b'], ['b'])] }, 'counted by mind it would have been kept: that is the count the rule refuses');
  assert.equal(Ch.hear(kin, 'houses').verdict, 'split', 'any other word for the count is the rule');
  assert.equal(Ch.hear([w('a1', 'A', 'Paris'), w('a2', 'A', 'Paris')]).verdict, 'dissolved');
});

test('hear: one answer that nobody backs dissolves; no answer at all is silence', () => {
  assert.deepEqual(Ch.hear([w('a', 'A', 'Paris'), w('b', 'B', NO), w('c', 'C', '')]), { verdict: 'dissolved', answer: null, tally: [row('paris', ['A'], ['a'])] });
  assert.deepEqual(Ch.hear([w('a', 'A', NO), w('b', 'B', ''), w('c', 'C', '?!')]), { verdict: 'silent', answer: null, tally: [] });
  assert.equal(Ch.hear([w('a', 'A', 'x'), w('b', 'B', 'y'), w('c', 'C', 'z')]).verdict, 'split', 'three answers, three houses');
  for (const x of HOSTILE) { assert.deepEqual(Ch.hear(x), { verdict: 'silent', answer: null, tally: [] }); assert.deepEqual(Ch.hear([x, x]), { verdict: 'silent', answer: null, tally: [] }); }
});

test('hear: a mind speaks once, and a witness with no name or no house has no voice', () => {
  assert.equal(Ch.hear([w('a', 'A', 'x'), w('a', 'B', 'x')]).verdict, 'dissolved', 'the same mind under a second house is not a second witness');
  assert.deepEqual(Ch.hear([w('a', 'A', NO), w('a', 'A', 'x'), w('b', 'B', 'x')]).tally, [row('x', ['B'], ['b'])], 'what it said first stands');
  assert.equal(Ch.hear([w('a', '', 'x'), w('b', 'B', 'x')]).verdict, 'dissolved');
  assert.equal(Ch.hear([w('a', '  ', 'x'), w('b', 'B', 'x')], 'mind').verdict, 'bonded', 'counted by mind, the house is not looked at');
  assert.equal(Ch.hear([w('', 'A', 'x'), w(' ', 'C', 'x'), w('b', 'B', 'x')]).verdict, 'dissolved');
  assert.equal(Ch.hear([w('', 'A', 'x'), w('b', 'B', 'x')], 'mind').verdict, 'dissolved');
  assert.deepEqual(Ch.hear([w(' a ', ' A ', 'x'), w('b', 'B', 'x')]).tally, [row('x', ['A', 'B'], ['a', 'b'])], 'names are read without the spaces round them');
  assert.equal(Ch.hear([w(7, 'A', 'x'), w('b', 7, 'x'), w('c', 'C', 7)]).verdict, 'silent');
});
