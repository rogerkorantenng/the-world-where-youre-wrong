// The follow-up questions and their answers. The page asks them in a fixed order, starting with how many there were (ASK_ORDER in main.js).
// rankQuestions, which lets the engine order them by cards moved, is used only by eval/: there a fixed order did better.
import { SCHEMA, applies, validate } from './engine.js';
import { dial, stand, seenSize } from './sim.js';

const two = { groups: 'similar_people' };
// Each question sets one or more fields. `asks` lists the fields that must be unsaid for it to be worth asking.
export const QUESTIONS = [
  { id: 'compare', asks: ['groups'], answers: [{ groups: 'one', assignment: 'none', baseline: true }, { groups: 'everyone_else', assignment: 'chosen' }, { ...two, assignment: 'chosen' }, { ...two, assignment: 'random_people' }] },
  { id: 'assignment', asks: ['assignment'], only: s => s.groups === 'similar_people', answers: [{ assignment: 'chosen' }, { assignment: 'random_people' }] },
  { id: 'classes', asks: ['classes_per_group'], only: s => s.assignment === 'random_classes', answers: [1, 3, 5, 10].map(n => ({ classes_per_group: n })) },
  { id: 'entry', asks: ['entry'], answers: [{ entry: 'everyone', entry_percent: 100 }, { entry: 'extreme_scores', entry_percent: 25 }] },
  { id: 'n', asks: ['n_per_group'], answers: [10, 30, 100, 300].map(n => ({ n_per_group: n })) },
  { id: 'baseline', asks: ['baseline'], only: s => s.groups !== 'one', answers: [{ baseline: true }, { baseline: false }] },
  { id: 'marking', asks: ['marking'], answers: ['objective', 'judged_blind', 'judged_not_blind'].map(m => ({ marking: m })) },
  { id: 'dropout', asks: ['dropout_percent'], answers: [0, 20, 40].map(d => ({ dropout_percent: d })) },
  { id: 'outcomes', asks: ['outcomes_tested'], answers: [1, 3, 8].map(m => ({ outcomes_tested: m })) },
  { id: 'looks', asks: ['looks'], only: s => s.n_per_group >= 15, answers: [1, 5].map(l => ({ looks: l })) },
  { id: 'weeks', asks: ['weeks'], only: s => s.population.startsWith('age'), answers: [2, 12, 52].map(w => ({ weeks: w })) },
  { id: 'seen', asks: ['seen'], only: s => s.outcome === 'score', answers: ['small', 'medium', 'large'].map(size => ({ _seen: { size } })) },
];
const LUCK = 25;                                                          // cards that luck alone puts up; a rival that cannot happen counts as this
const RUNS = 200;

// unsaid: field names the visitor did not settle. Returns questions, most telling first, each with `cards`:
// how many cards in 1,000, added up over all rivals, change between its answers.
export async function rankQuestions(study, unsaid, { seen, strengths, run = stand } = {}) {
  const open = QUESTIONS.filter(q => q.asks.every(f => unsaid.includes(f)) && (!q.only || q.only(study)));
  const asked = await Promise.all(open.map(async q => {
    const tables = await Promise.all(q.answers.map(async a => {
      const { _seen, ...fields } = a, s = { ...study, ...fields };
      if (validate({ ...s, rival: 'confounding' }).length) return null;
      const min = seenSize(s, _seen ?? seen)?.min;
      return Promise.all(SCHEMA.rival.map(async rival => {
        const x = { ...s, rival }; if (applies(x)) return LUCK;
        const d = dial(x, strengths?.[rival]), r = await run(x, { strength: d ? d.toStrength(d.mid) : 0, min, runs: RUNS, seed: 5 });
        return r.noTest ? 1000 : r.count * 1000 / RUNS;
      }));
    }));
    const live = tables.filter(Boolean);
    const cards = live.length < 2 ? 0 : SCHEMA.rival.reduce((sum, _, i) => { const v = live.map(t => t[i]); return sum + Math.max(...v) - Math.min(...v); }, 0);
    return { id: q.id, asks: q.asks, answers: q.answers.filter((_, i) => tables[i]), cards: Math.round(cards) };
  }));
  return asked.sort((a, b) => b.cards - a.cards);
}
