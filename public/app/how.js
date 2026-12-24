// Fills the tables on the How it works page from the code that does the work, so the two can't disagree.
import { SCHEMA, sizes } from './engine.js';
import { CUT } from './verdict.js';
import { RIVALS, sourceOf } from './words.js';
import { h } from './dom.js';
const PROPER = {
  regression_to_mean: ['Regression to the mean', 'Test-retest reliability'], selection: ['Selection', ''], confounding: ['Confounding, or another event at the same time', ''],
  maturation: ['Maturation, practice or natural recovery', 'For ages 8 to 11 over a year'], unblinded_marking: ['Unblinded assessment', ''], dropout: ['Attrition', 'Correlation between leaving and doing badly'],
  many_outcomes: ['Multiple testing', 'Correlation between outcomes'], stopping_early: ['Optional stopping', ''], clustering: ['Ignored clustering', 'Share of variation between classes'],
};
const s = { weeks: 52, population: 'age8_11' };
document.querySelector('#nine tbody').append(...SCHEMA.rival.map(rival => h('tr', h('td', h('b', RIVALS[rival].name)), h('td', PROPER[rival][0]),
  h('td', rival === 'stopping_early' ? 'No setting. The number of looks is a fact about the study' : `${sizes({ ...s, rival }).join(', ')}${PROPER[rival][1] ? `. ${PROPER[rival][1]}` : ''}`), h('td', sourceOf({ ...s, rival }) ?? 'Nothing to assume'))));
document.querySelector('#cuts').append(...[
  `“Couldn’t”: no more than ${CUT.survives} of 1,000 fooled, even at the strongest believable setting. If that is true of all nine, and of all the ones your study leaves open running at once, we couldn’t build a believable world where you’re wrong. We only say so after a fair comparison: two groups, chance deciding who gets it, and at least ${CUT.classes} classes or teams on each side if people came in classes or teams.`,
  `“Nothing we simulate gets this far, but something else could”: the counts would pass, but the comparison wasn’t fair. We name what’s missing.`,
  `“Nobody can tell”: the counts would pass, but the study has a weakness we won’t clear whatever the counts say. That is fewer than ${CUT.classes} classes or teams on each side, someone judging the result who knew who had it (people rating themselves included), more than ${CUT.left} in 100 dropping out, more than ${CUT.tries} results checked, or more than ${CUT.tries} looks at the results. The reasons for each are in eval/gaps/PASSMARKS.md.`,
  `“Together, these can”: no single explanation fools more than ${CUT.survives}, but all of them at once do. We run them together with each at its weakest, then its middle, then its strongest setting, and we name them.`,
  `“So many times as common”: only said if all of them at once, at their strongest, also fool fewer than ${CUT.unclear * 100}% as many as the study gets right.`,
  `The smallest change has to pass both ways too, each explanation alone and all of them at once, and it has to be a fair comparison.`,
  `“Almost either way”: fooled at least ${CUT.either * 100}% as often as the study is right.`,
  `“Can’t clearly tell”: fooled between ${CUT.unclear * 100}% and ${CUT.either * 100}% as often.`,
  `“Hangs on one thing we don’t know”: below that at the middle setting, but above it at the strongest.`,
  `“Would often miss a real effect”: fewer than ${CUT.misses} of 1,000 see it in the world where it works, or fewer than ${CUT.sees} see any clear improvement when everything else passes.`,
  `When you change the study, a shift of ${CUT.same} cards or fewer is called hardly any change.`,
].map(t => h('li', t)));
