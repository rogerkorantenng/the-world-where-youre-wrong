// Every sentence the page builds from a study. No statistics words here; those live on the How it works page.
import { beats, SIZE } from './sim.js';
import { CUT } from './verdict.js';
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export const num = n => n.toLocaleString('en-GB');
const pct = x => `${Math.round(x * 100)}%`;

// ---- the rival explanations. `reason` is used when the AI has not written one for this story. ----
export const RIVALS = {
  regression_to_mean: {
    name: 'They were picked on a bad day',
    reason: w => `The ${w.people} were picked because their ${w.outcome} stood out. Some were just having an unusual day, so they would have drifted back to normal anyway.`,
    hinge: 'how much of an unusual result is just a bad day',
    ask: 'How much of an unusual result is just a bad day?', ends: ['Almost none', 'A lot'],
    say: d => `On average they drift ${pct(d)} of the way back to normal, with no help from anyone.`,
    source: 'Our assumption, set wide on purpose. How the drift works is described by Barnett and others (2005).', ours: true,
  },
  confounding: {
    name: 'Something else made the difference',
    reason: (w, s) => s.groups === 'one'
      ? `Something else changed for all the ${w.people} at the same time, and that could be what moved their ${w.outcome}.`
      : `The ${w.people} who got it may differ from the others in some way nobody measured, and that could be what moved their ${w.outcome}.`,
    hinge: 'how strong that something else was',
    ask: 'How strong is that something else?', ends: ['No effect', 'Strong'],
    say: d => `On its own it lifts an average person past ${beats(d)} in 100 of the others. Past 50 would be no lift.`,
    source: 'Our assumption. Its middle and lower values follow the limits US education reviewers use for how unequal two groups may be.', ours: true,
  },
  selection: {
    name: 'They started ahead',
    reason: w => `The ${w.people} who got it may have been doing better before it even began.`,
    hinge: 'how far ahead they started',
    ask: 'How far ahead did they start?', ends: ['Level', 'Far ahead'],
    say: d => `Before anything happened, an average one of them already beat ${beats(d)} in 100 of the others. Level would be 50.`,
    source: 'Our assumption. Its middle and lower values follow the limits US education reviewers use for how unequal two groups may be.', ours: true,
  },
  maturation: {
    name: 'They would have improved anyway',
    reason: w => `Time passed. The ${w.people} may simply have got better on their own, as most do.`,
    hinge: 'how much they would have improved anyway',
    ask: 'How much would they have improved anyway?', ends: ['Not at all', 'A lot'],
    say: d => `With no help at all, an average one of them ends up past ${beats(d)} in 100 of where they all began.`,
    source: null,
  },
  unblinded_marking: {
    name: 'The marker knew',
    reason: w => `Whoever judged the ${w.outcome} knew who had it. People tend to mark kindly when they hope for good news.`,
    hinge: 'how kind the marker was',
    ask: 'How kind was the marker?', ends: ['Strictly fair', 'Very kind'],
    say: d => `Marks for the treated ${beats(d) > 50 ? `are nudged up enough to pass ${beats(d)} in 100 of the others` : 'are not nudged at all'}, though nothing real has changed.`,
    source: 'From 16 trials that had both kinds of marker (Hróbjartsson and others, 2013).',
  },
  dropout: {
    name: 'The strugglers left',
    reason: w => `Some ${w.people} left before the end. If the ones doing badly left first, those who stayed look better than they should.`,
    hinge: 'whether it was mostly the strugglers who left',
    ask: 'Was it mostly the strugglers who left?', ends: ['Left at random', 'Only strugglers'],
    say: d => d < 0.05 ? 'Anyone was as likely to leave as anyone else.' : d < 0.3 ? 'Strugglers were a little more likely to leave.' : d < 0.6 ? 'Strugglers were clearly more likely to leave.' : 'Nearly everyone who left was struggling.',
    source: 'Our assumption. How many left comes from your study.', ours: true,
  },
  many_outcomes: {
    name: 'Enough tries and something works',
    reason: w => `Several things were measured. Check enough of them and one will look better by luck.`,
    hinge: 'how different the things measured were',
    ask: 'How different are the things that were measured?', ends: ['All the same', 'Nothing alike'],
    say: d => d < 0.1 ? 'They all move together, so it is really one try.' : d < 0.4 ? 'They mostly move together.' : d < 0.7 ? 'They partly move together.' : 'Each one is nearly a fresh roll of the dice.',
    source: 'Our assumption. How many things were measured comes from your study.', ours: true,
  },
  stopping_early: {
    name: 'You stopped when it looked good',
    reason: w => `The results were checked along the way. Look often enough and there will be a lucky moment to stop.`,
  },
  clustering: {
    name: 'It was the group they were in',
    reason: w => `The ${w.people} came in ready-made groups, like a class, a team or a flower bed. A whole group can do well or badly together, and that moves everyone in it at once.`,
    hinge: 'how much whole groups differ',
    ask: 'How much do whole groups differ?', ends: ['Not at all', 'A lot'],
    say: d => `About ${pct(d)} of the spread in results comes from which group someone is in.`,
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
  by_class: 'Compare group with group, not person with person',
};
// The same changes as short instructions, for the smallest change that would have told you.
export const DO = {
  one_outcome: () => 'name one result in advance', fixed_end: () => 'set the end date before starting', blind: () => 'hide who got it from the person judging',
  by_class: () => 'compare group with group', measure_twice: () => 'measure twice before starting, and count from the second', before_too: () => 'measure before as well as after',
  trace: () => 'track down everyone who left', n2: p => `have twice as many ${p}`, n4: p => `have four times as many ${p}`, n10: p => `have ten times as many ${p}`,
  classes5: () => 'have five classes or teams a side', classes10: () => 'have ten classes or teams a side',
  similar: () => 'add a similar group that doesn’t get it', random: () => 'toss a coin for who gets it',
};
const BIG_FIRST = ['random', 'similar'];                                      // the main change is said first, the number of people after it
export const doing = (ids, people) => [...ids].sort((a, b) => BIG_FIRST.includes(b) - BIG_FIRST.includes(a)).map(id => DO[id](people)).reduce((a, x, i, all) => a + (i === 0 ? '' : i < all.length - 1 ? ', ' : ', and ') + x, '');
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
export const PAPER_AWAY = {
  nothing_tried: ['Nothing was tried on anyone here.', 'The form needs a study where people were given something, did something or went through something, and a result was measured.'],
  link_only: ['This study looks at which things go together.', 'Nobody was given anything, and no two groups were compared, so there is no “it worked” to rebuild.'],
  too_many_groups: ['This study compares three or more groups.', 'The form holds two at most. Squeezing it in would mean running a study that nobody did.'],
  too_few: ['There are fewer than four people in a group.', 'That is too few for our simulator to run.'],
  over_time: ['This study follows people over many dates.', 'The form holds one before and one after.'],
  not_stated: ['The text doesn’t say how many people took part.', 'Without that we’d be making the study up. If the number is elsewhere in the paper, add that part.'],
  no_result: ['There is no result in this text yet.', 'We can only test a result that somebody saw.'],
  other: ['This study has a shape our form can’t hold.', 'That says nothing about how good it is. The form holds one before and after, or two groups.'],
};
export const FOUND = {
  own: { as_claimed: 'It got better', no_difference: 'It made no difference', opposite: 'It got worse' },
  paper: { as_claimed: 'What they were looking for', no_difference: 'No clear difference', opposite: 'The opposite' },
};
// This page asks whether a good result could be a false alarm. Without a good result there is nothing for it to ask.
export const NOT_WORKED = {
  no_difference: ['We can’t test “it made no difference”.', 'This page asks one thing: could a good result have turned up anyway? Without a good result there’s nothing to ask. A small study can also miss something real, and we don’t check for that here.'],
  opposite: ['We can’t test “it got worse”.', 'This page only checks whether a good result could have turned up anyway. We’d rather stop here than pretend yours was one.'],
  parts: ([a, b]) => { const x = document.createElement('b'); x.textContent = a; return [x, ' ', b]; },
};
export const TROUBLE = {
  empty: 'Write one or two sentences about what you did and what happened.',
  long: 'That is too long for us to read. Try a shorter piece.',
  busy: 'Lots of people are asking right now. Your words are still here. Try again in a minute.',
  empty_paper: 'We need a bit more than that. Paste the abstract and the methods section.',
  off_paper: 'We can’t read new papers right now. You can open one of the listed ones, or fill in the form yourself.',
  off: 'We can’t read new studies right now. You can still fill in your study by hand, or open a true story.',
};

// ---- why a rival can't happen in this study ----
export function blockedWhy(rival, s) {
  return {
    regression_to_mean: s.entry === 'extreme_scores' ? 'Nothing was measured before it began, so our form can’t run this one.' : 'Nobody was picked for having an unusual result.',
    maturation: 'Both groups had the same time to improve, so time can’t open a gap between them.',
    selection: s.assignment.startsWith('random') ? 'Chance decided who got it, so nobody was picked to start ahead.' : 'There is only one group, so nobody could start ahead of anyone.',
    confounding: 'Chance decided who got it, so any hidden difference was shared out between both groups.',
    unblinded_marking: s.marking === 'judged_blind' ? 'Whoever judged the result didn’t know who had it.' : 'The result didn’t rest on anyone’s judgement.',
    dropout: 'Nobody left.',
    many_outcomes: 'Only one result was named.',
    stopping_early: 'The results were looked at once, at the end.',
    clustering: s.groups === 'one' ? 'There is only one group.' : 'Nobody came in ready-made groups, like classes or teams.',
  }[rival] ?? 'It can’t happen in this design.';
}
export const times = r => r >= 20 ? 'more than 20 times' : r >= 9.5 ? `about ${Math.round(r)} times` : `about ${Math.round(r)} times`;

// ---- headlines over the two stands ----
// Nothing we simulate reaches the result, but the study has a weakness that rules out an all-clear. Named, not hidden.
export const unfair = (missing, people = 'people', s = {}) => ({
  title: {
    one_class: changeHeadline('no_test'),
    few_classes: `With only ${s.classes_per_group === 2 ? 'two' : 'three'} classes or teams on each side, nobody can tell.`,
    knew: 'When the result is judged by someone who knew who had it, nobody can tell.',
    left: `With ${s.dropout_percent} in 100 gone before the end, nobody can tell.`,
    many: `With ${s.outcomes_tested} results checked, nobody can tell a real one from a lucky one.`,
    looks: `With ${s.looks} looks at the results, nobody can tell a real one from a lucky one.`,
  }[missing] ?? 'Nothing we simulate gets this far, but something else could.',
  why: {
    nobody: `There was nobody to compare the ${people} with. Anything else that happened in that time would look just the same.`,
    chose: 'Chance didn’t decide who got it, so the two groups may have been different in ways nobody measured.',
    one_class: 'Anything special about one class or team would look just like a result.',
    few_classes: 'With so few classes or teams, luck alone could easily put the better ones on one side.',
    knew: 'Whoever judged the result knew who had it, or people rated themselves. In trials that tested this, knowing made the result look better than it was, sometimes by more than we simulate.',
    left: 'If the ones doing badly were more likely to go, the rest would look better whether it worked or not.',
    many: 'Check enough things and luck alone makes one of them look good.',
    looks: 'Look often enough and luck alone gives a good moment to stop.',
  }[missing],
});
// What the search for the smallest change asks for as well, when the study has one of these.
const same = ', but the same weakness is still there';
export const STILL = { few_classes: same, knew: same, left: same, many: same, looks: same };
export const ALSO = {
  few_classes: `It also needs at least ${CUT.classes} classes or teams on each side. `,
  knew: 'It also needs the result judged by someone who doesn’t know who had it. ', left: `It also can’t lose more than ${CUT.left} in 100 before the end. `,
  many: `It also can’t check more than ${CUT.tries} results. `, looks: `It also can’t look at the results more than ${CUT.tries} times. `,
};
export const weak = works => `Where it works, only ${works.toLocaleString('en-GB')} of 1,000 see any clear improvement. We ask for at least ${CUT.sees}.`;
export const allOf = n => n === 2 ? 'both' : `all ${['', '', '', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n]}`;
const lower = s => s[0].toLowerCase() + s.slice(1);
export const names = xs => new Intl.ListFormat('en-GB').format(xs.map(r => `“${lower(RIVALS[r].name)}”`));
export function headline(kind, { w, n, own, hinge, many }) {
  const them = own ? 'you’re' : 'they’re', you = own ? 'You’d' : 'They’d';
  return {
    survives: `We couldn’t build a believable world where ${them} wrong.`,
    together: `No single explanation does this alone. Together, these ${many} can.`,
    mixed: `On its own, this rarely does it. Together, ${many} explanations can.`,
    this_fails: 'This explanation isn’t strong enough.',
    misses: 'A study like this would often miss a real effect.',
    either: `${you} have seen this almost either way.`,
    unclear: 'This result can’t clearly tell the two worlds apart.',
    depends: `It hangs on ${hinge}.`,
    leans: `A result like this is ${times(w / Math.max(1, n))} as common where it works.`,
    no_test: 'This study can’t answer the question.',
  }[kind];
}
export const changeHeadline = kind => ({
  start: 'Can you pull the two worlds apart?',
  tells: 'This explanation no longer fools them.',
  safe_but_misses: 'Few are fooled now, but many would miss a real effect.',
  worse: 'That fooled more people, not fewer.',
  same: 'That hardly changed who gets fooled.',
  bigger: 'A bigger unfair study is still unfair.',
  mixed_left: 'No single explanation fools them now. Together, they still could.',
  still_sound: 'Nothing we simulate fools this one either.',
  only_some: 'Better, but only if the flaw is mild.',
  fewer: 'Fewer are fooled. Plenty still are.',
  no_test: 'With one class or team on each side, nobody can tell.',
})[kind];

// ---- the follow-up questions ----
export const ASK = {
  compare: { q: w => `Did you compare the ${w.people} with anyone?`, a: ['No, just before and after', 'Yes, with everyone else', 'Yes, with a similar group who didn’t get it', 'Yes, and chance decided who got it'] },
  classes: { q: () => 'How many classes or teams were in each group?', a: ['One', 'About three', 'About five', 'Ten or more'] },
  assignment: { q: () => 'Who decided who got it?', a: ['They chose, or somebody chose for them', 'Chance, like a coin toss'] },
  entry: { q: w => `Were the ${w.people} picked because they were doing unusually badly or well?`, a: ['No', 'Yes'] },
  n: { q: (w, s) => `Roughly how many ${w.people} were there${s.groups === 'one' ? '' : ' in each group'}?`, a: ['About 10', 'About 30', 'About 100', '300 or more'] },
  baseline: { q: w => `Did you check the ${w.outcome} before it began as well?`, a: ['Yes, before and after', 'No, only after'] },
  marking: { q: w => `How was the ${w.outcome} worked out?`, a: ['By a test, a count or a machine', 'By someone who didn’t know who had it', 'By someone who knew'] },
  dropout: { q: w => `Did any ${w.people} drop out along the way?`, a: ['No', 'About 1 in 5', 'About 2 in 5'] },
  outcomes: { q: () => 'How many different things did you check for a change?', a: ['Just the one', 'Two or three', 'Lots'] },
  looks: { q: () => 'When did you look at the results?', a: ['Once, at the end', 'Several times along the way'] },
  weeks: { q: () => 'How long was it between the first look and the last?', a: ['A couple of weeks', 'About a term', 'About a year'] },
  seen: { q: w => `How big was the change in ${w.outcome}?`, a: ['Small. You had to look for it', 'Medium. You’d notice', 'Large. Nobody could miss it'] },
};
