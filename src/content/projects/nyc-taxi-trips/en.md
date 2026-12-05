---
title: "NYC Taxi Trips"
summary: "Four questions on NYC taxi and ride-hail trips. The last: after congestion pricing began, did the share of trips touching the zone fall? It fell for both, but this before/after design can't separate the toll from trend, season or data changes."
company: "New York City"
dataset: "NYC TLC Trip Record Data, 2023–2026; MTA Central Business District Taxi Zones"
coverHue: 225
order: 4
attribution:
  - "Trips: NYC Taxi and Limousine Commission, Trip Record Data."
  - "Congestion zone definition: Metropolitan Transportation Authority, Central Business District Taxi Zones."
---

## 01 The answer first

I asked four questions about taxi and for-hire trips in New York. The last one is about congestion pricing, which began on 5 January 2025.

- **Where are the pickups?** In a few places. 36 zones hold 80% of yellow-taxi pickups; high-volume for-hire vehicles (HVFHV) need 128.
- **Where do airport trips end?** By the rule set in advance, HVFHV trips from JFK and LaGuardia get destination zones named in driver guidance. Yellow taxis from the same airports do not.
- **Are weekend nights different?** Yes. Under the main definition, the night share of trips is higher on weekends in all 12 months: +13.12 percentage points (pp) for yellow taxis, +10.16 pp for HVFHV.
- **Did trips move away from the congestion zone?** The share of trips starting or ending in the zone fell between January–September 2024 and the same months of 2026: −1.99 pp for yellow taxis, −4.26 pp for HVFHV. It is a before-and-after comparison, so the effect of the fee cannot be separated out.

## 02 Why this company

The Taxi and Limousine Commission (TLC) publishes trip records: real trips by real people, up to September 2026.

## 03 The data, and why

Two things: trip records and a zone list.

- **Trips:** TLC Trip Record Data. I downloaded 60 monthly files myself, 30 for yellow taxis and 30 for high-volume for-hire vehicles (HVFHV): about 105 million yellow-taxi rows and 604 million HVFHV rows. HVFHV here means every licensee in the files, not only the best-known apps.
- **The zone:** the MTA's "Central Business District Taxi Zones" list, 38 taxi zones, all in Manhattan. Used as published and saved before any result. Taxi zones do not match the legal boundary exactly.
- **Two windows:** the latest 12 months (October 2025 to September 2026) for where and when trips happen. For the before-and-after question, January–September of 2023, 2024 and 2026. Same months, so season is not the difference. 2024 is before, 2026 is after, and 2023 to 2024 shows how much the share moves without a fee.
- **What is missing:** January–September 2025, the first months of the fee. The researcher first proposed 72 files including 2025, then made 2025 optional, and I downloaded 60. So this analysis cannot show when the change started.

## 04 The question behind the decision

Two assumed decision makers: a yellow-taxi fleet operations manager and an Uber/Lyft platform operations manager. Neither assigns drivers to zones; each decides what zone and time-of-day guidance to give drivers.

- **What they decide:** which zones and hours go into driver guidance, and where incentives and messages are spent.
- **Four questions, four decisions:**
  - Which pickup zones have the most trips in each part of the day, and how concentrated are they? → which zones the guidance lists.
  - Where do trips that start at an airport end? → whether airport guidance names destination zones.
  - Does the night share of trips differ between weekdays and weekends? → whether night guidance is split in two.
  - How did the share of trips starting or ending in the congestion zone change after the fee began? → whether to review guidance for the zone and its neighbours.
- **Written first:** each question's decision rule, and the limits of the data, went into the questions document before any result.
- **Feedback:** the question-coach pointed out that the project was named after congestion pricing at the time but none of the questions mentioned the fee or the zone, that the cutoffs had no reasons, and that one rule was circular. The questions document was revised afterwards, and a question about wait times became the zone question. Trip counts stayed as the measure, written down as a limit. The cutoffs kept one reason: a list short enough for a driver to read.

## 05 The rule, set in advance

The analysis plan was approved on 13 November 2026. The first results were computed the next day.

- **Pickups:** the guidance list is the smallest set of zones that covers 50% of trips in each part of the day, or 40% if that takes more than 30 zones. A zone in all 12 monthly lists is "standing", otherwise "seasonal". Taxi zones are the areas the TLC divides New York City into, and this analysis uses 263 valid zones. The parts of the day are 00:00–05:59, 06:00–09:59, 10:00–15:59, 16:00–19:59 and 20:00–23:59.
- **Airports:** name destination zones only if the top five destinations from that airport take a larger share than the top five pickup zones do overall. Under 1,000 valid trips, no verdict.
- **Nights:** split the guidance only if, in every one of the 12 months, the weekend night share is higher than the weekday one, by more than the largest gap among Monday to Thursday. Night is 22:00 to 04:59.
- **The zone:** call it a real shift only if the change from 2024 to 2026 is larger in size than the change from 2023 to 2024. A trip counts if its pickup or drop-off is in one of the 38 zones.
- **How the rules are applied:** to the point estimates. Intervals and p-values are reported next to them.
- **What I decided at the plan gate, from the analyst's options:** leave 05:00 out of the night hours, keep a second night check (S3) in the plan, and define neighbouring zones as zones sharing at least one boundary point.
- **One exception:** S3 counts the 00:00–04:59 hours as the previous day, so Friday night is a weekend night. Read literally, the plan's sentence sent Saturday's small hours to Friday, a weekday, and contradicted itself. The analyst ran both readings and did not choose. I chose the intended reading after seeing both results and kept the literal one as an alternative. The main result, by pickup date, does not depend on this choice.

