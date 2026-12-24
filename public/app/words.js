// Every sentence the page builds from a study. No statistics words here; those live on the How it works page.
import { beats, SIZE } from './sim.js';
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export const num = n => n.toLocaleString('en-GB');
const inTen = x => { const t = Math.round(x * 100); return t < 1 ? 'almost none' : `${t} in 100`; };

// ---- the rival explanations. `reason` is used when the AI has not written one for this story. ----
export const RIVALS = {
  regression_to_mean: {
    name: 'They were picked on a bad day',
    reason: w => `The ${w.people} were picked because their ${w.outcome} stood out. Some were just having an unusual day, so they would have drifted back to normal anyway.`,
    ask: 'How much of an unusual result is just a bad day?', ends: ['Almost none', 'A lot'],
    say: d => `On average they drift ${inTen(d)} parts of the way back to normal, with no help from anyone.`,
    source: 'Our assumption, set wide on purpose. How the drift works is described by Barnett and others (2005).', ours: true,
  },
  confounding: {
    name: 'Something else made the difference',
    reason: (w, s) => s.groups === 'one'
      ? `Something else changed for all the ${w.people} at the same time, and that could be what moved their ${w.outcome}.`
      : `The ${w.people} who got it may differ from the others in some way nobody measured, and that could be what moved their ${w.outcome}.`,
    ask: 'How strong is that something else?', ends: ['No effect', 'Strong'],
    say: d => `On its own it lifts an average person past ${beats(d)} in 100 of the others. Past 50 would be no lift.`,
    source: 'Our assumption. Its middle and lower values follow the limits US education reviewers use for how unequal two groups may be.', ours: true,
  },
  selection: {
    name: 'They started ahead',
    reason: w => `The ${w.people} who got it may have been doing better before it even began.`,
    ask: 'How far ahead did they start?', ends: ['Level', 'Far ahead'],
    say: d => `Before anything happened, an average one of them already beat ${beats(d)} in 100 of the others. Level would be 50.`,
    source: 'Our assumption. Its middle and lower values follow the limits US education reviewers use for how unequal two groups may be.', ours: true,
  },
  maturation: {
    name: 'They would have improved anyway',
    reason: w => `Time passed. The ${w.people} may simply have got better on their own, as most do.`,
    ask: 'How much would they have improved anyway?', ends: ['Not at all', 'A lot'],
    say: d => `With no help at all, an average one of them ends up past ${beats(d)} in 100 of where they all began.`,
    source: null,
  },
  unblinded_marking: {
    name: 'The marker knew',
    reason: w => `Whoever judged the ${w.outcome} knew who had it. People tend to mark kindly when they hope for good news.`,
    ask: 'How kind was the marker?', ends: ['Strictly fair', 'Very kind'],
    say: d => `Marks for the treated ${beats(d) > 50 ? `are nudged up enough to pass ${beats(d)} in 100 of the others` : 'are not nudged at all'}, though nothing real has changed.`,
    source: 'From 16 trials that had both kinds of marker (Hróbjartsson and others, 2013).',
  },
  dropout: {
    name: 'The strugglers left',
    reason: w => `Some ${w.people} left before the end. If the ones doing badly left first, those who stayed look better than they should.`,
    ask: 'Was it mostly the strugglers who left?', ends: ['Left at random', 'Only strugglers'],
    say: d => d < 0.05 ? 'Anyone was as likely to leave as anyone else.' : d < 0.3 ? 'Strugglers were a little more likely to leave.' : d < 0.6 ? 'Strugglers were clearly more likely to leave.' : 'Nearly everyone who left was struggling.',
    source: 'Our assumption. How many left comes from your study.', ours: true,
  },
  many_outcomes: {
    name: 'Enough tries and something works',
    reason: w => `Several things were measured. Check enough of them and one will look better by luck.`,
    ask: 'How different are the things that were measured?', ends: ['All the same', 'Nothing alike'],
    say: d => d < 0.1 ? 'They all move together, so it is really one try.' : d < 0.4 ? 'They mostly move together.' : d < 0.7 ? 'They partly move together.' : 'Each one is nearly a fresh roll of the dice.',
    source: 'Our assumption. How many things were measured comes from your study.', ours: true,
  },
  stopping_early: {
    name: 'You stopped when it looked good',
    reason: w => `The results were checked along the way. Look often enough and there will be a lucky moment to stop.`,
  },
  clustering: {
    name: 'It was the class, not the treatment',
    reason: w => `The ${w.people} came in classes. A class can have a good or bad year together, and that moves everyone in it at once.`,
    ask: 'How much do whole classes differ?', ends: ['Not at all', 'A lot'],
    say: d => `About ${inTen(d)} parts of the spread in results is down to which class someone is in.`,
    source: 'Between published figures for GP surgeries (Adams and others, 2004) and for Texas schools. Yours may differ.',
  },
};
const GROW = {
  recovering: 'Our assumption. We found no single source for how much people recover on their own.',
  adult: 'From studies of adults taking the same test twice (Hausknecht and others, 2007). The two ends are our assumption.',
};
export const sourceOf = s => s.rival === 'maturation' ? GROW[s.population] ?? 'From how much US children of this age gain in reading in a year (Bloom and others, 2008).' : RIVALS[s.rival].source;

