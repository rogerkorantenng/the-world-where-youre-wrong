// Works out how big a published result was from the averages and standard deviations the paper prints. Code does the sum, not the model.
// Only when it is plain what is being compared: exactly two averages, each with its own standard deviation, in the sentence the model quoted.
// sizeFrom(quote, text, study) -> { sd, quote } or null. `quote` is the stretch of the paper that holds the four numbers.
const N = '(-?\\d+(?:\\.\\d+)?)', GAP = '\\s*(?:points?|kg|cm|mm|%|minutes?|min|seconds?|hours?|years?)?\\s*';
const PAIRS = `${N}${GAP}(?:±\\s*(?:SD\\s*)?|,?\\s*[([]?\\s*(?:±\\s*)?(?:SDs?|s\\.d\\.|standard deviations?)\\s*(?:of|=|:|,)?\\s*±?\\s*|[([]\\s*±\\s*)(\\d+(?:\\.\\d+)?)\\s*[)\\]]?`;
const BARE = `${N}\\s*\\((\\d+(?:\\.\\d+)?)\\)`;                          // 12.3 (4.5), only if the paper says that is how it writes them
const ERROR = /standard errors?|\bSEMs?\b|\bSEs?\b|\bS\.E\./i, SPREAD = /\bSDs?\b|\bs\.d\.|standard deviations?/i;
const CHANGE = /\b(?:mean|average|adjusted)\s+(?:change|gain|difference|increase|decrease|reduction|improvement)|\b(?:change|gain|difference)\s+scores?/i;
const TIMES = /\bpre-?(?:test|intervention|training)?\b|\bpost-?(?:test|intervention|training)?\b|\bbefore\b|\bafter\b|\bbaseline\b|\bfollow-?up\b|\bfrom\b/i;
const AT_START = /\bpre-?(?:test|intervention|training)?\b|\bbefore\b|\bbaseline\b|\bfrom\b/i;

// The whole sentence around a quote. A full stop inside a number does not end one.
function sentence(quote, text) {
  const at = text.indexOf(quote); if (at < 0) return quote;
  const end = /[.!?](?=\s+[A-Z(]|\s*$)|\n/g; let a = 0, b = text.length, m;
  while ((m = end.exec(text))) { if (m.index < at) a = m.index + 1; else if (m.index >= at + quote.length - 1) { b = m.index; break; } }
  return text.slice(a, b);
}
function pairsIn(s, bare) {
  const out = [...s.matchAll(new RegExp(PAIRS, 'gi'))]; if (!out.length && bare) out.push(...s.matchAll(new RegExp(BARE, 'g')));
  return out.map(m => ({ mean: +m[1], sd: +m[2], at: m.index, end: m.index + m[0].length }));
}
export function sizeFrom(quote, text, study) {
  if (!quote || study?.outcome !== 'score') return null;
  text = text.normalize('NFC');
  const bare = /(?:mean|average|M)s?\s*[([]\s*(?:±\s*)?(?:SD|standard deviation)s?\s*[)\]]/i.test(text), s = sentence(quote, text), p = pairsIn(s, bare);
  if (p.length !== 2 || p.some(x => !(x.sd > 0)) || ERROR.test(s) || !SPREAD.test(text) || CHANGE.test(s)) return null;      // "±" can also mean a standard error, so the paper must say which
  // One group: the two averages must be two times. Two groups: they must not be, or they could be one group's before and after.
  if (study.groups === 'one' ? !TIMES.test(s) : AT_START.test(s)) return null;
  const sd = Math.round(100 * Math.abs(p[0].mean - p[1].mean) / Math.sqrt((p[0].sd ** 2 + p[1].sd ** 2) / 2)) / 100;
  if (!(sd >= 0.05 && sd <= 4)) return null;
  const words = s.trim(), four = s.slice(p[0].at, p[1].end).trim();
  return { sd, quote: words.length <= 200 ? words : quote.includes(four) ? quote : four.length <= 200 ? four : quote };
}
