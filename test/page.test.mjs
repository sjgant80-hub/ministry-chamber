import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { page, KERNELS, body } from '../scripts/make-page.mjs';
import STANDARD from '../vendor/house/standard.mjs';
import { judge, inLane } from '../genome/cell.mjs';

const root = new URL('..', import.meta.url), ROOT = fileURLToPath(root).replace(/[\\/]$/, '');
const read = (p) => readFileSync(new URL(p, root), 'utf8').split('\r\n').join('\n');
const html = read('index.html'), seed = JSON.parse(read('seed.json'));

test('index.html is exactly the build of page/ and the kernels, baked from the recorded run', async () => {
  assert.equal(html, await page(ROOT), 'run node scripts/make-page.mjs');
});

test('every kernel is inlined byte for byte', () => {
  for (const [ns, file] of KERNELS) assert.ok(html.includes(`const ${ns} = (() => {\n${body(read(file), file).code}\n`), `${file} is not inlined as built`);
});

test('the page meets the house standard: the ship gate', () => {
  const r = STANDARD.check(html);
  assert.equal(r.pass, true, r.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join(' | '));
});

test('nothing on the page is dead: every button is wired, every link on the page has somewhere to go', () => {
  const template = read('page/template.html'), app = read('page/app.js'), ids = [...template.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const m of template.matchAll(/<button[^>]*\sid="([^"]+)"/g)) assert.ok(app.includes(`$('${m[1]}').addEventListener('click'`), `the button #${m[1]} does nothing`);
  for (const m of template.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(m[1]), `a link goes to #${m[1]}, which is not on the page`);
  const visible = html.slice(html.indexOf('<body>'), html.indexOf('<script type="module">'));
  for (const m of visible.matchAll(/href="([^"#][^"]*)"/g)) if (!/^https?:/.test(m[1])) assert.ok(existsSync(new URL(m[1], root)), `a link goes to ${m[1]}, which is not in the repository`);
});

test('the genome cell tells a true record of a hearing from a false one', async () => {
  const { good, bad } = seed.judge.cases, W = (mind, house, output) => ({ mind, house, output });
  assert.equal(await judge(good), 'verified'); assert.equal(await judge(bad), 'unverified', 'two minds of one house are not two houses');
  assert.equal(await judge({ ...bad, claim: { verdict: 'split' } }), 'verified', 'a verdict with no answer claims none');
  assert.equal(await judge({ ...bad, claim: { verdict: 'split', answer: null } }), 'verified');
  assert.equal(await judge({ ...good, claim: { verdict: 'bonded', answer: 'lyon' } }), 'unverified', 'the right verdict with the wrong answer');
  assert.equal(await judge({ ...good, claim: { verdict: 'bonded' } }), 'unverified');
  assert.equal(await judge({ ...good, claim: { verdict: 'split', answer: 'paris' } }), 'unverified');
  assert.equal(await judge({ witnesses: [W('a', 'A', '')], claim: { verdict: 'silent' } }), 'verified', 'a witness that said nothing is still a witness');
  for (const x of [null, undefined, 7, 'x', {}, { witnesses: [], claim: good.claim }, { witnesses: good.witnesses }, { witnesses: good.witnesses, claim: { verdict: 'kept' } }, { witnesses: 'x', claim: good.claim },
    { witnesses: [W('', 'A', 'x')], claim: good.claim }, { witnesses: [W('a', ' ', 'x')], claim: good.claim }, { witnesses: [W('a', 'A', 7)], claim: good.claim }, { witnesses: [W(7, 'A', 'x')], claim: good.claim }, { witnesses: [null], claim: good.claim }]) {
    assert.equal(await judge(x), 'refused', JSON.stringify(x)); assert.equal(await inLane(x), false);
  }
  assert.equal(await inLane(bad), true, 'a false record is still a record: in lane, and unverified');
  assert.deepEqual(await (await import('../genome/cell.mjs')).health(), { used: null, dependedOn: null, lastEarned: null });
  assert.equal(await judge(null), 'refused'); assert.equal(await inLane(seed.boundary.inLane), true); assert.equal(await inLane(seed.boundary.outOfLane), false);
  assert.ok(seed.purpose.length >= 20 && seed.purpose.length <= 400);
});

test('the README states the gate record\'s own numbers, and says nothing is measured while no sitting is published', () => {
  const g = JSON.parse(read('data/gates.json')), readme = read('README.md'), published = JSON.parse(read('data/published.json'));
  assert.equal(g.clean, true);
  assert.ok(readme.includes(`| **${g.killed} / ${g.total}** | planted bugs caught`), 'the README gate line is not the record\'s');
  assert.deepEqual(Object.keys(g.files).sort(), ['genome/cell.mjs', 'src/chamber.mjs', 'src/claims.mjs']);
  if (published.run !== true) { assert.ok(readme.includes('nothing is measured yet')); assert.ok(html.includes('The five tests on real AI models have not been run.')); assert.equal(existsSync(new URL('data/run.json', root)), false, 'a sitting on file that is not published'); }
});

test('once a sitting is published, nothing says it has not been run, and the page says what the numbers mean, from the run', async () => {
  const published = JSON.parse(read('data/published.json')), readme = read('README.md');
  if (published.run !== true) return;
  const C = (await import('../src/claims.mjs')).default, m = C.measure(JSON.parse(read('data/run.json')));
  const visible = html.slice(html.indexOf('<body>'), html.indexOf('<script type="module">'));   // what a reader sees, not the script's own fallback text
  for (const stale of ['have not been run', 'It is not proved yet', 'When the five tests have been run', 'No AI model has been asked yet', 'nothing to read here']) assert.ok(!visible.includes(stale), `the page still says "${stale}"`);
  assert.ok(!readme.includes('nothing is measured yet') && !readme.includes('Not measured yet'), 'the README still says nothing is measured');
  assert.ok(visible.includes(`on the ${m.bonded} questions the chamber answered, ${m.best} alone was right ${m.bestRightBonded} times and the chamber ${m.bondedRight} times`));
  assert.ok(visible.includes(m.bondedRight > m.bestRightBonded ? 'knew more than the best single model' : 'did not know more than the best single model'), 'the reading must follow the numbers');
});

test('the cases the page offers behave as their buttons say', async () => {
  const { hear } = await import('../src/chamber.mjs'), app = read('page/app.js');
  const CASES = Function(`return ${app.match(/^const CASES = (.*);$/m)[1]};`)(), BENCH = Function(`return ${app.match(/^const BENCH = (.*);$/m)[1]};`)();
  const verdict = (kind, by) => hear(BENCH.map(([, mind, house], i) => ({ mind, house, output: CASES[kind][i] })), by);
  assert.deepEqual(Object.keys(CASES).map((k) => [k, verdict(k, 'house').verdict, verdict(k, 'house').answer]), [['two', 'bonded', 'paris'], ['kin', 'split', null], ['split', 'split', null], ['one', 'dissolved', null]]);
  assert.equal(verdict('kin', 'mind').answer, 'paris', 'counted by heads it would have been kept');
  assert.deepEqual(BENCH.map(([, , house]) => house), ['A', 'A', 'B', 'C']);
});
