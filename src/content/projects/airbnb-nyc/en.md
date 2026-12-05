---
title: "Airbnb NYC"
summary: "Four questions on Airbnb in New York: where the revenue is, whether growth is real, who carries regulatory risk, and who to contact first. Revenue concentration came up in two of the four questions (Q1 and Q4)."
company: "Airbnb"
dataset: "Inside Airbnb, New York City (June 2026)"
tags: ["SQL", "Python", "Statistics", "EDA"]
coverHue: 350
order: 2
attribution:
  - "Data: Inside Airbnb, New York City, June 2026 (https://insideairbnb.com/get-the-data/). License: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)."
---

## 01 The answer first

New York short-term rental revenue is concentrated in a few boroughs and room types, and in a few hosts. That held for two of the four questions (Q1 and Q4).

- **Where is the revenue:** Of the 18 segments (borough by room type), the top 4 hold 84.2% of the estimated $389M in revenue. In those 4, the average revenue of Superhost listings was 2.8 to 6.0 times that of regular listings, with p < 0.001 in every case.
- **Is the growth real:** Before COVID (2010–2019), review counts grew 76.6% a year in Brooklyn and 71.9% a year in Manhattan. After COVID (2021–2025), Manhattan grew a significant 17.1% a year, while Brooklyn's 5.2% a year was not significant.
- **Who carries regulatory risk:** Registration-eligible listings (minimum stay under 30 nights) are 18.3% of all listings. Of the 5,540 eligible listings, 367 are unlicensed, and 85.8% of those (315) are in Manhattan (by number of listings, not revenue).
- **Whom to contact first:** Of the 104 hosts with unlicensed listings, 15 account for more than half (51.3%) of the $7.0M in unlicensed revenue, and 35 account for 80.2%. 77 of the 104 hosts have revenue.

The recommendation in the notebook is to start a registration support program with roughly the top 35 hosts. It covers 80% of the unlicensed revenue and is a contact list small enough to act on right away.

Revenue is the estimate included in the data for the last 365 days. Chapter 08 covers the limits.

## 02 Why this company

I wanted to try New York data, and a big company came to mind first. So I chose Airbnb's New York short-term rental market.

## 03 The data, and why I chose it

Inside Airbnb's New York City data. It is a snapshot collected between June 14 and 23, 2026. The three tables were loaded into SQLite and analyzed with SQL.

- **listings:** 30,259 rows, 90 columns. Each listing has its location, room type, minimum nights, license number and estimated revenue for the last 365 days.
- **calendar:** 11,152,576 rows. An availability calendar for the coming year, June 14, 2026 to June 22, 2027. It is not a record of actual stays, so it was used only as a supporting indicator.
- **reviews:** 990,170 rows, from May 2009 to June 2026. Review counts were used as a proxy for demand.

8,744 listings (28.9%) have no estimated revenue. Listings with revenue of 0 are treated as resting listings, not as missing values, and were left as they are.

The raw data is not published here. The site uses only aggregated results.

## 04 The questions behind the decisions

The notebook states, for each question, which decision it serves.

- **Where is the revenue:** where to spend investment and marketing budget first, and whether a Superhost program works in the most important segments.
- **Is the growth real:** whether the earlier picture still holds, and whether the growth story has already changed.
- **Who carries regulatory risk:** whether part of the growth rests on non-compliant listings that regulators could take down.
- **Whom to contact first:** a target list that compliance or account management teams can act on Monday morning.

The four questions form one line: where the revenue is, whether that growth continues, whether it carries regulatory risk, and who to look at first.

## 05 What I set first, and what I changed later

This was not an analysis where every rule was locked before seeing the results. Here is what came first and what came later, based on the git history.

**July 29, when the code started, these already existed**
- **Topics of the four questions:** Superhost effect, borough growth, license risk, host concentration.
- **Eligibility rule:** minimum stay under 30 nights.
- **Prioritization method:** rank hosts by total revenue and look at the cumulative share.

