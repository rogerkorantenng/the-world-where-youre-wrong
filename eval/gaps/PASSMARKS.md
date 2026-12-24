# When a randomised study still gets no all-clear: the rule

Written on 24 December 2026.

## Why
Four studies where chance decided who got it, each with a large or huge change, still got "Nothing needs changing" (fooled where it does nothing, right where it works):
- people rated themselves and knew who had it, 48 a side: 0 and 971
- 60 in 100 dropped out, 48 a side: 7 and 913
- 20 different results checked, 15 a side: 4 and 957
- 4 people a side, huge change: 5 and 441

A big enough change clears the bar even in a poor study.

## The first rule, and why we dropped it
The first version, in the commit before this one, asked every study to pass the test we set for a suggested change: no more than 50 of 1,000 see any clear improvement where it does nothing. We ran it over sound designs. It refused every trial where a tenth of the people left, and even one of 100 a side where 5 in 100 left (76 of 1,000). Nearly every real trial loses that many, so it was refusing sound work. The rule below replaces it. It was written before it was run, but after seeing those counts and the four cases above.

## The rule
A study with a fair comparison (`eval/fair/PASSMARKS.md`) still gets no all-clear if any of these is true. The page names the first one.
1. **The result was judged by someone who knew who had it, or people rated themselves.** Patients who knew overstated the effect by 0.56 standard deviations on average (Hróbjartsson and others, Int J Epidemiol 2014, doi 10.1093/ije/dyu115). Assessors who knew overstated odds ratios by 36% (Hróbjartsson and others, BMJ 2012, PubMed 22371859).
2. **More than 20 in 100 dropped out.** A common rule of thumb is that losing 20% is a serious threat to a trial (Global Spine J 2016, PMC4947405, gives it). Exactly 20 passes, less than that is still a problem, and the counts show it.
3. **More than five different results were checked.** There is no agreed number. With five that have nothing to do with each other, luck makes at least one look clearly better about 12 times in 100. Five is our judgement, matched to the next line.
4. **The results were looked at more than five times.** Pocock found little advantage in more than five looks, even with a test corrected for them (Biometrics 1982, PubMed 7082757).
5. **Too few would see a real effect.** Where it works, fewer than 800 of 1,000 see any clear improvement. That is the cut-off we already set for a suggested change. It counts any clear improvement: a bar set at the size that was seen is missed about half the time by luck alone, even in a good trial. The 1948 trial's 842 was already saved, so we knew it passes.

The rule covers "We couldn't build a believable world where you're wrong", "Nothing needs changing" and "Copy this plan". No strength and no existing cut-off changes.

## The smallest change
A changed study must be free of all of these as well as pass the counts it already had to pass.

## How many classes
If chance picked whole classes or teams and nobody said how many, that is not known. The page no longer fills in two. In the form it is a question of its own, with nothing filled in, and the study doesn't run until it is answered. For a pasted paper the page asks, and doesn't go on until it is answered.

## A size worked out from a paper
Code works out a size only when it is plain what is compared. It now also refuses when:
- the sentence is about age, or another trait people started with
- the study has two groups and the sentence is about two times
- the sentence is about one part of the people
- another sentence in the paper gives two averages that work out to a different size

## What we report
Every story, paper, made-up study and sound randomised design that gains or loses an all-clear, and every answer that changes. The later-trial cases have been seen before, so a new count of them isn't a fresh test.
