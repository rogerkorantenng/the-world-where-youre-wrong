// Checks one reading, wherever it came from: a live answer, a saved file or stories.json. No Node APIs.
// check(raw, text?) -> { ok, reading, problems }
//   reading  : tidied copy (enum spelling fixed, unused values reset, rival_applies added). null if not ok.
//   problems : plain sentences that can be sent back to the model.
// `text` is what the visitor wrote. With it, a group size the text cannot account for is marked as a guess.
import { SCHEMA, validate, applies } from '../public/app/engine.js';
import { READING_SCHEMA, TURN_AWAY, SIZES, WORDS, GUESSABLE } from './schema.js';

export const LIMITS = { word: 40, retelling: 120, reason: 220 };
const TOP = Object.keys(READING_SCHEMA.properties);
const MARKUP = /[<>{}[\]`*_#|\\]|https?:|www\.|&\w+;|[\u0000-\u001f\u007f]/i;
const JARGON = /\b(bias(ed|es)?|confound\w*|regress(ion|ed)|placebo\w*|p-?values?|statistic\w*|significan\w*|correlat\w*|maturation|attrition|(un)?blinded|sample size|control group|null hypothesis|standard deviations?)\b/i;
const VERDICT = /\b(claim|result|finding|conclusion|you)( is|'s| are|'re| was| were) (false|wrong|not true|untrue|mistaken|fake)\b|\b(has|had|have) no (real )?effect\b/i;

const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const squash = s => s.trim().toLowerCase().replace(/[\s-]+/g, '_');
const match = (value, allowed) => typeof value === 'string' ? allowed.find(a => a === squash(value)) : undefined;

const UNITS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
export function numbersIn(text) {
  const found = new Set(), t = text.toLowerCase().replace(/(\d),(?=\d{3})/g, '$1');
  for (const m of t.matchAll(/\d+(\.\d+)?/g)) found.add(+m[0]);
  let last = null; // "twenty four" and "two hundred" are single numbers
  for (const w of t.split(/[^a-z]+/)) {
    let v = null;
    if (UNITS.includes(w)) v = last !== null && last >= 20 && last % 10 === 0 && UNITS.indexOf(w) < 10 && UNITS.indexOf(w) ? last + UNITS.indexOf(w) : UNITS.indexOf(w);
    else if (w in TENS) v = TENS[w];
    else if (w === 'dozen') v = 12 * (last || 1);
    else if (w === 'hundred') v = 100 * (last || 1);
    else if (w === 'thousand') v = 1000 * (last || 1);
    if (v !== null) found.add(v);
    last = v;
  }
  return [...found];
}
// Can the text account for n people in each group? Allows a total split in two, and simple sums and products of two numbers.
export function sizeIsGrounded(n, text) {
  const a = numbersIn(text), fits = v => [n, 2 * n, 2 * n + 1, 2 * n - 1].includes(v);
  return a.some(x => fits(x) || a.some(y => x > 1 && y > 1 && (fits(x + y) || fits(x * y))));
}

function phrase(value, name, max, problems, { digits = true } = {}) {
  if (typeof value !== 'string') { problems.push(`${name}: must be text`); return ''; }
  const s = value.trim().replace(/[ \u00a0]+/g, ' ');
  if (!s) problems.push(`${name}: must not be empty`);
  if (s.length > max) problems.push(`${name}: ${s.length} characters, the most allowed is ${max}`);
  if (MARKUP.test(s)) problems.push(`${name}: plain words only, no markup, links or line breaks`);
  if (!digits && /[\d%]/.test(s)) problems.push(`${name}: must not contain digits or percentages`);
  return s;
}

export function check(raw, text) {
  const problems = [], done = reading => ({ ok: problems.length === 0, reading: problems.length ? null : reading, problems });
  if (!isObject(raw)) { problems.push('the answer must be one JSON object'); return done(null); }
  for (const k of Object.keys(raw)) if (!TOP.includes(k) && k !== 'rival_applies') problems.push(`unknown field ${k}`);
  for (const k of TOP) if (!(k in raw)) problems.push(`missing field ${k}`);
  if (problems.length) return done(null);

  const r = {};
  for (const k of ['can_run', 'health']) { if (typeof raw[k] !== 'boolean') problems.push(`${k}: true or false`); r[k] = raw[k]; }
  r.turn_away = match(raw.turn_away, TURN_AWAY);
  if (!r.turn_away) problems.push(`turn_away: must be one of ${TURN_AWAY.join('|')}`);
  else if (r.can_run === true && r.turn_away !== 'none') problems.push('can_run is true, so turn_away must be none');
  else if (r.can_run === false && r.turn_away === 'none') problems.push('can_run is false, so turn_away must say why');

  r.words = {};
  if (!isObject(raw.words)) problems.push('words: must hold runners, people, thing and outcome');
  else {
    for (const k of Object.keys(raw.words)) if (!WORDS.includes(k)) problems.push(`unknown field words.${k}`);
    for (const k of WORDS) { // a text that is not a study has no words to give
      if (r.can_run === false && (raw.words[k] ?? '') === '') r.words[k] = '';
      else r.words[k] = phrase(raw.words[k], `words.${k}`, LIMITS.word, problems);
    }
  }
  r.retelling = phrase(raw.retelling, 'retelling', LIMITS.retelling, problems);
  r.reason = phrase(raw.reason, 'reason', LIMITS.reason, problems, { digits: false });
  for (const k of ['retelling', 'reason']) {
    const term = r[k].match(JARGON); if (term) problems.push(`${k}: say it without the term "${term[0]}"`);
    if (VERDICT.test(r[k])) problems.push(`${k}: must not say the claim is false, only what else could explain the result`);
  }

  if (r.can_run === false) { // nothing to run, so nothing about a study is kept
    r.study = null; r.seen = { size: 'not_said', yes_percent: null }; r.guessed = []; r.rival_applies = false;
    return done(r);
  }

  if (!isObject(raw.study)) { problems.push('study: must be filled in when can_run is true'); return done(null); }
  const s = r.study = {};
  for (const [k, v] of Object.entries(raw.study)) s[k] = Array.isArray(SCHEMA[k]) ? match(v, SCHEMA[k]) ?? v : v;
  if (s.entry === 'everyone') s.entry_percent = 100;     // unused by the engine: one fixed value
  if (s.outcome === 'score') s.yes_percent = 50;         // likewise
  const bad = validate(s); problems.push(...bad.map(b => `study: ${b}`));
  if (!bad.length) {
    const why = applies(s); r.rival_applies = why === null;
    // A well-designed trial may leave its closest rival impossible. Anywhere else, a believable rival exists and must be chosen.
    if (why && !s.assignment.startsWith('random')) problems.push(`study: rival ${s.rival} cannot happen here because ${why}; choose one that can`);
  }

  if (!isObject(raw.seen)) problems.push('seen: must hold size and yes_percent');
  else {
    for (const k of Object.keys(raw.seen)) if (!['size', 'yes_percent'].includes(k)) problems.push(`unknown field seen.${k}`);
    const size = match(raw.seen.size, SIZES), yes = raw.seen.yes_percent;
    if (!size) problems.push(`seen.size: must be one of ${SIZES.join('|')}`);
    if (yes !== null && !(Number.isInteger(yes) && yes >= 0 && yes <= 100)) problems.push('seen.yes_percent: whole number 0 to 100, or null');
    r.seen = s.outcome === 'yes_no' ? { size: 'not_said', yes_percent: yes } : { size, yes_percent: null };
  }

  if (!Array.isArray(raw.guessed)) problems.push('guessed: must be a list of study field names');
  else {
    const names = new Set();
    for (const g of raw.guessed) {
      const k = match(g, Object.keys(SCHEMA));
      if (!k) problems.push(`guessed: ${JSON.stringify(g)?.slice(0, 40)} is not a study field`); else names.add(k);
    }
    names.delete('rival');                               // always the reader's own pick, never a fact from the text
    if (s.entry === 'everyone') names.delete('entry_percent');
    if (s.outcome === 'score') names.delete('yes_percent');
    if (typeof text === 'string' && Number.isInteger(s.n_per_group) && !sizeIsGrounded(s.n_per_group, text)) names.add('n_per_group');
    r.guessed = GUESSABLE.filter(k => names.has(k));
  }
  return done(r);
}