**Set on the same day as the results, or later**
- **Significance level 0.05 and the 50% and 80% host thresholds:** They first appear in the notebook on July 30, the same day as the results. There is no basis to say they were set before the results.
- **Top 4 segments and the COVID periods (2010–2019, 2021–2025):** They became code constants on August 2. The top 4 come from the Q1 results.
- **License classification:** At first there were two groups, with or without a license number. Later it became three: unlicensed, exempt and licensed.
- **Question wording:** Q1 widened from the Superhost effect to revenue concentration (the Superhost comparison became a sub-analysis inside it), and the wording took its current form in the README on August 3.

The hypotheses for the tests were not written down in a separate document.

## 06 How it was checked

**Data cleaning.** New York City's rule (Local Law 18) treats only stays under 30 nights as needing registration; listings offered for 30 nights or more are exempt. Eligible listings are those with a minimum stay under 30 nights: 5,540 (18.3%). An empty license number means unlicensed, "Exempt" means exempt, and a number means licensed. There were 0 duplicate rows in all three tables, and 2026, a partial year, was left out of the growth rates.

**Statistical tests.**
- **Superhost effect:** Mann-Whitney U test. p < 0.001 in all of the top 4 segments.
- **Revenue differences between boroughs (Entire home/apt):** Kruskal-Wallis, H = 55.43, p < 0.001.
- **Growth rates:** a log-linear regression of yearly review counts per borough. After COVID, Manhattan has R² 0.80 and p = 0.041, and Brooklyn has R² 0.11 and p = 0.583.
- **Borough and license status:** chi-square test of independence, χ² = 2,646.2, 8 degrees of freedom, p < 0.001.
- **Calendar occupancy:** its correlation with estimated occupancy is weak (r = −0.108), so it was used only as a supporting signal.

Host concentration (the Gini coefficient) is a metric, not a test.

**Code checks.** There are 27 pytest tests: 10 for analysis functions, 7 for loading, 6 for cleaning and 4 for cross-validation. Cleaning is implemented in two places, pandas and SQL, and the cross-validation tests check on the real database that the two give the same result. The SQL functions for Q1 to Q4 have no unit tests.

**Number cross-check.** The numbers used on this site were cross-checked across the README, the notebook and the CSVs. Mismatches (the missing rate and the meaning of 85.8%) were fixed in the analysis repository's documents.

## 07 What I found

**Revenue is concentrated in a few segments.** A Superhost is a host marked as a Superhost in the data. Among the 21,515 listings with a revenue value, grouped into 18 segments by borough and room type, the top 4 hold 84.2% of the total $389M: Manhattan Entire home/apt 39.0%, Brooklyn Entire home/apt 19.3%, Brooklyn Private room 13.3% and Manhattan Private room 12.7%. In all 4 segments, Superhost listings earned more on average than regular listings.

- **Brooklyn Private room:** $32,028 vs $5,320 (6.0x)
- **Brooklyn Entire home/apt:** $40,327 vs $11,071 (3.6x)
- **Manhattan Entire home/apt:** $48,832 vs $14,709 (3.3x)
- **Manhattan Private room:** $29,010 vs $10,457 (2.8x)

These are averages of estimated revenue per listing over the last 365 days, with p < 0.001 in all four segments.

**Manhattan has led growth since 2024.** Before COVID (2010–2019), review counts grew 76.6% a year in Brooklyn and 71.9% a year in Manhattan, both significant. After COVID (2021–2025), Manhattan grew 17.1% a year (p = 0.041), which is significant, and Brooklyn grew 5.2% a year (p = 0.583), which is not. By year, Brooklyn had more reviews in 2010–2012 and 2014–2023, and Manhattan in 2013 and from 2024. In 2024 both boroughs fell (Brooklyn 59,663 → 42,473, Manhattan 49,682 → 46,313), and in 2025 they rose again to 48,075 and 55,718.