// ---- the study as questions, for the check screen ----
export const PEOPLE_AGE = { age5_7: 'children aged 5 to 7', age8_11: 'children aged 8 to 11', age12_17: 'aged 12 to 17', adult: 'adults', recovering: 'people getting over something' };
export const COMPARE = {
  as_is: { one: 'Nobody. Just before and after', everyone_else: 'Everyone else', similar_people: 'People who did not get it' },
  everyone_else: 'Everyone who was not picked',
  similar_people: 'A similar group, not chosen by chance',
  random: 'Toss a coin for who gets it',
};
export const SWITCH = {
  blind: 'Hide who got it from the person judging',
  trace: 'Track down everyone who left',
  one_outcome: 'Name one result in advance and stick to it',
  fixed_end: 'Set the end date before starting',
  by_class: 'Compare whole classes, not single people',
};
export const sizeWords = { small: 'Small', medium: 'Medium', large: 'Large', huge: 'Huge' };
export const sizeSays = k => `an average one now passes ${beats(SIZE[k])} in 100`;

// ---- turned away ----
export const AWAY = {
  nothing_tried: ['We need something that was tried, and what happened next.', 'For example: “I watered half my tomatoes with cold tea and they grew taller.”'],
  no_result: ['What happened in the end?', 'Add one sentence about what you saw, and we can run it.'],
  link_only: ['This one finds two things that go together.', 'We can only build worlds for something that was given, done or changed. If one of your two things was tried on purpose, say who got it and who did not.'],
  too_many_groups: ['You have three or more groups. We can only hold two.', 'Pick the two that matter most and tell us about those.'],
  one_person: ['One person is too few for our stands.', 'We need at least four people, or four of whatever you tried it on.'],
  too_few: ['That is too few to run.', 'We need at least four in each group.'],
  over_time: ['This follows something over many moments in time.', 'We can only hold one before and one after. If you can boil it down to those two, try again.'],
  other: ['Our form can’t hold this study.', 'It isn’t a judgement on your work. We can run “we did this, and that changed” studies with one or two groups.'],
};
export const TROUBLE = {
  empty: 'Write one or two sentences about what you did and what happened.',
  long: 'That is a lot. Can you say it in a few sentences?',
  busy: 'Lots of people are asking right now. Your words are still here. Try again in a minute.',
  off: 'We can’t read new studies right now. You can still fill in your study by hand, or open a true story.',
};

// ---- headlines over the two stands ----
export function headline(kind, { w, n, rival, own }) {
  const you = own ? 'You’d' : 'They’d';
  return {
    survives: own ? 'We couldn’t build a believable world where you’re wrong.' : 'We couldn’t build a believable world where they’re wrong.',
    misses: 'A study like this would often miss a real effect.',
    either: `${you} have seen this almost either way.`,
    unclear: 'This result can’t clearly tell the two worlds apart.',
    depends: 'It depends on one thing nobody checked.',
    leans: `A result like this is ${times(w / Math.max(1, n))} as common in the world where it works.`,
    no_test: 'This study can’t answer the question.',
  }[kind];
}
export const times = r => r >= 20 ? 'more than 20 times' : `about ${Math.round(r)} times`;
export function changeHeadline(kind) {
  return {
    start: 'Can you pull the two worlds apart?',
    tells: 'Now the study can tell the two worlds apart.',
    safe_but_misses: 'Few are fooled now, but many would miss a real effect.',
    worse: 'That fooled more people, not fewer.',
    same: 'That hardly changed who gets fooled.',
    only_some: 'Better, but only if the flaw is mild.',
    fewer: 'Fewer are fooled. Plenty still are.',
    no_test: 'With one class on each side, nobody can tell.',
  }[kind];
}
