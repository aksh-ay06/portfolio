---
title: "Pollution and cancer"
tagline: "Tests whether industrial pollution helps predict cancer"
metric: "It didn’t help"
metricNote: "433,323 survey responses"
group: research
summary: "Survey-weighted regression and XGBoost on 433K BRFSS respondents, testing whether state-level industrial pollution is associated with self-reported cancer and whether it helps predict it."
lede: "I joined BRFSS 2023 (433,323 adults) to EPA facility data (69,416 facilities summed by state) and asked two questions: is pollution associated with self-reported cancer after adjustment, and does it improve prediction? The regression said yes and the classifier said no. Most of this write-up explains why the regression's yes is weaker than it looks."
result: "No predictive gain (test ROC-AUC 0.799 with and without pollution). The significant odds ratios mostly reflect differences between states"
date: 2026-02-08
order: 7
featured: true
repo: "https://github.com/aksh-ay06/BRFSS"
stack: ["samplics", "XGBoost", "SHAP", "scikit-learn", "pandas"]
---

## The question

Industrial emissions are a plausible cancer risk, and the public data for testing this is free. BRFSS is the CDC's annual phone survey of about 430,000 adults and asks whether the respondent has ever been told they had melanoma or another type of cancer. The EPA's P2 Mapping file lists toxic releases, greenhouse gases, criteria air pollutants, hazardous waste and water discharges for every reporting facility.

The problem is geography. The public BRFSS file only says which state a respondent lives in, so every exposure variable in this project is a state total assigned to everyone in that state. That limit applies to everything below.

## Data

| Source | Records | Use |
|---|---|---|
| BRFSS 2023 | 433,323 respondents, 43 of 350 columns kept | Outcome, individual covariates, survey design (strata `_STSTR`, PSU `_PSU`, weight `_LLCPWT`) |
| EPA P2 Mapping | 69,416 facilities | Five pollution totals summed per state and log-transformed: TRI releases, GHG, NEI criteria air pollutants, RCRA waste, DMR water load |

429,700 respondents (99.2%) matched a state in the EPA file.

## Weighted descriptives

BRFSS oversamples some groups, so unweighted rates are biased. I used `samplics` for design-based estimates, with Taylor-linearized standard errors that account for strata and PSUs. Weighted lifetime cancer prevalence is **7.92% (95% CI 7.76–8.08%)**.

![Weighted cancer prevalence by age group, rising from 0.9% at 18–24 to 20.1% at 65+](/images/brfss/prevalence-by-age.png)

Age dominates everything else: prevalence goes from 0.9% at ages 18–24 to 20.1% at 65 and over. State prevalence ranges from about 10.4% in Montana and Maine to 5.6% in Texas, and is lower still in the territories. The states at the top tend to have older populations, which matters later.

![Highest and lowest weighted cancer prevalence by state](/images/brfss/prevalence-by-state.png)

Before modeling, I plotted state prevalence against each pollution total:

![State-level scatter plots: NEI emissions r = 0.05, TRI releases r = 0.14, EPA demographic index r = −0.54](/images/brfss/state-pollution-vs-cancer.png)

At the state level, cancer prevalence is barely correlated with NEI air emissions (r = 0.05) or TRI releases (r = 0.14). The strongest correlation is with EPA's demographic index, and it is negative (r = −0.54). That index measures the share of low-income and minority residents, so it is mostly picking up which states are younger and more diverse.

## Inference: survey-weighted logistic regression

I fit two design-based logistic regressions (`samplics.SurveyGLM`) on 392,747 complete cases. Both adjust for age group, sex, race, current smoking, arthritis, heart disease, education and urban/rural status. The second also includes log NEI, TRI and GHG totals.

| Pollution term (per log unit, about 2.7× the emissions) | Odds ratio | 95% CI |
|---|---|---|
| NEI criteria air pollutants | 1.22 | 1.18–1.26 |
| TRI toxic releases | 0.79 | 0.77–0.82 |
| GHG emissions | 0.94 | 0.91–0.96 |

![Forest plot of selected odds ratios from the pollution-augmented model](/images/brfss/odds-ratios.png)

