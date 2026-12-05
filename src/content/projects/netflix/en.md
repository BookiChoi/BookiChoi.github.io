---
title: "Do Netflix Genres Follow the Calendar?"
summary: "Do genres take turns gaining and losing Netflix viewing hours by half-year? The rule was set before the analysis. No tested genre passed."
company: "Netflix"
dataset: "Netflix What We Watched reports (H1 2023 – H1 2026); IMDb Non-Commercial Datasets (genre labels only)"
coverHue: 210
order: 1
attribution:
  - "Viewing hours: Netflix, What We Watched reports."
  - "Genre labels: Information courtesy of IMDb (https://www.imdb.com). Used with permission. Data from the IMDb Non-Commercial Datasets (https://data.imdb.com/non-commercial-datasets), used for personal, non-commercial purposes; only aggregated results are published."
---

## 01 The answer first

There was one question. Does any genre's share of Netflix viewing hours move one way in every first-half-to-second-half step and the opposite way in every second-half-to-first-half step, by at least 2 percentage points (pp) each time?

Among the genres tested, none passes: not at 2 pp, not at 1.5 pp or 3 pp. That is an absence of evidence under a strict rule, not proof that no seasonality exists.

## 02 Why this company

I wanted a real company and recent data the company published itself. Netflix's What We Watched reports fit: seven half-years, H1 2023 to H1 2026. I also watch Netflix almost every day.

## 03 The data, and why

Two sources, two jobs.

- **Viewing hours:** Netflix What We Watched, seven half-year reports (H1 2023 to H1 2026).
- **Genre labels:** IMDb Non-Commercial Datasets (basics, ratings, akas), used only to label genres. IMDb genres were grouped into eight genres. A title with several IMDb genres goes to the one that comes first in a fixed priority order. The table was committed before any genre share was computed.
- **Why IMDb, not TMDB:** The first plan was TMDB. I switched because IMDb needs no API key, and local files pinned by checksum make the labelling reproducible.
- **Scope:** the biggest titles, aiming at 80% of viewing hours. The analyst stopped because all three scope sizes (7,523, 5,683 and 4,398 keys) were above the plan's cap of 3,000, and offered options. I chose to raise the cap to 4,500, before any label or genre share existed. The final scope is 4,398 keys; a movie and a show with the same title count separately.
- **Coverage:** labelled hours are 80.4% to 85.6% of all listed viewing hours in every half-year.

## 04 The question behind the decision

- **The decision:** which genres the person who plans content and release schedules should weight more in the second-half (July–December) release and licensing plan than in the first half.
- **The question:** does any genre follow the calendar, up in every first-half-to-second-half step and down in every second-half-to-first-half step, or the reverse?
- **What each answer changes** (written in the questions document before any analysis):
  - A pass: use the seasonal pattern as a planning assumption. Raise that genre's weight in its rising half by at most its average observed shift, and leave a dated prediction to be scored.
  - No pass: don't plan the genre mix on seasonal shifts. Use the latest half-year's mix as the baseline.
  - Either way, report the result.
- **Feedback:** an AI question-coach critiqued the questions without rewriting them, and the questions document was revised after its feedback. The 2 pp threshold stayed as it was.

## 05 The rule, set in advance

The analysis plan was approved, and the mapping table committed, before any genre share was computed.

