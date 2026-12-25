# 24 published studies and an answer key

**Who wrote the key.** One AI (Claude) picked the papers and wrote the key, reading the title, abstract and methods text the reader will be given. No person and no second reader has checked it. It was written without opening the `ai/` folder or any `out` or `second` folder, and before any model was run on these papers for this test. `form.js`, the earlier 22 papers, their key and their pass marks were read first, for the format.

**What is here.** `papers.json`: 24 papers (17 that fit the form, 7 that do not), all from PubMed Central, all CC BY 4.0, posted 17 July to 23 December 2026. `gold.json`: the key. `each/`: one file per paper. `raw/`: the files as downloaded. `build.py` makes the texts, `key.py` makes the key.

## Search

PubMed Central, 25 December 2026, all with `"cc by license"[filter]` and a publication date of July 2026 or later. The exact searches, hit counts and ids are in `searches.json` (16 searches, 14 newest results each) and `searches3.json` (5 searches, 18 newest each). They cover education, health, psychology, work, nutrition, sport, farm animals, cluster trials, and the kinds of study the form cannot hold. A separate file, `search2.py`, stopped with an error after its first search (farm animals, 14 titles); `search3.py` replaced it. A search for crop plots was in the one that stopped and was not repeated, so there are no plots here.

- About 300 titles listed.
- 59 papers downloaded, and at least part of each abstract read.
- 24 kept. None is in the earlier 22, in `eval/trials` or in `eval/gaps` (checked by DOI and PMC number, without opening `trials/out.json`).

## Text

Title, first 2,500 characters of the abstract, first 9,000 of the methods, cut where the count falls. The BioC service did not have most of these papers yet, so all 24 texts come from the other NCBI service (efetch, full text XML). Tables, figures, formulas and email addresses are left out. The case report (N21) has no methods section, so its case section stands in.

## The 35 downloaded and not used

- Reviews of other studies: PMC13886855, PMC13897780.
- Three or more groups (one such paper was enough): PMC13899055, PMC13893056, PMC13869539, PMC13783851, PMC13799034, PMC13834777, PMC13858631, PMC13894585.
- Design hard to key: PMC13891439 (everyone got it, two kinds of nurse compared), PMC13876384 (days were randomised, not people), PMC13873810 (stored samples from an older trial), PMC13586608 (cells, mice and people in one paper), PMC13888974 (14 extra test sessions along the way), PMC13813962 (mostly feasibility and interviews).
- Could have fitted, left out once their topic or design was covered: PMC13838275, PMC13838239, PMC13898996, PMC13893071, PMC13898998, PMC13872057, PMC13874128, PMC13869014, PMC13693375, PMC13894835, PMC13871734, PMC13840355, PMC13884260, PMC13853259, PMC13567057, PMC13407900, PMC13720239, PMC13898512, PMC13872136.

This was a choice made for a mix of topics and designs after reading abstracts, not a random draw.

## How the key was written

Only facts the text settles. Where two answers are both fair, both are accepted. Facts left out on purpose:

- N01 who judged the result (a ruler test by unblinded staff), dropout (records left out for several reasons).
- N02 who judged the result (self-rated anxiety and official grades), dropout.
- N06, N07, N15 whether people were picked for an unusual level.
- N07 number of people: 17 began and 11 finished, too far apart for one number within 20%. A scorer must allow for this missing value.
- N13 whether there was a measurement before (weight yes, blood and rumen no). Chance picked lambs, but they lived in pens of four, so both kinds of chance are accepted.
- N14 kind of result, who judged it, and a measurement before: the main result is given as inseminations per pregnancy and as pregnant or not.

N08's number is 19.5, halfway between the 22 who began and the 17 who finished, so that either is accepted. N04, N11 and N12 use the average of two unequal groups; N04 has only the total (613).
The accepted ranges for how many results were checked are wide, because papers count them in different ways.

## The papers

