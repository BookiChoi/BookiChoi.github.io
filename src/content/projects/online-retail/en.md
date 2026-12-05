---
title: "Online Retail"
summary: "Five questions on an online retailer's orders, from where to who. Concentration showed up in countries, products and customers."
company: "UK online retailer"
dataset: "UCI Online Retail"
coverHue: 150
order: 3
attribution:
  - "Source: UCI Machine Learning Repository, Online Retail (Chen, 2015), CC BY 4.0."
---

## 01 The answer first

Online retail revenue is concentrated in a few countries, products and customers. That held for three of the five questions.

- **Where:** The UK accounts for 84.4% of revenue.
- **When:** Monthly revenue grew 82.6% from December 2010 to November 2011, and November 2011 is the biggest month. December 2011 has data only up to the 9th, so it was not used in this comparison.
- **What:** Of 4,019 products, the top 20% by revenue (803) make up 78.2% of revenue. That falls short of 80%.
- **How much:** Across 19,873 orders, the median order value is £304 and the mean is £521. The 182 orders above £5,000 (0.92%) make up 16.72% of revenue.
- **Who:** Of 4,331 customers with a customer ID, the top 20% (866) account for 73.9% of their revenue.

The numbers leave out orders that were cancelled on the same day. Chapter 06 covers that rule and chapter 08 covers the limits.

## 02 Why this data

I had worked in e-commerce, so this data felt familiar. That is why I chose online retail transaction data.

## 03 The data, and why I chose it

The UCI Machine Learning Repository's Online Retail data. It holds the transactions of a UK-based online retailer from December 1, 2010 to December 9, 2011. According to the provider, the company mainly sells gifts for special occasions, and many of its customers are wholesalers.

- **Size:** 541,909 rows and 38 countries in the raw data. After cleaning, 528,997 rows and 36 countries.
- **Cancellations:** An invoice number that starts with C is a cancellation.
- **Customer ID:** 24.93% of rows (135,080) have no customer ID. They were left out of the customer question only.

The raw data is not published here. The site uses only aggregated results.

## 04 Five questions

These are the five questions written in the notebook.

- **Where (Q1):** Which country generates the most revenue, and which markets outside the UK have growth potential?
- **When (Q2):** How has monthly revenue changed, and what seasonality is there?
- **What (Q3):** Which products generate the most revenue? Do the top 20% of products make up 80% of revenue (the Pareto principle)?
- **How much (Q4):** How are customer order values distributed? What share of revenue comes from large orders?
- **Who (Q5):** Who are the most valuable customers, and what are their purchase patterns?

The flow "where, when, what, how much, who" is a description the AI added after the questions were chosen. The purpose of the analysis is to find growth opportunities for this online retailer.

I did not answer the second half of Q1, the growth potential of markets outside the UK. I did not calculate how each country changed over time. For countries outside the UK I looked only at the current revenue ranking (as a share of total revenue: Netherlands 2.8%, Ireland 2.7%, Germany 2.2%, France 2.0%).

The notebook states how the results would be used for only two questions.
- **Q3:** Before treating a high-revenue product as a core product, check how often it is bought. Products are split into four groups by revenue and frequency, with actions of focusing stock and marketing, checking one-off bulk orders, reviewing price, and trimming the long tail.
- **Q5:** Customers are split into four groups by revenue and purchase frequency. Core customers come first in a loyalty program. Customers who occasionally place large orders are noted as worth re-engaging, and the notebook says the data cannot tell whether they are wholesale or seasonal buyers. Small frequent buyers are an upselling opportunity, and the rest are low-engagement customers.

The other three questions do not state a use.

## 05 What I did first, and what I decided later

This was not an analysis that started with the questions already set. I separated what came first from what came later using the git history and the working conversations from the time.

**July 6 to 8, starting without questions**
- I added the raw data on July 6, and the first EDA notebook, pushed on July 8, has no questions. Its first cell says I tried to investigate every unusual value before defining the business objectives.
- The first few days went into checking unusual values one by one and took a long time, so I decided to set questions.

**July 8, five questions**
- I got candidate questions from GPT, organized them into a table and picked five. The questions were recorded after the output of the cells where I first looked at the data, and their wording has not changed since.
- The top-20% criterion for products was already in the question text.

**Decided after looking at the data**
- Cleaning rules (July 11–12): when I pointed out an unusual value, the AI checked it and proposed a rule, and I approved it.
- Revenue basis (July 11): gross revenue, where cancellation rows are removed and the original orders stay. The notebook says that pairing cancellations with their original orders was hard to implement reliably.

**Set on the same day as the results**
- The top-20% customer cut and the VIP rule (both revenue and order count above the median) are in the same commit as the results. From the conversation records, they were designed before I saw the results and there is no sign they were changed, but git cannot prove the order.