- **Tested:** genres averaging at least a 5% share. That is seven of the eight; Drama (4.88%) falls just under. Including Drama gives the same result.
- **Pass:** the same direction in every first-half-to-second-half step, the opposite in every second-half-to-first-half step, at least 2 pp each time, in all three checks: (1) all labelled titles, (2) without each half-year's top 10 titles, (3) new and carried-over titles separately. Check 3 is run on titles new to the report in that half-year and on titles carried over from the previous one, so the same verdict is run four times in all. The direction is not fixed in advance; the one of the two that fits better is used. The weakest of the six moves is the margin, and if even one step goes the wrong way the margin falls below 0.
- **Sensitivity:** 1.5 pp and 3 pp. A permutation test over the order of the half-years shows how often a pass happens by chance.
- **The 2 pp:** a fixed value with no business basis. The question-coach flagged it, and the top-10 cutoff, as asserted without a basis tied to observed noise. A noise-scale argument was added later; it is not a business reason.
- **Labels:** IMDb genres map to eight genres by fixed priority: Documentary & Reality, Kids & Family, Animation, Sci-Fi & Fantasy, Crime & Thriller, Action & Adventure, Comedy & Romance, Drama. Genres set by format or audience, such as documentary and reality, kids and family, and animation, come first; Drama comes last because IMDb attaches it to a great many titles. The IMDb genres in each are Documentary & Reality (Documentary, News, Reality-TV, Talk-Show, Game-Show), Kids & Family (Family), Animation (Animation), Sci-Fi & Fantasy (Sci-Fi, Fantasy), Crime & Thriller (Crime, Mystery, Thriller, Horror, Film-Noir), Action & Adventure (Action, Adventure, Western, Sport), Comedy & Romance (Comedy, Romance) and Drama (Drama, History, War, Biography, Music, Musical); Short and Adult are not mapped. Claude drafted the table and I approved it.

## 06 How I tested it

- **Matching:** season and part markers were removed from each title and the result was combined with the title type into one key; of 4,398 keys, 4,146 (94.27%) were matched. Titles were normalised and matched to IMDb: IMDb's main titles first, alternate titles (akas) only when none matched, then movie/show type and year filters. When several works fit, the one with the most votes won (668 of 725 ambiguous keys); for the other 57, a candidate matching several parts of the title was preferred. These 725 were not checked by hand.
- **Pilot:** checking a sample of matches is routine work, so I handed it to an AI instead of doing it by hand as first planned. 30 of 30 were correct (the bar was 27). That is weaker evidence than a hand check, so it is also listed as a limit.
- **Statistics:** bootstrap intervals that resample titles, not years. A permutation test over all 5,040 orderings of the half-years.
- **Validation:** an AI validator recomputed the numbers with its own code: 30 rows PASS, 0 FAIL, overall PASS. It reused the analyst's cleaning, title-key and matching code, so only the steps after the hours table are independent. It did not recompute the bootstrap interval of check 3, or the 725 ambiguous keys and their tie-breaks. A 400-key re-match agreed in 351 of 358 comparable cases (98.0%), but it shares the same "most votes" logic.

## 07 What I found

- **No pass.** Of the seven genres tested, none passes at 2 pp, and none at 1.5 pp or 3 pp.
- **The closest:** Sci-Fi & Fantasy. In the first check its weakest step moved 0.49 pp, the best of any genre. Without each half-year's top 10 titles, its margin falls to −0.54 pp. That means a few big titles make the movement.
- **Chance:** in the first check, across all 5,040 shuffled orders of the half-years, none clears 2 pp and 24 clear 1.5 pp (0.48%).
- **A weak lead, not a finding:** Sci-Fi & Fantasy's average aligned shift is 1.85 pp (95% interval 0.33 to 3.46). The interval resamples titles, not years, and rests on one jump, +4.86 pp from the first to the second half of 2025, which overlaps with the large viewing hours of Stranger Things and Wednesday. It is one observation, and the two titles did not appear to have made this move.
- **What it means:** by the decision rule, the second-half genre mix is not planned on seasonal shifts. The baseline is the latest half-year's mix, and it is provisional: it was not tested as a forecast, and the latest half-year is also shaped by big titles.
- **A dated prediction (12 November 2026):** each tested genre's second-half 2026 share will be within 2 pp of its first-half 2026 share. It will be scored when Netflix's first annual report is out (expected Q1 2027), and it is not scorable if second-half 2026 cannot be derived from it. It can fail simply because the 2026 slate differs.

## 08 What it can't tell you

This is not proof that there is no seasonality; it means this rule, on this data, found none.

