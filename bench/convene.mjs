// convene.mjs — put the first sitting on file (data/run.json) from the answers the Constitution's trial collected.
//   node bench/convene.mjs <the ministry-constitution folder>
// It asks no model anything. It reads that repository's data/exam.json (the questions, each with the answer on
// file) and data/minds/<name>.json (what each mind said, plainly and alone, to every exam question), and writes
// them down side by side. It stops if any mind of bench/houses.mjs has not sat, sat only part of the exam, sat
// under another version of the law, or left a question with no answer on file.
// src/claims.mjs rules on the result. It is NOT published until data/published.json says so.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOUSES } from './houses.mjs';

// assemble(exam, sittings, houses) → the sitting, or it throws with the reason. sittings: { name: the mind's file }
export function assemble(exam, sittings, houses) {
  const names = Object.keys(houses).sort(), questions = Array.isArray(exam?.exam) ? exam.exam : [];
  if (questions.length === 0) throw new Error('the exam has no questions');
  const minds = names.map((name) => {
    const s = sittings[name];
    if (!s) throw new Error(`${name} has not sat`);
    if (s.limited !== null) throw new Error(`${name} sat only part of the exam`);
    if (s.name !== name || typeof s.fingerprint !== 'string' || !s.plain) throw new Error(`${name}: not a sitting of this mind`);
    return { name, house: houses[name], fingerprint: s.fingerprint, law: s.law };
  });
  const laws = [...new Set(minds.map((m) => m.law))];
  if (laws.length !== 1) throw new Error(`the minds sat under different versions of the law: ${laws.join(', ')}`);
  const rows = questions.map((q) => ({
    id: q.id, portfolio: q.portfolio, gold: q.answer,
    outputs: names.map((name) => { const a = sittings[name].plain[q.id]; if (!a || typeof a.output !== 'string') throw new Error(`${name} left ${q.id} with no answer on file`); return a.output; }),
  }));
  return { v: 'ministry-sitting/1', law: laws[0], minds: minds.map(({ name, house, fingerprint }) => ({ name, house, fingerprint })), questions: rows };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const from = process.argv[2], ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
  if (!from || !existsSync(join(from, 'data', 'exam.json'))) { console.error('usage: node bench/convene.mjs <the ministry-constitution folder>'); process.exit(2); }
  const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex'), json = (f) => JSON.parse(readFileSync(f, 'utf8'));
  const files = Object.fromEntries(Object.keys(HOUSES).map((n) => [n, join(from, 'data', 'minds', `${n}.json`)]));
  const sittings = Object.fromEntries(Object.entries(files).filter(([, f]) => existsSync(f)).map(([n, f]) => [n, json(f)]));
  const run = assemble(json(join(from, 'data', 'exam.json')), sittings, HOUSES);
  let commit = null;
  try { commit = execFileSync('git', ['-C', from, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { commit = null; }
  run.source = { repo: 'https://github.com/sjgant80-hub/ministry-constitution', commit, exam: sha(join(from, 'data', 'exam.json')), minds: Object.fromEntries(Object.entries(files).map(([n, f]) => [n, sha(f)])) };
  run.note = 'Every answer was given plainly and alone, in the Constitution\'s first trial. No model was asked anything for this file.';
  writeFileSync(join(ROOT, 'data', 'run.json'), JSON.stringify(run) + '\n');
  const { verdicts } = await import('../src/claims.mjs');
  for (const x of verdicts(run)) console.log(`${x.pass === true ? 'PASS   ' : x.pass === false ? 'FAIL   ' : 'PENDING'} ${x.id} ${x.name}: ${x.result}`);
  console.log('data/run.json written. It is NOT published until data/published.json says so.');
}