**December 1, changed later**
- It turned out that the largest order was one that had been cancelled on the same day. I added a rule that removes original sales rows that are exactly offset on the same day, and recalculated Q1 to Q5. The README says this rule was added after the EDA.

## 06 How it was checked

**Data cleaning.** There are seven rules, applied in execution order. The 541,909 raw rows become 528,997, and the countries go from 38 to 36.
- **Country name normalization:** 8,254 rows had their country name changed, and none were removed.
- **Non-country rows removed:** 507 rows with values that are not countries (Unspecified, European Community).
- **Same-day offset orders removed:** 600 rows, explained below.
- **Quantity of 0 or less removed:** 10,623 rows. Cancellation rows drop out here.
- **Unit price of 0 or less removed:** 1,181 rows.
- **Non-sale invoices removed:** 1 row of an invoice starting with A.
- **Revenue column created:** the raw data has no revenue column, so one was added.

**Handling cancellations.** Revenue is on a gross basis: cancellation rows are removed and the original orders stay. On that basis the largest order (£168,469.60, later cancelled and removed) was a problem. The same customer cancelled it for the same amount 12 minutes later on the same day, but the original order stayed and inflated December 2011 revenue and the large-order figures. So the rule removes a sale row when the same customer, the same product and the same unit price have a later cancellation on the same day with exactly the opposite quantity. That is 600 rows and 171 invoices worth £294,683.10, or 2.77% of gross revenue before the rule.
- **If other days are included:** 2,187 more rows than the same-day rule are removed, and the results barely change. The revenue share of orders above £5,000 is 16.72% and 16.5%, and the top 20% of customers hold 73.9% and 73.8%.
- **Without the rule:** the large-order share is 18.6%, the top 20% of customers hold 74.6%, and the non-VIP peak month becomes December. December 2011 revenue goes from £638,793 to £469,785.

**Statistical tests.** This project has no statistical tests. It uses only descriptive statistics such as shares, medians and distributions.

**Code checks.** There are 10 automated tests, and they cover only the cancellation offset rule. The other cleaning and analysis functions have no automated tests, and the notebook has no asserts.

**Number cross-check.**
- **Check cells in the notebook:** One cell compares cancellation (C) invoice rows with negative-quantity rows. All 9,287 cancellation rows have negative quantities, and 1,336 more rows have negative quantities without being cancellations. The notebook checks whether the top 20% of products make up 80% of revenue, finds 78.2%, and says it is not a strict 80/20 split. Other cells recalculate after checking the non-products mixed into the top 20%, check the non-sale invoices that remain after filtering, and check the missing rate.
- **December review:** The cause of the invoice-type totals not matching the total row count was found. The notebook's sum was taken after the 507 non-country rows had been removed, but its title said it was the raw data.
- **When the rule was added:** After adding the rule, Claude Code compared the row counts at each cleaning step and the new numbers against results it ran directly, and they matched from 541,909 down to 528,997.
- **Documents:** The numbers in the README, the notebook and the CSVs were cross-checked, and mismatches (the sentence about when the questions were set, the title of notebook cell 79, and the description of the non-VIP peak) were fixed in the analysis repository.
- **Not done:** I did not recalculate everything from scratch in another tool such as SQL.

## 07 What I found

**84.4% of revenue comes from the UK.** The UK accounts for £8.7M of £10.4M. The top countries outside the UK are the Netherlands at £285,446 (2.76%), Ireland at £278,940 (2.69%), Germany at £227,211 (2.19%), France at £207,693 (2.01%) and Australia at £138,220 (1.33%), as shares of total revenue including the UK. Together the five come to a little over a tenth of the UK. I did not calculate the growth potential of markets outside the UK.

**Monthly revenue was highest in November 2011.** It grew 82.6%, from £821,870 in December 2010 to £1,500,763 in November 2011. February (£523,465) and April (£528,302) 2011 were the lowest months, and revenue rose three months in a row after August (£742,998): £1,057,643 in September, £1,141,034 in October, then November. December 2011 has data only to the 9th, so its £469,785 does not mean revenue fell. The November surge coincides with the pre-Christmas season, but I did not test the cause.

**The top 20% of products make up 78.2% of revenue.** That is 803 of 4,019 products, short of 80%. It is close to the familiar 80/20, but about 1.8 percentage points short. Reaching 80% of revenue takes 21.6% of products (868). Purchase frequency was counted as the number of rows a product appears in. Of the top 20 products by revenue, 18 are also within the top 113 by frequency, but the product ranked 11th by revenue ranks 333rd by frequency, and the one ranked 12th ranks 3,706th. High revenue does not mean it sells often.

