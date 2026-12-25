// Checks one reading, wherever it came from: a live answer, a saved file or stories.json. No Node APIs.
// check(raw, text, claim?, kind?) -> { ok, reading, problems }
//   text     : what the visitor wrote. Every quote in `from` is looked up in it.
//   claim    : the claim the visitor asked to have read, if they picked one. It must come back first in `claims`.
//   reading  : tidied copy, or null if not ok. Enum spelling is fixed, unused values are reset, and a quote that is
//              not really in the text becomes '' ("you didn't say"). A study that was turned away has study: null.
//   problems : plain sentences that can be sent back to the model.
// Quotes in `from` are the visitor's own characters: show them with textContent, never as HTML.
import { SCHEMA, validate, applies } from '../public/app/engine.js';
import { cancelled } from '../public/app/lineup.js';
import { READING_SCHEMA, PAPER_SCHEMA, TELL_SCHEMA, RIVALS, TURN_AWAY, PAPER_AWAY, FOUND, SIZES, WORDS, FIELDS, SOURCED as STORY } from './schema.js';

// What we accept. The prompts ask for less (40, 90 and 120), but a model can't count its own letters, and a good reading is not refused over a few.
export const LIMITS = { word: 60, claims: 3, claim: 120, retelling: 400, quote: 200, say: 200 };
const MARKUP = /[<>{}[\]`*_#|\\]|https?:|www\.|&\w+;|[\u0000-\u001f\u007f]/i;
// The retelling repeats the story. These words would be a comment on it, unless the visitor used them first.
const COMMENT = /\b(bias(ed|es)?|confound\w*|flaw\w*|unreliable|unproven|inconclusive|p-?values?|statistic\w*|significan\w*|correlat\w*|sample size)\b/i;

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
    else if (w === 'couple' || w === 'pair') v = 2;
    else if (/^dozens?$/.test(w)) v = 12 * (last || 1);
    else if (w === 'hundred' || w === 'hundreds') v = 100 * (last || 1);
    else if (w === 'thousand' || w === 'thousands') v = 1000 * (last || 1);
    if (v !== null) found.add(v);
    last = v;
  }
  return [...found];
}
// Does this quote hold an amount? "my year 5 class" and "one of my groups" do not.
export function holdsAmount(quote) {
  return numbersIn(quote.replace(/\b(years?|grades?|aged?|ages|weeks?|terms?|day|set|form)[ -]?\d+/gi, ' ')).some(n => n >= 2);
}

// The visitor's own characters for a quote, or '' if it is not in the text. Case, spacing, dashes and quote marks may differ.
export function findQuote(quote, text) {
  const words = quote.normalize('NFC').replace(/^[\s"'“”‘’.,;:…]+|[\s"'“”‘’.,;:…]+$/g, '').split(/\s+/).filter(Boolean);
  if (!/[\p{L}\p{N}]/u.test(words.join(''))) return '';
  const pattern = words.map(w => w.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/['‘’]/g, "['‘’]").replace(/["“”]/g, '["“”]').replace(/[-‐‑–—]/g, '[-‐‑–—]')).join('\\s+');
  return text.normalize('NFC').match(new RegExp(`(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])`, 'iu'))?.[0] ?? '';
}

function phrase(value, name, max, problems) {
  if (typeof value !== 'string') { problems.push(`${name}: must be text`); return ''; }
  const s = value.trim().replace(/[ \u00a0]+/g, ' ');
  if (!s) problems.push(`${name}: must not be empty`);
  if (s.length > max) problems.push(`${name}: ${s.length} characters, the most allowed is ${max}`);
  if (MARKUP.test(s)) problems.push(`${name}: plain words only, no markup, links or line breaks`);
  return s;
}

function sameKeys(value, keys, name, problems) {
  if (!isObject(value)) { problems.push(`${name}: must be an object with ${keys.join(', ')}`); return false; }
  const dot = name === 'the answer' ? '' : `${name}.`, before = problems.length;
  for (const k of Object.keys(value)) if (!keys.includes(k)) problems.push(`unknown field ${dot}${k}`.slice(0, 80));
  for (const k of keys) if (!(k in value)) problems.push(`missing field ${dot}${k}`);
  return problems.length === before;
}

// The name of a failed check, safe to log: field names, fixed words and limits only, never anything a visitor or the model wrote.
export function checkName(problem) {
  if (/^study: /.test(problem)) return problem.replace(/^(study: unknown field).*/, '$1');
  const field = problem.match(/^(?:words|from|seen|study)\.[a-z_]+|^(?:can_run|turn_away|health|claims|retelling|found|words|from|seen)\b/)?.[0];
  const kind = [[/characters/, 'too long'], [/not be empty/, 'empty'], [/no markup/, 'markup'], [/without the word/, 'comment word'], [/the visitor chose/, 'not the chosen claim'], [/at most \d/, 'too many'], [/must be one of/, 'not an allowed value'], [/^missing/, 'missing field'], [/^unknown/, 'unknown field'], [/valid JSON/, 'not JSON'], [/so turn_away/, 'disagrees with can_run']].find(([r]) => r.test(problem))?.[1] ?? 'wrong type';
  return field ? `${field} ${kind}` : kind;
}
const plain = s => s.trim().toLowerCase().replace(/[\s.]+/g, ' ').trim();

export function check(raw, text, claim, kind = 'story') {
  const paper = kind === 'paper', tell = kind === 'tell', TOP = Object.keys((paper ? PAPER_SCHEMA : tell ? TELL_SCHEMA : READING_SCHEMA).properties), AWAY = paper ? PAPER_AWAY : TURN_AWAY, SOURCED = paper || tell ? [...STORY, 'found'] : STORY;
  if (typeof text !== 'string') throw new TypeError('check(reading, text): the text is needed to look up the quotes');
  const problems = [], done = r => ({ ok: problems.length === 0, reading: problems.length ? null : r, problems });
  if (!sameKeys(raw, TOP, 'the answer', problems)) return done();

  const r = {};
  for (const k of ['can_run', 'health']) if (typeof raw[k] !== 'boolean') problems.push(`${k}: true or false`);
  r.can_run = raw.can_run;
  r.turn_away = match(raw.turn_away, AWAY);
  if (!r.turn_away) problems.push(`turn_away: must be one of ${AWAY.join('|')}`);
  else if (r.can_run === true && r.turn_away !== 'none') problems.push('can_run is true, so turn_away must be none');
  else if (r.can_run === false && r.turn_away === 'none') problems.push('can_run is false, so turn_away must say why');

  r.words = {};
  if (sameKeys(raw.words, WORDS, 'words', problems)) for (const k of WORDS)
    r.words[k] = r.can_run === false && raw.words[k] === '' ? '' : phrase(raw.words[k], `words.${k}`, LIMITS.word, problems);
  r.claims = [];
  if (!Array.isArray(raw.claims)) problems.push('claims: must be a list');
  else {
    for (const c of raw.claims) {
      const p = phrase(c, 'claims', LIMITS.claim, problems);
      if (!r.claims.some(x => plain(x) === plain(p))) r.claims.push(p);
    }
    if (r.claims.length > LIMITS.claims) problems.push(`claims: at most ${LIMITS.claims}`);
    if (r.can_run === true && !r.claims.length) problems.push('claims: needs at least the claim that was read into the form');
    if (r.can_run === true && claim && r.claims.length && plain(r.claims[0]) !== plain(claim)) problems.push(`claims: the first must be the one the visitor chose, word for word: ${claim}`);
  }
  r.retelling = phrase(raw.retelling, 'retelling', LIMITS.retelling, problems);
  const term = r.retelling.match(COMMENT)?.[0];
  if (term && !text.toLowerCase().includes(term.toLowerCase())) problems.push(`retelling: only repeat what they told you, without the word "${term}"`);
  r.health = raw.health;
  if ((paper || tell) && !(r.found = match(raw.found, FOUND))) problems.push(`found: must be one of ${FOUND.join('|')}`);

  if (r.can_run === false) {                             // nothing to run, so nothing about a study is kept
    r.study = null; if (tell) r.rival = null; r.seen = { size: 'not_said', yes_percent: 0 }; r.from = Object.fromEntries(SOURCED.map(k => [k, '']));
    return done(r);
  }

  const s = r.study = {}, unsaid = [];
  if (sameKeys(raw.study, FIELDS, 'study', problems)) {
    for (const k of FIELDS) s[k] = Array.isArray(SCHEMA[k]) ? match(raw.study[k], SCHEMA[k]) ?? raw.study[k] : raw.study[k];
    if (s.entry === 'everyone') s.entry_percent = 100;   // unused by the engine: one fixed value
    else if (s.entry_percent === 100) { s.entry_percent = 25; unsaid.push('entry_percent'); }   // picked for being unusual, so it can't be everyone: use the form's ordinary value and ask
    if (s.outcome === 'score') s.yes_percent = 50;       // likewise
    const bad = validate({ ...s, rival: 'maturation' }); // the engine wants a rival; this one adds no rule of its own
    problems.push(...bad.map(b => `study: ${b}`));
  }

  if (sameKeys(raw.seen, ['size', 'yes_percent'], 'seen', problems)) {
    const size = match(raw.seen.size, SIZES), yes = raw.seen.yes_percent;
    if (!size) problems.push(`seen.size: must be one of ${SIZES.join('|')}`);
    if (!Number.isInteger(yes) || yes < 0 || yes > 100) problems.push('seen.yes_percent: whole number 0 to 100, 0 if not said');
    r.seen = s.outcome === 'yes_no' ? { size: 'not_said', yes_percent: yes } : { size, yes_percent: 0 };
  }

  if (sameKeys(raw.from, SOURCED, 'from', problems)) {
    r.from = {};
    for (const k of SOURCED) {
      const q = raw.from[k];
      if (typeof q !== 'string') problems.push(`from.${k}: must be text`);
      else if (q.length > LIMITS.quote) problems.push(`from.${k}: ${q.length} characters, quote only the few words that matter (at most ${LIMITS.quote})`);
      else r.from[k] = findQuote(q, text);
    }
    if (tell && !['groups', 'entry', 'outcome', 'marking', 'baseline'].some(k => r.from[k])) problems.push('from: nearly every quote is empty. Go through the fields again and copy out the words that settle groups, entry, outcome, marking and baseline');
    if (s.entry === 'everyone') r.from.entry_percent = '';
    if (s.outcome === 'score') r.from.yes_percent = '';
    for (const k of unsaid) r.from[k] = '';
    if (r.from.n_per_group && !holdsAmount(r.from.n_per_group)) r.from.n_per_group = ''; // "my class" does not say how many
    if (r.seen && !r.from.seen) r.seen = { size: 'not_said', yes_percent: 0 };      // a result needs words behind it
    // How big the change was is for the visitor to say. A paper often gives several, and the quoted one may be for only some of the people.
    if (paper && r.seen) r.seen.size = 'not_said';
    if ((paper || tell) && r.found !== 'not_said' && !r.from.found) r.found = 'not_said';
    if (r.seen && r.seen.size === 'not_said' && r.seen.yes_percent === 0) r.from.seen = '';
  }
  if (tell && sameKeys(raw.rival, ['name', 'because', 'say'], 'rival', problems)) {
    const name = match(raw.rival.name, RIVALS), quoted = typeof raw.rival.because === 'string' ? findQuote(raw.rival.because, text) : '';
    if (!name) problems.push(`rival.name: must be one of ${RIVALS.join('|')}`);
    const say = name === 'none' || !name ? '' : phrase(raw.rival.say, 'rival.say', LIMITS.say, problems);
    // Kept only if the words are really theirs and the study leaves it open. Otherwise the page shows the one code finds strongest.
    r.rival = name && name !== 'none' && quoted && problems.length === 0 && !applies({ ...s, rival: name }) && !cancelled(s, name) ? { name, because: quoted, say } : null;
  }
  return done(r);
}