**Unlicensed listings are few, and most are in Manhattan.** Of the 5,540 eligible listings, 2,905 are exempt, 2,268 are licensed and 367 are unlicensed. Of the 367 unlicensed listings, 315 (85.8%) are in Manhattan, 25 (6.8%) in Brooklyn, 19 (5.2%) in Queens and 8 (2.2%) in the Bronx. Their estimated revenue totals $7.0M, $5.7M of it in Manhattan. Against the total of $389M, that is a small part.

**The hosts to contact first are few.** The 367 unlicensed listings belong to 104 hosts. 77 of them have revenue and 27 have none. 15 hosts account for 51.3% of the $7.0M in unlicensed revenue, and 35 hosts account for 80.2%. Unlicensed revenue is the sum of the estimated revenue of unlicensed listings, with empty revenue counted as 0.

## 08 What this does not tell you

**Revenue numbers**
- Revenue is an estimate included in the data, not actual payouts.
- 28.9% of listings have no estimated revenue, and about 55% of those with a value have 0. So the revenue figures are mostly about the roughly 32% of listings that generated revenue, not all listings.
- Q1 excluded listings with empty revenue, while Q3 and Q4 counted them as 0 (521 of the 5,540 eligible listings and 72 of the 367 unlicensed). So the $7.0M in unlicensed revenue may be understated.

**Unlicensed status and the recommendation**
- Unlicensed means the license number field is empty. It does not prove that the listing is actually unregistered.
- This analysis covers only the 18.3% of listings with a minimum stay under 30 nights. It says nothing about the other 82% or so.
- The recommendation of roughly the top 35 hosts means the contact list is a size that can be acted on. It is not evidence that contacting them leads to registration.
- The Gini coefficient of hosts with unlicensed listings (0.62) and of the whole market (0.63) are not comparable, because the hosts covered differ.

**Growth and Superhosts**
- Review counts are a proxy for demand, not for stays or revenue. Only reviews that link to current listings are counted.
- 2020 was left out of the growth rates because of the COVID shock, and the last year (2026) because it covers only part of the year. The post-COVID period has 5 years, so p = 0.041 is thin evidence.
- The calendar covers future availability, so it is not actual occupancy.
- The comparison shows that Superhost listings earn more. It does not mean that becoming a Superhost raises revenue. The comparison covers only the top 4 segments.

**Data and reproducibility**
- It is a snapshot from one point in June 2026.
- Some segments have only 2 or 3 listings (2 in Bronx Shared room, 3 in Staten Island Shared room).
- The script that built the SQLite file is not in the repository. The README lists only the required tables and columns, and the original file names and download dates were not kept.

## 09 Me and my AI tools

Cursor was my IDE. Cursor's AI wrote most of the code; I wrote the early code and set the direction. I also used it to ask about unfamiliar code and to review code. Checking code and git and writing documents also happened inside Cursor, and Cursor built the SQLite file from the downloaded CSVs. A school assignment required using SQL.

I used GPT, Gemini and Claude chat to ask and check.

After the analysis, I used Claude Code for cleanup: correcting documented numbers, removing identifiers, adding aggregate CSVs.

In November, while the repository was being cleaned up, three commits were written together with Claude, and they carry a note saying so. They strengthened .gitignore, kept run logs and title- or ID-level outputs from being pushed, and replaced the host IDs in charts, and the customer IDs in another project's charts, with ranks. In December, the same kind of work fixed mismatched numbers and wording in the analysis repository's documents and notebooks and removed identifying values, and those commits carry the same note.

## 10 Sources

The data is Inside Airbnb's New York City data (collected in June 2026). Inside Airbnb provides it under the Creative Commons Attribution 4.0 International license (CC BY 4.0). The raw data is not published on this site; only aggregated results are used. The analysis and charts were made for this project.

Source: Inside Airbnb, New York City, June 2026.

- [Inside Airbnb, Get the Data](https://insideairbnb.com/get-the-data/)
- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