All three are "significant", but I don't think they mean much:

- **They point in opposite directions.** Two measures of industrial activity, one positive (NEI) and one negative (TRI), with neither showing much of a raw state-level correlation. This is what you get when correlated predictors act as a contrast that the model uses to separate states, not as exposures.
- **Adding them changes the other coefficients a lot.** The urban/rural odds ratio moves from 0.63 to 0.91, and every race coefficient shrinks by half or more on the log scale. Three numbers per state are effectively standing in for state fixed effects. They absorb geographic differences in age structure, race and screening that the individual covariates don't fully capture.
- **There are only about 50 independent exposure values.** Each pollution variable takes one value per state, but the standard errors are computed as if there were 390,000 observations of it. The strata are nested within states, so the design SEs largely ignore between-state variation, and these confidence intervals are almost certainly too narrow. A multilevel model with a state random intercept would be the honest version. I would expect it to widen the intervals considerably.

Smoking also looks odd. Current smoking has an odds ratio of 0.92 even without pollution in the model, and it becomes non-significant (p = 0.86) once pollution is added. This is probably not a pollution effect. `_RFSMOK3` puts former smokers in the "no" group, and people often quit after a cancer diagnosis, so the comparison is biased before pollution is added.

## Prediction: XGBoost with and without pollution

The second question was whether pollution helps rank individual risk. I trained the same XGBoost pipeline twice (300 trees, depth 5, learning rate 0.05, survey weights passed as sample weights): once on 36 individual features, and once with seven state-level EPA features added (the five log totals, the facility count and EPA's demographic index). I used a 60/20/20 train/validation/test split and 5-fold cross-validation on the training set.

| Model | CV AUPRC | CV ROC-AUC | Test AUPRC | Test ROC-AUC |
|---|---|---|---|---|
| Individual features only | 0.219 ± 0.005 | 0.795 ± 0.007 | 0.218 | 0.799 |
| + state pollution | 0.221 ± 0.004 | 0.794 ± 0.007 | 0.218 | 0.799 |

Adding pollution makes no difference. The two precision-recall curves overlap almost everywhere, at about 2.8 times the 7.8% base rate:

![Weighted precision-recall curves for the two models, almost identical](/images/brfss/pr-curve.png)

Calibration is good for both models, up to their highest predicted probabilities of about 0.3. With the threshold set for 75% recall on the validation set, test precision is 18%. That is reasonable for a screening flag, but this model could not be used for diagnosis.

SHAP for the pollution model shows where the signal is:

![Mean absolute SHAP values: age group far ahead, then race, education, sex and arthritis; rcra_total_log is the only pollution feature in the top 20, at 18th](/images/brfss/shap-importance.png)

Age group has more than four times the importance of the next feature, which is White race. This probably reflects age structure and screening as much as biology, since White respondents are older on average. Education, sex and arthritis come next. The only pollution feature in the top 20 is RCRA waste, in 18th place.

## A correction to my earlier version

I originally described the cross-validation as grouped by PSU, so that no survey cluster was split between train and test. The notebook reports 258,591 unique PSUs in a training set of 258,591 rows. In the 2023 public file each respondent has their own PSU, so the grouping had no effect and the folds are ordinary stratified folds. This doesn't change the results, because respondents are independent households, but the earlier claim was misleading.

## Takeaways

- **Association versus prediction:** in this data, the "association" between pollution and cancer is mostly a difference between states. The prediction comparison shows it adds no information about any individual.
- **Geography is the bottleneck, not modeling.** County-level linkage through the restricted BRFSS files, or a cancer registry with residential history, would be needed to test the exposure question properly.
- **Limitations:** cancer status is self-reported and lifetime, so it includes cancers diagnosed long before the period the emissions data covers. The design is cross-sectional. BRFSS excludes institutionalized adults and people without a phone.

## If I did this again

1. Fit a multilevel logistic model with a state random intercept, so the pollution terms are tested against between-state variation.
2. Adjust for state age structure and screening rates (BRFSS asks about screening) before reading any pollution coefficient.
3. Look at specific cancers where exposure is plausible, such as lung cancer, instead of all cancers combined.