**Order values are skewed toward a few large orders.** An order is one invoice, and across 19,873 orders the median is £303.78 and the mean is £521.05. Orders above £500 make up 66.95% of revenue, above £1,000 make up 46.65%, above £5,000 make up 16.72%, and above £10,000 make up 8.33%. The 182 orders above £5,000 are 0.92% of all orders. The top 1% of orders (above £4,792.44), 199 orders, make up 17.52% of revenue. The largest order remaining after the rule is £52,941, and whether these large orders are wholesale cannot be checked because there is no customer-type column.

**The top 20% of customers make up 73.9% of their revenue.** That is 866 of 4,331 customers with a customer ID. VIPs, whose revenue and order count are both above the median (£672, 2 orders), number 1,720, and the other group has 2,611. VIP is a different rule from the top 20% of customers. The shares below are of each group’s revenue over all 13 months. November 2011 is the biggest month for both groups, with 13.1% of VIP revenue and 15.3% of the other group's revenue falling in that month. The other group leans more toward autumn: 41.5% of its revenue falls in September to November, against 35.5% for VIPs. I did not test why November peaks.

## 08 What this does not tell you

**Revenue numbers and cleaning**
- Only cancellations that exactly offset a sale on the same day were removed. Partial cancellations with a different quantity or price were not removed, and 6,117 cancellation rows with a customer ID have no exactly matching earlier sale. The 383 cancellation rows without a customer ID cannot be paired, and neither can cancellations of orders placed before the data starts (December 2010).
- Revenue is on a gross basis, so net revenue and returns were not examined. The cancellation rule was added after the EDA was finished, once the largest order turned out to be a same-day cancellation. Without the rule, the revenue share of orders above £5,000 is 18.6%, not 16.72%, and with other days included it is 16.5%.
- Rows without a customer ID (24.93%) were left out of the customer question.

**Scope and period**
- This is one retailer's transactions over one year, in the UK. The UK accounts for 84.4% of revenue, so the findings cannot be stretched to other countries or other businesses.
- I did not answer the second half of Q1, the growth potential of markets outside the UK, because I did not calculate how each country changed over time.
- December 2011 covers only up to the 9th, and November appears in the data once. Seasonality can be read only from the flow of a single year.

**Interpretation and checks**
- None of these explanations was tested, and the notebook gives no source for them: the November surge, the VIP peak in November, and large orders looking like wholesale. The data has no customer-type column, so wholesale and retail cannot be separated.
- With no statistical tests, I cannot say the concentration is not due to chance. The notebook has no asserts, the only automated tests cover the cancellation rule, and I did not recalculate everything from scratch in another tool.
- Product groups are split at the median of revenue and frequency using "at or above", while customer groups (VIP) use "above the median". The rules differ, and changing them would change the group sizes. The product groups also differ widely in size (of 4,019 products: 1,996 upper right, Star Product; 1,854 lower right, Low-price Popular; 167 lower left, General; and 2 upper left, Niche/Premium. Across is frequency, up is revenue).

## 09 Me and my AI tools

I used AI chat (GPT, Gemini, Claude) on the web to ask and check, and I did the analysis work for this project in Cursor. I asked Cursor about things I did not know while analyzing, and most of the code in the pipeline and the notebook cells was written by Cursor's AI. I wrote some code myself early on, and after that I decided what to look at.

I got the candidate questions from GPT and picked five of them. For the cleaning rules, when I pointed out an unusual value in the data, the AI checked it and proposed a rule, and I approved it. The AI designed the customer quadrants and the VIP rule. When interpreting the results, I was the first to suggest that the November surge was due to Black Friday, while the AI was the first to suggest the VIP peak in November and that large orders look like wholesale. All three were written in the notebook without sources and were not checked in code. In December the VIP and large-order wording was changed to "the cause was not tested" and "an estimate based on order values".

After the analysis, I used Claude Code for cleanup: correcting documented numbers, removing identifiers, adding aggregate CSVs, adding the same-day cancellation rule and regenerating results. In November and December, while the repository was being cleaned up, some commits were written together with Claude, and they carry a note saying so. There are 14 of them, including the 7 from December 1. They strengthened .gitignore and fixed outdated README references, kept run logs and title- or ID-level outputs from being pushed, replaced the customer IDs in charts and notebook outputs with ranks, and marked customer-level files as local only. On December 1, Claude Code added the same-day cancellation offset rule and brought the tests, outputs, notebook and README back in line. The analysis commits (July 6 to August 3) do not carry this note.

## 10 Sources

The data is the Online Retail data from the UCI Machine Learning Repository (Chen, 2015). It is provided under the Creative Commons Attribution 4.0 International license (CC BY 4.0). The raw data is not published on this site; only aggregated results are used. The analysis and charts were made for this project.

Source: UCI Machine Learning Repository, Online Retail (Chen, 2015), CC BY 4.0.

- [UCI Machine Learning Repository, Online Retail](https://archive.ics.uci.edu/dataset/352/online+retail)
- [DOI: 10.24432/C5BW33](https://doi.org/10.24432/C5BW33)
- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
