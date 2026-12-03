---
title: "Pollution and cancer prevalence"
summary: "Survey-weighted regression and XGBoost on 433K BRFSS respondents, asking whether state-level pollution predicts cancer."
lede: "I combined BRFSS 2023 (433,323 adults) with EPA pollution data (69,416 facilities) to check whether state-level pollution is associated with self-reported cancer, and whether it helps predict it. The two answers were different."
result: "Significant association (OR 1.22) but no gain in prediction (ROC-AUC 0.799 with or without it)"
date: 2026-02-08
order: 6
featured: true
repo: "https://github.com/aksh-ay06/BRFSS"
stack: ["samplics", "XGBoost", "SHAP"]
---

## Approach

BRFSS has a complex survey design with strata, PSUs and weights, so I used `samplics` to get estimates and standard errors that account for it. Facility-level pollution (TRI, GHG, NEI, RCRA and DMR) was summed by state, log-transformed and joined to respondents, and 99.2% of respondents matched.

For inference I fit a survey-weighted logistic regression, adjusted for age, sex, race, smoking, comorbidities, education and urbanicity. For prediction I compared XGBoost with and without the pollution features. Cross-validation was grouped by PSU so that respondents from the same survey cluster were never split between train and test. I used SHAP to look at both models.

## Findings

Weighted cancer prevalence was 7.92% (95% CI 7.76–8.08%). NEI air emissions were significantly associated with cancer (OR 1.22, 95% CI 1.18–1.26), and adding pollution moved the urban/rural odds ratio from 0.63 to 0.91.

Pollution did not improve prediction, though. Test ROC-AUC was 0.799 with and without it, and AUPRC was 0.218 in both cases (2.77× the base rate). In the SHAP rankings, individual factors such as age, arthritis and heart disease come first. State-level exposure is probably too coarse to say much about one person.

## Limitations

The outcome is self-reported, the design is cross-sectional, and the public data only has state-level geography. Linking at the county level would need the restricted BRFSS files.
