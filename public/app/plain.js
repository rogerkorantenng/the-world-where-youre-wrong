// The one sentence shown after a run, the one thing to do next, and the plan to take away. Pure: a study and its verdict in, words out.
// The sentence is never softer than the rule behind it (verdict.js), and never says whether the thing worked.
import { switchOptions, classOptions } from './sim.js';
import { SWITCH, RIVALS, unfair, num } from './words.js';

const LACKS = {
  nobody: 'With nobody to compare with, you can’t tell.',
  chose: 'The two groups may have been different from the start, so you can’t tell.',
  one_class: 'One class or team on each side can’t settle it.',
};
export function verdictLine(kind, { missing, people, study } = {}) {
  if (kind === 'unfair') return LACKS[missing] ?? unfair(missing, people, study).title;
  return {
    survives: 'We tried nine ways to fake this result. None could do it often.',
    together: 'No single thing would fake this often. Several small ones together could.',
    mixed: 'On its own, one thing would rarely fake this. Several together could.',
    this_fails: 'This one alone would rarely fake it. Others could.',
    misses: 'A study like this would often miss something that works.',
    either: 'You’d see this almost as often if it did nothing.',
    unclear: 'This turns up too often by itself to count as proof.',
    depends: 'This could be a false alarm.',
    leans: 'You’d see this more often if it worked, but it can still happen by itself.',
    no_test: LACKS.one_class,
  }[kind];
}

// The likeliest reason, when Claude has not put one in words for this study.
export const maybe = (rival, kind) => kind === 'depends' ? `It hangs on ${RIVALS[rival].hinge}.` : rival === 'many_outcomes' ? 'Maybe it was one lucky result out of several.' : `Maybe ${RIVALS[rival].name[0].toLowerCase()}${RIVALS[rival].name.slice(1)}.`;

// Under the headline after the coin toss. A true story counts results as big as the real one before the toss and any clear improvement after it.
// So `same`, the count before the toss by the later yardstick, goes right beside that headline. Without a size the yardstick never changed.
export const tossWords = ({ now, same, works, weak }) => [
  same == null ? null : ['like', `Like for like: ${num(same)} to ${num(now)}, counting any clear improvement both times.`],
  ['sub', `${same == null ? 'A card means any clear improvement, before and after.' : 'A card now means any clear improvement, big or small.'} Where it works, ${weak ? `only ${num(works)} see one. Not enough yet.` : `${num(works)} still see one.`}`],
].filter(Boolean);

const FIX = { unblinded_marking: 'blind', dropout: 'trace', many_outcomes: 'one_outcome', stopping_early: 'fixed_end' };
const CURE = { knew: 'blind', left: 'trace', many: 'one_outcome', looks: 'fixed_end' };
// What to try next, aimed at whatever spoiled this result. `change` is what the change screen understands; none of these ever makes a study smaller.
export function nextStep(study, { kind, rival, missing }) {
  if (kind === 'survives') return { to: 'done' };
  const has = k => k && switchOptions(study).includes(k), one = has(FIX[rival]) && !['together', 'unfair', 'misses'].includes(kind) ? FIX[rival] : kind === 'unfair' && has(CURE[missing]) ? CURE[missing] : null;
  if (one) return { to: 'change', change: { [one]: true }, label: SWITCH[one] };
  if (!study.assignment.startsWith('random')) return { to: 'toss', change: { compare: 'random' }, label: 'Toss a coin for who gets it' };
  if (['no_test', 'unfair'].includes(kind) && classOptions(study).length > 1) return { to: 'change', change: { classes: 5 }, label: 'Have five classes or teams a side' };
  return { to: 'smallest' };
}

// The best design the search found, as steps somebody could follow on Monday.
export function planSteps(s, w) {
  const two = s.groups !== 'one', n = num(s.n_per_group), it = w.thing || 'it', classes = two && s.classes_per_group > 0, half = classes ? `${num(s.classes_per_group)} classes or teams` : n;
  return [
    two ? `Find ${num(2 * s.n_per_group)} ${w.people}${classes ? `, in ${num(2 * s.classes_per_group)} classes or teams` : ''}. Half get ${it} and half don’t.` : `Find ${n} ${w.people}.`,
    s.assignment === 'random_people' ? `Toss a coin for who gets it, until each side has ${half}.` : s.assignment === 'random_classes' ? `Toss a coin for each class or team, until each side has ${s.classes_per_group}.` : two ? 'Keep the two groups as alike as you can.' : null,
    s.baseline ? `Check the ${w.outcome} before you start, and again at the end.` : `Check the ${w.outcome} at the end, the same way for everyone.`,
    s.marking === 'judged_blind' ? 'Ask someone who doesn’t know who got it to judge the result.' : s.marking === 'judged_not_blind' ? 'If you can, have it judged by someone who doesn’t know who got it.' : null,
    s.dropout_percent === 0 ? 'Count everyone at the end, even the ones who gave up.' : 'Chase up anyone who leaves, and count them too.',
    'Pick your end date and your one main result now. Don’t stop early because it looks good.',
  ].filter(Boolean);
}
