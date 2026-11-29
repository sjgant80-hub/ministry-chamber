// app.js — the page. The kernels above it are this build's gated code, inlined byte for byte; the house kit draws.
// Every number it writes is worked out here from data/run.json by src/claims.mjs. With no sitting, it says "sealing now".
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getJSON = async (p) => { try { const r = await fetch(p); return r.ok ? await r.json() : null; } catch { return null; } };
const SEALING = '<span class="tag gd">sealing now</span>';
const S = { run: null, verdicts: [], crystal: null };

// the four lines that say what the sitting showed, written from the run by the claims kernel's own count
function lines() {
  if (!S.run) return ['That is the rule. It is not proved yet. The five tests were written down before any AI model was asked a question. You can try the rule below.',
    'Nothing yet. The rule is built and tested. The five tests on real AI models have not been run. A test that fails will stay here, in red.',
    'When the first sitting is on file, this line says what its numbers mean.', 'Until then, there is nothing to read here.'];
  const m = CLAIMS.measure(S.run), pass = S.verdicts.filter((v) => v.pass === true).length, fail = S.verdicts.filter((v) => v.pass === false).map((v) => v.id);
  const kept = fail.length ? ` ${fail.join(' and ')} failed, and ${fail.length === 1 ? 'it stays' : 'they stay'} here, in red.` : '';
  const up = m.bondedRight > m.bestRightBonded, more = up
    ? ['So the chamber knew more than the best single model on those questions.', `It also held back on ${m.open} questions, and on those ${m.best} was right ${m.bestRightOpen} times.`]
    : ['So the chamber did not know more than the best single model.', `What it adds is that it knows when to stay quiet. It held back on ${m.open} questions, and on those ${m.best} was right just ${m.bestRightOpen} times.`];
  return [`That is the rule. It has had its first sitting: ${m.minds.length} AI models answered ${m.n} questions apart, and ${pass} of its five tests passed. You can try the rule below.`,
    `${pass} of its five tests passed on ${m.minds.length} real AI models.${kept} The result below says what the numbers mean.`,
    `What the numbers mean: on the ${m.bonded} questions the chamber answered, ${m.best} alone was right ${m.bestRightBonded} times and the chamber ${m.bondedRight} times. ${more[0]}`, more[1]];
}
function render() {
  S.verdicts = CLAIMS.verdicts(S.run);
  [$('subLine').textContent, $('provedLine').textContent, $('readLine').textContent, $('readMore').textContent] = lines();
  const rc = CLAIMS.receipts(S.run);
  $('receipts').innerHTML = rc.length ? rc.map((r) => `<div class="stat reveal"><div class="n"><span class="was">${esc(r.was)}</span><span class="arrow">→</span><span class="now">${esc(r.now)}</span></div><div class="lab">${esc(r.label)}</div><a class="src" href="data/run.json">receipt: the recorded sitting ↗</a></div>`).join('') : `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The first sitting. No AI model has been asked yet. ${SEALING}</div></div>`;
  $('claimStack').innerHTML = S.verdicts.map((v) => `<div class="srow ${v.pass === false ? 'red' : v.pass === null ? 'gold' : ''}"><div class="d">${v.id}</div><div class="nm"><b>${esc(v.name)}</b><span>${esc(v.result)}</span>${v.pass === true ? '<span class="tag cy">pass</span>' : v.pass === false ? '<span class="tag rd">fail · kept</span>' : SEALING}</div></div>`).join('');
  const n = (p) => S.verdicts.filter((v) => v.pass === p).length;
  // each test's pass mark, word for word as the kernel holds it
  $('bars').innerHTML = CLAIMS.CLAIMS.map((c) => `<p><b>${c.id} · ${esc(c.name)}.</b> ${esc(c.bar[0].toUpperCase() + c.bar.slice(1))}.</p>`).join('') + '<p>Written down in <a href="CLAIMS.md">CLAIMS.md</a> before any AI model was asked.</p>';
  $('facet').innerHTML = S.run ? `${n(true)} tests passed · ${n(false)} failed and kept · ${n(null)} not ruled on · point at a face` : 'Sealing now · the gold faces are its five tests';
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (S.verdicts[i] ? (S.verdicts[i].pass === true ? 1 : S.verdicts[i].pass === false ? 3 : 2) : 0)));
}
function rejudge() {
  const again = CLAIMS.verdicts(S.run);
  $('rejudgeOut').innerHTML = S.run ? `<span class="pass">Judged again here.</span> ${again.map((v) => `${v.id} ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL' : 'not ruled on'}`).join(', ')}` : 'There is no recorded sitting yet: every test is still to be run.';
}
// The chamber, tried here: the same rule (src/chamber.mjs) hears four witnesses from three houses.
const BENCH = [['w1', 'Mind 1', 'A'], ['w2', 'Mind 2', 'A'], ['w3', 'Mind 3', 'B'], ['w4', 'Mind 4', 'C']];
const CASES = { two: ['Paris', 'Paris', 'Paris, France', 'Lyon'], kin: ['Paris', 'Paris', 'Lyon', "I can't tell"], split: ['Paris', 'Lyon', 'Nice', 'Lille'], one: ['Paris', '', "I can't tell", "I can't tell"] };
function hearThem() {
  const witnesses = BENCH.map(([id, mind, house]) => ({ mind, house, output: $(id).value }));
  const r = CHAMBER.hear(witnesses, 'house'), heads = CHAMBER.hear(witnesses, 'mind');
  const who = (t) => `“${t.word}” from ${t.houses.length === 1 ? 'house' : 'houses'} ${t.houses.join(' and ')} (${t.minds.join(', ')})`;
  const said = r.tally.length ? `What was said: ${r.tally.map(who).join('; ')}.` : '';
  const kin = r.verdict !== 'bonded' && heads.verdict === 'bonded' ? ` Counted by heads, “${heads.answer}” would have been kept. Those minds are one house, so it is not.` : '';
  const line = {
    bonded: `<span class="pass">Kept: “${esc(r.answer)}”.</span> More houses gave it than any other answer, and at least two did.`,
    split: `<span class="fail">Flagged.</span> They differ, and no answer has two houses and more than the rest. The chamber says it cannot tell.${esc(kin)}`,
    dissolved: `<span class="fail">Let go.</span> Only one house gave an answer, and nobody backs it. The chamber says it cannot tell.${esc(kin)}`,
    silent: 'Nothing was said. The chamber says it cannot tell.',
  }[r.verdict];
  $('hearOut').innerHTML = `${line}<br>${esc(said)}`;
}
const pick = (kind) => () => { BENCH.forEach(([id], i) => { $(id).value = CASES[kind][i]; }); hearThem(); };
const ready = (async () => {
  const published = await getJSON('data/published.json');
  S.run = published && published.run ? await getJSON('data/run.json') : null;   // asked for only when it is on file
  render();
  $('rejudge').addEventListener('click', rejudge);
  $('hear').addEventListener('click', hearThem);
  $('caseTwo').addEventListener('click', pick('two'));
  $('caseKin').addEventListener('click', pick('kin'));
  $('caseSplit').addEventListener('click', pick('split'));
  $('caseOne').addEventListener('click', pick('one'));
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const v = S.verdicts[i]; if (v) $('facet').innerHTML = `<b>${v.id} ${esc(v.name)}</b> · ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL, kept' : 'sealing now'} · ${esc(v.result)}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
})();
window.__build = { ready, S, render, rejudge, hearThem, pick };