| id | set | PMC | journal | posted | title |
|---|---|---|---|---|---|
| N01 | run | PMC13893095 | PLOS One | 2026-12-21 | Group-based corrective movement training is associated with improved sit-and-reach performance in school-aged children |
| N02 | run | PMC13864790 | Frontiers in Psychology | 2026-11-30 | Mindfulness-based physical education, test anxiety, and academic achievement in Chinese vocational college students: a cluster quasi-experimental and longitudinal mediation study |
| N03 | run | PMC13882730 | JMIR Formative Research | 2026-12-03 | Smartphone-Based Mental Health App for Psychological Resource Enhancement in University Students: Pilot Pre-Post Study |
| N04 | run | PMC13898772 | JMIR mHealth and uHealth | 2026-12-23 | Efficacy of a Brief Bullying Bystander Intervention App (STAC-T) Among Students Trained to Defend Targets of Bullying: Group-Randomized Controlled Trial |
| N05 | run | PMC13893059 | International Journal of Telerehabilitation | 2026-12-01 | Effect of a Tele-Assisted Home Exercise Program on Balance, Functional Mobility, and Quality of Life in Persons with Parkinson’s Disease (TELEPORT-PD): A Randomized Controlled Trial |
| N06 | run | PMC13872663 | Annals of Medicine | 2026-12-11 | High-intensity interval training to improve symptoms and exercise capacity in deployment-related respiratory disease: a pilot study of feasibility |
| N07 | run | PMC13864648 | Frontiers in Psychology | 2026-11-30 | Brief EMDR intervention for secondary traumatic stress among refugee care workers: a pilot study |
| N08 | run | PMC13895684 | PLOS One | 2026-12-22 | Gratitude journaling and wellbeing in working adults: A pilot repeated-measures intervention study |
| N09 | run | PMC13894575 | BMC Sports Science, Medicine and Rehabilitation | 2026-10-01 | Repeated-sprint training in normobaric hypoxia improves aerobic and anaerobic capacity without altering hematological parameters in athletes |
| N10 | run | PMC13849036 | JMIR Serious Games | 2026-11-24 | Effects of BlazePod Visual Stimulus Training on Reaction Time, Agility, and Shooting in Youth Basketball Players: Randomized Controlled Trial |
| N11 | run | PMC13870293 | Nature Communications | 2026-12-15 | Children Learning About Second-hand Smoke (CLASS III): Cluster randomised controlled trial of a school-based smoke-free intervention in Bangladesh and Pakistan |
| N12 | run | PMC13832450 | Applied Psychology. Health and Well-Being | 2026-12-03 | Effects of promoting in‐person watching of professional football matches on workers' mental health: A cluster‐randomized controlled trial |
| N13 | run | PMC13858183 | Animals : an Open Access Journal from MDPI | 2026-12-05 | Effect of Dietary L-Citrulline Supplementation on the Growth Performance, Rumen Fermentation Parameters, and Rumen Microbiota of Lambs |
| N14 | run | PMC13859801 | Translational Animal Science | 2026-11-21 | Effects of supplementation of dietary β-carotene on artificial insemination services efficiency, blood antioxidative parameters, and estrus activity in dairy heifers |
| N15 | run | PMC13426275 | Frontiers in Nutrition | 2026-07-17 | Lactiplantibacillus plantarum Probio87 supplementation improves functional constipation and is associated with peripheral gene-expression responses related to inflammation and the gut–brain axis: a randomized, double-blind, placebo-controlled trial |
| N16 | run | PMC13873149 | Journal of Child Psychology and Psychiatry, and Allied Disciplines | 2026-09-17 | The effect of a Dutch early language intervention on children's oral language skills: a cluster randomized controlled trial |
| N17 | run | PMC13644184 | BMC Public Health | 2026-10-07 | The impact of health education intervention on knowledge, attitude, and practice of office workers about office ergonomics: a randomized controlled trial |
| N18 | away | PMC13778025 | Frontiers in Public Health | 2026-11-04 | Distributed stair-climbing exercise snacks versus task-matched concentrated stair climbing in office workers: a 12-week three-arm randomized controlled trial |
| N19 | away | PMC13896150 | BMJ Open | 2026-12-17 | Activating Primary Care COPD Patients with Multimorbidity (APCOM): protocol for a cluster randomised controlled trial |
| N20 | away | PMC13898604 | JMIR Human Factors | 2026-12-23 | Knowledge, Attitudes, and Practices of Medical Students Toward AI in Health Care: Cross-Sectional Survey at a Bulgarian Medical University |
| N21 | away | PMC13898242 | Cureus | 2026-11-23 | Immersive Virtual Reality as an Adjunct to Hand Rehabilitation After Resection of a Post-traumatic Median Nerve Neuroma: A Case Report |
| N22 | away | PMC13870445 | Antimicrobial Stewardship & Healthcare Epidemiology : ASHE | 2026-08-25 | Implementation of a rule-based decision support antimicrobial stewardship program: interrupted time series analysis of antimicrobial use and time-lag dynamics between antimicrobial use and multidrug-resistant organism incidence trends |
| N23 | away | PMC13898995 | JMIR XR and Spatial Computing | 2026-12-23 | Augmented Reality Board Game for Adolescent Well-Being: Qualitative Study of Engagement and Perceived Psychological Mechanisms of Change |
| N24 | away | PMC13896296 | Safety and Health at Work | 2026-09-11 | Low Job Control Predicts Incident Insomnia: A Prospective Study Among Municipal Employees |
