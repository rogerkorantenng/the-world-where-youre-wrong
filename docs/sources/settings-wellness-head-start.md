# Wellness: using the measured head start

Written and committed before the line-up was run with these settings.

**Why the setting changed.** The first run used our default range for a head start (0.05, 0.25, 0.5). The paper measured the head start on this very outcome, so a default has no place here. A reviewer of the first version pointed this out.

**What we already knew.** This is not a blind choice. While checking the first run we had counted single strengths: 74 fooled of 1,000 at 0.45, 173 at 0.48, 275 at 0.50, 601 at 0.55 and 896 at 0.60. The first run and those counts stay in `settings-wellness.md`.

**Source.** "the share of screening participants who had previously participated in one of the Illinois Marathon/5K/10K running events is 8.9 percentage points larger than the share among nonparticipants" (section IV.B). The authors' public data give the two shares for 2014 to 2016: 290 of 1,848 (15.69%) and 99 of 1,452 (6.82%).

**Calculation.** z(p) is the normal quantile. Head start = z(0.1569) - z(0.0682) = -1.007 + 1.489 = 0.482. Standard error of each z = sqrt(p(1 - p) / n) / density at z: 0.035 and 0.050, together 0.061. The 95% interval is 0.362 to 0.603.

**Settings.** Weakest 0.36, middle 0.48, strongest 0.60. Everything else is as in `settings-wellness.md`, including 3% for the share who run without the programme. The true share is 3.31%; the form takes whole numbers. The exact share would raise the counts, so rounding works against our story, and we left it.

**Limits.** The two shares cover three years of races and the result covers one. Running before is a sign of being a keen runner, not a perfect measure of it.