- **A strict rule:** it is hard to pass even by chance (none of 5,040 orderings at 2 pp in the first check). It was never tested on a planted seasonal pattern.
- **Seven half-years** only.
- **Coarse genres:** 57.0% of labelled hours land in a genre different from the one the title's first IMDb genre would give. Crime & Thriller averages 30.94%, so a large genre can hide opposite moves. No alternative mapping was run.
- **Matching:** 725 ambiguous keys, none checked by hand. The pilot check was done by an AI.
- **Coverage:** unlabelled hours are 3.08% of in-scope hours in the first half-year and 4.49% in the last, not rising steadily. Titles below Netflix's listing threshold are missing. Shares reflect what Netflix released and licensed, not only what viewers wanted.
- **Big titles:** the Sci-Fi & Fantasy rise is one observation. Removing each half-year's top 10 titles cannot tell "big titles add noise" from "big titles are scheduled in the same half every year".
- **Not independent:** the validator reused the analyst's cleaning and matching code. No human reproduced the key numbers.
- **Not done:** a planted-pattern test, an alternative genre mapping, a per-half scope, hand checks of ambiguous matches.

## 09 Me and my AI agents

AI agents did most of the research, planning, running and checking. I decided from the options they laid out, and passed the results on to the next step.

- **What I did:** decided the company and the question; approved the data plan and the analysis plan; approved the genre mapping table (Claude drafted it); reviewed the conclusions and recommendations, which Claude drafted from the validated results.
- **The AI agents:** researcher (research and the data-feasibility check), question-coach (critique of the questions), analyst (analysis plan, then the run), validator (recomputation), critic (argued against the conclusions). The main Claude session ran them and made the commits.
- **Chat:** I used GPT, Gemini and Claude chat to ask and check.
- **The gates:** the pipeline stopped until I acted. At the data plan I decided the genre source, the primary-genre rule, a pilot, a coverage rule and multiple-testing handling. At the analysis plan I decided the third check, the labelling scope, the matching stages, the permutation null and the frozen mapping table.
- **What the process caught:** a source check of the research found two claims the cited pages did not support (one link returned 404), and both were marked "do not use". The analyst stopped twice, as the plan required: when every scope target was over the cap, and at the pilot check.
- **Where the critic changed the conclusions:** the critic agreed the numbers were right but challenged how they were read. The insights were revised after it: the claim about big titles was cut to one observation, "recomputed independently" became "recomputed by the validator" (only the steps after the hours table are independent), and a weak Sci-Fi & Fantasy lead was added. The baseline is marked provisional and comes with a dated prediction. Most points were accepted, some as limits. The point about the small "new titles" group was only partly accepted, because the first check fails on its own. None was rejected outright.
- **What I did not do:** open IMDb pages for the pilot (an AI did it) or reproduce the key numbers myself. The pipeline lists reproducing one or two as a working agreement, which I did not follow. Step 10, the impact forecast, was skipped because there is no validated effect to model.

## 10 Sources and licenses

- **Viewing hours:** Netflix, What We Watched reports: [H1 2023](https://about.netflix.com/en/news/what-we-watched-a-netflix-engagement-report), [H2 2023](https://about.netflix.com/en/news/what-we-watched-the-second-half-of-2023), [H1 2024](https://about.netflix.com/en/news/what-we-watched-the-first-half-of-2024), [H2 2024](https://about.netflix.com/en/news/what-we-watched-the-second-half-of-2024), [H1 2025](https://about.netflix.com/en/news/what-we-watched-the-first-half-of-2025), [H2 2025](https://about.netflix.com/en/news/what-we-watched-the-second-half-of-2025), [H1 2026](https://about.netflix.com/en/news/what-we-watched-the-first-half-of-2026). The pages state no license or reuse terms for the data (checked 12 November 2026; the H1 2026 page checked again on 27 November 2026). The raw files are not redistributed; only aggregated results are shown.
- **Genre labels:** IMDb Non-Commercial Datasets (title.basics, title.ratings, title.akas), used only to label genres, for personal, non-commercial purposes. Only aggregated results are published. Information courtesy of IMDb (https://www.imdb.com). Used with permission.
