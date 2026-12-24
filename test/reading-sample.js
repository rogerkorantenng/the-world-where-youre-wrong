// A made-up text and a hand-written reading of it, for the tests only.
export const TEXT = 'I run a club and took my twelve slowest runners. We did hill sprints for six weeks and their 5k times dropped from 31 minutes to 27.';
export const reading = () => ({
  can_run: true, turn_away: 'none',
  words: { runners: 'coach', people: 'runners', thing: 'hill sprints', outcome: '5k times' },
  claims: ['hill sprints cut 5k times'], retelling: 'You gave your slowest runners hill sprints. Their times dropped.', health: false,
  study: { n_per_group: 12, groups: 'one', assignment: 'none', entry: 'extreme_scores', entry_percent: 25, baseline: true, outcome: 'score', yes_percent: 50, marking: 'objective', weeks: 6, population: 'adult', dropout_percent: 0, outcomes_tested: 1, looks: 1, classes_per_group: 0 },
  seen: { size: 'large', yes_percent: 0 },
  from: { n_per_group: 'my twelve slowest runners', groups: '', assignment: '', entry: 'slowest runners', entry_percent: '', baseline: 'dropped from 31 minutes', outcome: '5k times', yes_percent: '', marking: '5k times', weeks: 'for six weeks', population: '', dropout_percent: '', outcomes_tested: '', looks: '', classes_per_group: '', seen: 'dropped from 31 minutes to 27' },
});
