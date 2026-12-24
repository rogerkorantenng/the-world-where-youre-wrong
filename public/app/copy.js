// Our own wording for the true stories. Written by us from the sources in data/stories.json, not by the AI.
export const COPY = {
  florida: {
    retelling: 'Florida gave its 100 weakest schools an extra hour of reading. Scores rose.',
    words: { runners: 'states', people: 'schools', thing: 'the extra hour', outcome: 'reading scores' },
    truth_title: 'The honest answer was “can’t tell”.',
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
};
