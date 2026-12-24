// The study as plain questions. Used to check what the AI read, or to fill the form in by hand.
import { SIZE, beats } from './sim.js';
import { cap } from './words.js';
const opt = o => Object.entries(o);
export const ROWS = [
  { key: 'groups', q: () => 'Compared with whom?', pick: opt({ one: 'Nobody, just before and after', similar_people: 'A similar group who didn’t get it', everyone_else: 'Everyone else' }) },
  { key: 'assignment', show: s => s.groups === 'similar_people', q: () => 'Who decided who got it?', pick: opt({ chosen: 'They chose, or someone chose for them', random_people: 'Chance, person by person', random_classes: 'Chance, whole classes or teams at a time' }) },
  { key: 'n_per_group', q: (w, s) => `How many ${w.people}${s.groups === 'one' ? '' : ' in each group'}?`, min: 4, max: 5000 },
  { key: 'entry', q: () => 'Picked for an unusual result?', pick: opt({ everyone: 'No', extreme_scores: 'Yes, for a very low or high one' }) },
  { key: 'entry_percent', show: s => s.entry === 'extreme_scores', q: () => 'Out of every 100, how many were unusual enough to be picked?', min: 5, max: 100 },
  { key: 'outcome', q: w => `What kind of result was it?`, pick: opt({ score: 'A score or an amount', yes_no: 'Yes or no for each one' }) },
  { key: 'seen', show: s => s.outcome === 'score', q: w => `How big was the change in ${w.outcome}?`, pick: [['not_said', 'Not sure'], ...['small', 'medium', 'large', 'huge'].map(k => [k, `${cap(k)}: an average one now passes ${beats(SIZE[k])} in 100`])] },
  { key: 'yes_percent', show: s => s.outcome === 'yes_no', q: () => 'Out of 100 without it, how many would get the good result?', min: 2, max: 98 },
  { key: 'seen_yes', show: s => s.outcome === 'yes_no', q: () => 'And out of 100 with it? (0 if not sure)', min: 0, max: 100 },
  { key: 'baseline', show: s => s.groups !== 'one', q: () => 'Measured before it began, as well as after?', pick: [['true', 'Yes'], ['false', 'No, only after']] },
  { key: 'marking', q: () => 'Who worked out the result?', pick: opt({ objective: 'A test, a count or a machine', judged_blind: 'Someone who didn’t know who had it', judged_not_blind: 'Someone who knew who had it, or they rated themselves' }) },
  { key: 'weeks', q: () => 'How many weeks from start to finish?', min: 0, max: 260 },
  { key: 'population', q: () => 'Who were they?', pick: opt({ adult: 'Adults, or anything not listed', age5_7: 'Children of 5 to 7', age8_11: 'Children of 8 to 11', age12_17: 'Children of 12 to 17', recovering: 'People getting over something' }) },
  { key: 'dropout_percent', q: () => 'Out of 100, how many dropped out before the end?', min: 0, max: 70 },
  { key: 'outcomes_tested', q: () => 'How many different results were checked?', min: 1, max: 20 },
  { key: 'looks', q: () => 'How many times were the results looked at?', min: 1, max: 20 },
  { key: 'classes_per_group', show: s => s.groups !== 'one', q: (w, s) => `How many classes or teams in each group?${s.assignment === 'random_classes' ? '' : ' (0 if none)'}`, min: 0, max: 500 },
];
export const BLANK = {
  can_run: true, turn_away: 'none', health: false, retelling: '', claims: [],
  words: { runners: 'people', people: 'people', thing: '', outcome: 'result' },
  study: { n_per_group: 30, groups: 'one', assignment: 'none', entry: 'everyone', entry_percent: 100, baseline: true, outcome: 'score', yes_percent: 50, marking: 'objective', weeks: 6, population: 'adult', dropout_percent: 0, outcomes_tested: 1, looks: 1, classes_per_group: 0 },
  seen: { size: 'not_said', yes_percent: 0 }, from: {},
};
// When chance picked whole classes, how many there were decides whether the comparison is fair, so it is never assumed.
export const needsClasses = s => s.assignment === 'random_classes';
// Keep the answers consistent with each other after one is changed.
export function settle(s) {
  s = { ...s };
  if (s.groups === 'one') { s.assignment = 'none'; s.baseline = true; s.classes_per_group = 0; }
  else if (s.groups === 'everyone_else') s.assignment = 'chosen';
  else if (s.assignment === 'none') s.assignment = 'chosen';
  if (s.assignment === 'random_classes' && s.classes_per_group < 1) s.classes_per_group = 1;      // nobody has said, so take the least: no fair test
  if (s.entry === 'everyone') s.entry_percent = 100; else if (s.entry_percent === 100) s.entry_percent = 25;
  s.classes_per_group = Math.min(s.classes_per_group, s.n_per_group);
  if (s.looks > 1) s.looks = Math.max(1, Math.min(s.looks, Math.floor(s.n_per_group / 3)));
  return s;
}
