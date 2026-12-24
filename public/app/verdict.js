// Decides which plain sentence fits the counts. All cut-offs live here and are printed on the How it works page.
export const CUT = {
  survives: 50,     // at most this many fooled, even at the strongest believable setting: no believable rival world
  misses: 500,      // fewer than this many see a real effect: the study would often miss it
  either: 0.6,      // fooled at least 0.6 times as often as right: "almost either way"
  unclear: 0.2,     // between 0.2 and 0.6: "can't clearly tell"
  same: 30,         // a change of up to 30 cards is not called a change
  left: 20,         // more than this many in 100 dropped out: no all-clear, whatever the counts
  classes: 4,       // fewer classes or teams than this on each side: the same
  tries: 5,         // more than this many results checked, or looks at the results: the same
  sees: 800,        // at least this many see a real effect: the changed study can tell the worlds apart
};

// n, w: cards up where it does nothing / where it works, at the current setting.
// lo, hi: cards up where it does nothing at the weakest and strongest believable setting.
export function judge({ n, w, lo, hi, noTest }) {
  if (noTest) return 'no_test';
  if (hi <= CUT.survives && n <= CUT.survives) return w < CUT.misses ? 'misses' : 'survives';
  if (w === 0) return 'unclear';
  const r = n / w;
  if (r >= CUT.either) return 'either';
  if (r >= CUT.unclear) return 'unclear';
  return hi / w >= CUT.unclear ? 'depends' : 'leans';
}
export function judgeChange({ n0, w0, n, w, hi, noTest, touched }) {
  if (!touched) return 'start';
  if (noTest) return 'no_test';
  if (n <= CUT.survives && hi <= CUT.survives) return w >= CUT.sees ? 'tells' : 'safe_but_misses';
  if (n > n0 + CUT.same) return 'worse';
  if (Math.abs(n - n0) <= CUT.same) return n <= CUT.survives ? 'only_some' : 'same';
  return n <= CUT.survives ? 'only_some' : 'fewer';
}