## 06 How I tested it

- **The run:** the analyst ran the approved plan, and no stop condition was triggered. One thing differed from the plan, the unit resampled in the night question's bootstrap, and it is listed as a limit.
- **Statistics:** bootstrap intervals that resample whole weeks, 2,000 times. Holm correction where there are several comparisons: 6 for airports, 24 for nights, 2 for the zone. A regression with month fixed effects for the pooled weekend effect.
- **Validation:** the validator recomputed the results from the 60 raw files with its own DuckDB SQL, its own validity rules and zone list, and its own bootstrap code and seeds. Of 775 checks, none fell outside tolerance; overall PASS. For the night question it resampled the same cells as the analyst.
- **Not checked:** whether the timestamps are New York local time, whether zone IDs mean the same thing from 2023 to 2026, and the chart images.
- **What I recomputed myself:** one result, with DuckDB: the yellow-taxi pickup concentration (46,415,189 valid trips, 17 zones for 50%, 36 for 80%). Merging the files and then applying the date range gave 169 trips too many; counting only each file's own month matched. I relied on the validator for the HVFHV, airport, night and zone numbers.

## 07 What I found

- **Pickups are concentrated.** For October 2025 to September 2026, 17 zones hold 50% of yellow-taxi pickups and 36 hold 80%. HVFHV need 60 and 128. The guidance lists are 17 zones for yellow taxis (50%) and 43 for HVFHV (40%). The targets differ, so 17 and 43 cannot be compared directly, and I did not test whether the lists would hold in other periods. Yellow taxis have 15 standing and 2 seasonal zones, HVFHV 38 and 5; split by time of day the lists hold 15 to 18 zones for yellow taxis and 33 to 51 for HVFHV. The top five pickup zones hold 19.64% of yellow-taxi pickups (Upper East Side South, Midtown Center, JFK Airport, Upper East Side North, Penn Station/Madison Sq West) and 7.17% of HVFHV pickups (LaGuardia Airport, JFK Airport, Crown Heights North, East New York, Times Sq/Theatre District).
- **HVFHV is the one that names airport destinations.** That is the rule's verdict. The top five destinations take a larger share than the top five pickup zones for HVFHV from JFK (+4.54 pp) and LaGuardia (+8.55 pp), and not for yellow taxis from JFK (−3.42 pp) or LaGuardia (−1.06 pp). Yellow-taxi Newark also passes the rule, but 97.7% of its 6,109 valid trips end at Newark airport itself, so I read nothing into it. The result does not say how useful the guidance is. The comparison is lopsided (airport destinations against all pickups), and HVFHV's low baseline (7.17%) may explain part of the contrast. The no. 1 destination of trips leaving JFK and LaGuardia is Times Sq/Theatre District (no. 2 only for yellow taxis from JFK, where no. 1 is JFK Airport itself).
- **Weekend nights are higher in all 12 months.** Under the main definition (by pickup date), both services pass in every month. Pooled weekend effect: +13.12 pp [12.36, 13.87] for yellow taxis, +10.16 pp [9.63, 10.69] for HVFHV. The weakest month is December 2025, with margins of 4.27 pp [1.78, 6.09] and 6.57 pp [3.42, 7.88]. Under S3's intended reading, yellow taxis pass 12 of 12 months and HVFHV 11 of 12 (December 2025: gap 7.25 pp against a Monday–Thursday spread of 8.30 pp); under the literal reading, 4 and 9. These are shares, so they also rise when daytime trips fall. I did not count night trips per day.
- **The zone's share fell.** January–September 2024 to 2026: yellow taxis 73.65% → 71.66% (−1.99 pp [−2.77, −1.23]); HVFHV 34.74% → 30.48% (−4.26 pp [−4.80, −3.75]). From 2023 to 2024, with no fee, the share moved −0.18 pp and −1.69 pp. Subtracting that baseline leaves a margin of +1.81 pp and +2.57 pp, so by the rule set in advance both are a "real shift". Holm-adjusted p is 0.001 for both.
- **What the rules say:** split night guidance for both services, and review guidance for the zone and its neighbours. Recommendation R3 adds that a decision such as entering the zone should wait for a follow-up analysis, not rest on this result alone.

## 08 What it can't tell you

This compares the same months of 2024 and 2026, so the effect of the fee cannot be separated out.

