// Our own wording for the true stories. Written by us from the sources in data/stories.json, not by the AI.
export const COPY = {
  florida: {
    retelling: 'Florida gave its 100 weakest schools an extra hour of reading. Scores rose.',
    words: { runners: 'states', people: 'schools', thing: 'the extra hour', outcome: 'reading scores' },
    truth_title: 'They should have risen 7.1 points anyway. They rose 7.7.',
    happened: ['That is what the people who studied it worked out for schools with scores this low. So the rise couldn’t tell anyone whether the extra hour helped.',
      'Two years later, other researchers compared schools that had just missed the list with schools that had just made it. That is a much fairer test, and it found that the extra hour did help a little in its first year.'],
    fairness: 'A weak result is not proof that something failed. It only means you need a better test.',
    rebuild: { rival: 'regression_to_mean', scale: 22.31, text: n => `In our world where the extra hour does nothing, schools picked this way rise ${n} points on average. The report expected 7.1 and saw 7.7. We built this after reading the report, using its own figures, so it is a reconstruction and not a prediction.` },
    reasons: {
      regression_to_mean: 'Florida picked the schools with the lowest scores in one year. Some of them were just having a bad year, so their scores would have come back up anyway.',
      confounding: 'Something else changed for all 100 schools that year, like a new head teacher or an easier test, and that is what moved the scores.',
      maturation: 'Reading scores may have been going up everywhere in Florida that year, extra hour or not.',
    },
  },
  wellness: {
    retelling: 'A university offered staff a wellness programme. People who joined ran more races.',
    words: { runners: 'employers', people: 'staff', thing: 'the programme', outcome: 'race entries' },
    truth_title: 'The same study had a fair test inside it. It found almost nothing.',
    reasons: {
      selection: 'Nobody made staff join. The ones who did may have been keener runners before it even began.',
      confounding: 'People who joined may differ in some way nobody measured, like having more free time, and that is what got them running.',
    },
  },
  camden: {
    retelling: 'Camden gave its most frequent hospital patients extra care. Many stopped coming back.',
    words: { runners: 'hospital teams', people: 'patients', thing: 'the extra care', outcome: 'hospital stays' },
    truth_title: 'They ran a fair test. The other patients improved just as much.',
    reasons: {
      regression_to_mean: 'The patients were picked at the worst point in their lives. A bad spell usually passes, so many would have stayed out of hospital anyway.',
      confounding: 'Something else changed for all the patients at the same time, and that is what kept them out of hospital.',
      maturation: 'People recover. Many of these patients may simply have got better with time.',
    },
  },
  streptomycin: {
    retelling: 'In 1948, doctors drew lots for a new tuberculosis drug. More of those who got it lived.',
    words: { runners: 'medical teams', people: 'patients', thing: 'the drug', outcome: 'survival' },
    truth_title: 'It did help. This trial became the model for a fair test.',
    reasons: { maturation: 'Some patients get better without any drug. But that happens in both groups, so it can’t open a gap between them.' },
  },
  masked: {
    retelling: 'Doctors tried a new treatment for multiple sclerosis. By their scores, it helped.',
    words: { runners: 'medical teams', people: 'patients', thing: 'the treatment', outcome: 'scores' },
    truth_title: 'A second doctor, who didn’t know who had what, saw no clear difference.',
    reasons: { unblinded_marking: 'The doctor giving the scores knew who had been treated. People tend to score kindly when they hope for good news.' },
  },
  chocolate: {
    retelling: 'People on a diet ate a bar of dark chocolate a day. They lost weight faster.',
    words: { runners: 'research teams', people: 'people', thing: 'the chocolate', outcome: 'weight loss' },
    truth_title: 'It was a trap, set by a journalist to see who would check.',
    reasons: { many_outcomes: 'They measured 18 different things. Check enough of them and one will look better by luck.' },
  },
};
