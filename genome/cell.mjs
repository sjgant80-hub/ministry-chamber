// cell.mjs — this build's three answers for the estate genome's birth check (seed.json, genome/).
//
// judge  a record of one hearing { witnesses, claim: { verdict, answer } }: verified when the chamber's rule, run
//        again on the same testimony, gives the verdict and the answer the record claims; unverified when it does
//        not; refused when what is given is not a record of a hearing.
// lane   in lane when what is given is such a record: a list of witnesses, at least one of them with a name, a house
//        and words, and a claim that names one of the chamber's four verdicts.
// health the repository cannot see its page's visitors or callers from inside it, so it says so.
import { hear, VERDICTS } from '../src/chamber.mjs';

const text = (x) => typeof x === 'string' && x.trim() !== '';
const isHearing = (x) => Array.isArray(x?.witnesses) && x.witnesses.some((w) => text(w?.mind) && text(w?.house) && typeof w?.output === 'string') && VERDICTS.includes(x?.claim?.verdict);

export async function judge(input) {
  if (!isHearing(input)) return 'refused';
  const again = hear(input.witnesses, 'house');
  return again.verdict === input.claim.verdict && again.answer === (input.claim.answer ?? null) ? 'verified' : 'unverified';
}

export async function inLane(input) {
  return isHearing(input);
}

export async function health() {
  return { used: null, dependedOn: null, lastEarned: null };
}