- **Before and after:** the baseline is one pair of years, and for HVFHV it is not flat (−1.69 pp). The main change spans two years (2024 to 2026) and the baseline one (2023 to 2024). Demand, fares, passenger mix and the mix of weekdays were not controlled, and 29 February 2024 was not adjusted for.
- **No 2025:** I did not use January–September 2025, so I cannot say when the change started.
- **Yellow taxis fell early:** the drop is concentrated in January–May 2026. In June–September 2026 yellow taxis are close to 2024 (−0.40 pp against a baseline of −0.34 pp, margin about zero). In the same months a request_source column appears in the yellow files and the share rebounds. A change in the data could be the cause, and I could not rule it out.
- **Shares, not counts:** a night share rises when daytime trips fall.
- **The zone list is coarse:** taxi zones do not match the legal boundary exactly, and I looked at only 6 neighbouring zones. "No obvious new hotspot" rests on a top-15 list with no noise threshold.
- **The data:** I did not check the time zone of the timestamps or whether zone IDs mean the same thing across years. Duplicate rows (1.14% of yellow trips) were not removed; removing them moves the margin from +1.81 to +1.89 pp. HVFHV trips dropped for invalid zone IDs are 4–4.5% and rising. The files hold completed trips only, and trip counts are not earnings.
- **Airports:** the comparison is lopsided, and 13–20% of HVFHV airport trips have no known destination and were left out. Trips that end at the same airport stay in.
- **One reason for the cutoffs:** the list lengths (50%, 30 zones, 40%) are justified only as "short enough to read".
- **Three numbers recomputed by hand:** the yellow-taxi valid trip count 46,415,189, n50 = 17 and n80 = 36. The validator recomputed the other numbers by a separate path (DuckDB): 775 checks, none outside tolerance. The chart images were not checked.
- **Left for follow-up analysis:** 2025 data, trip counts, a comparison group, placebo year pairs, a check of request_source. Recommendation R3 proposes these as follow-up.

## 09 Me and my AI agents

AI agents did the research, planning, running, checking and critique. I set the questions and rules, read the results and chose.

- **What I did:** picked the topic and set the decision-makers and the four decisions. Downloaded the 60 files, checked the structure of sample files, and chose the airport IDs and the zone list. Approved the data plan and the analysis plan, and chose the S3 reading. Claude drafted the insights document and the recommendations document in chat, and I reviewed and committed them. I chose R1 to R3 as the recommendations.
- **The AI agents:** researcher (research and data checks), question-coach (critique of the questions), analyst (analysis plan, then the run), validator (recomputation), critic (argued against the conclusions), impact-modeler (forecast of what the recommendations could achieve). The main Claude session ran them and made the commits.
- **Chat:** I used GPT, Gemini and Claude chat to ask and check.
- **The gates:** the pipeline stopped until I approved. At the data plan I settled the 60 files, the zone list and the periods. At the analysis plan I confirmed eight assumptions the AI listed, left 05:00 out of the night hours, kept S3, and set the neighbouring-zone rule.
- **What the process caught:** the researcher noted that it had read news only through search summaries and could not read the data dictionary PDF, and that the terms-of-use link returned 404. During the run the analyst reported where it differed from the plan (the night bootstrap's resampling unit, HVFHV Newark with no p-value) and found the contradiction in the S3 sentence. The validator's 775 checks found no mismatch and left seven flags.
- **What the critic changed:** I accepted 7 of its 8 points and part of the other. Both the insights and the recommendations documents keep their original text and add an amendment at the end. A number once called month-to-month stability was renamed, and the passage that made the 12-month result look dependent on the S3 reading was straightened out.
- **What the impact-modeler changed:** it showed that R1's 50-driver pilot could not test the rule under the base assumptions, so it became a feasibility study. R2's "+2 pp" could mean users only or everyone, so it modelled both, and I said users only.
- **What I did not do:** open the data dictionary PDF, or check the structure of more than four files. I recomputed three numbers myself: the yellow-taxi valid trip count, n50 and n80. None of the recommended pilots has been run.

## 10 Sources and licenses

- **Trips:** [NYC TLC, Trip Record Data](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page), 60 monthly files for yellow taxis and HVFHV. The data page states no license or terms of use (checked 13 November 2026, and again on 30 November 2026). It says the yellow-taxi data was not created by the TLC and that the TLC makes no representation as to its accuracy, and that it cannot confirm the accuracy or completeness of the for-hire vehicle data. The [nyc.gov terms of use](https://www.nyc.gov/main/terms-of-use) linked at the foot of the page say the site's materials are the property of the City of New York and that using them requires asking the relevant agency for permission.
- **Zone definition:** the TLC's taxi zone lookup and shapefile, and the Metropolitan Transportation Authority's [Central Business District Taxi Zones](https://data.ny.gov/d/yfdc-w5jh) list (38 zones, saved 13 November 2026). The list's metadata has no license field (checked 30 November 2026).
- **Start date of the toll:** the [MTA program page](https://mta.info/project/CBDTP) says vehicles entering the Congestion Relief Zone have been charged a toll since 5 January 2025 (checked 30 November 2026).
- **What I publish:** I do not publish the raw files, only my own aggregated results.
