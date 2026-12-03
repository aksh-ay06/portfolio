---
title: "Causal effects from observational data"
summary: "PSM, IPTW and doubly robust estimators checked against known ground-truth effects, with sensitivity analysis."
lede: "Estimates the causal effect of smoking on health outcomes with three families of estimators, then stress-tests the results. The data is synthetic but BRFSS-like, with **known ground-truth effects**, so each estimator can be checked against the true answer."
result: "Rosenbaum bounds, E-values, placebo and negative-control checks"
date: 2026-01-29
order: 7
featured: false
repo: "https://github.com/aksh-ay06/Causal-Impact-Analysis-of-Public-Policy-Interventions"
stack: ["EconML", "DoWhy", "statsmodels"]
---

## Methods

| Method | Estimands |
|---|---|
| Propensity Score Matching | ATE, ATT |
| Inverse Probability of Treatment Weighting | ATE, ATT |
| Doubly Robust (AIPW via EconML) | ATE, ATT, CATE |

The framework is the Rubin potential-outcomes model, with identification through backdoor adjustment on a DAG drawn from domain knowledge.

## Diagnostics (the part most analyses skip)

- Covariate balance checks with standardized mean differences and Love plots
- Overlap and positivity checks on the propensity scores
- **Rosenbaum bounds** and **E-values** to measure how strong unmeasured confounding would need to be to change the conclusion
- Placebo-treatment permutation tests and negative-control outcomes (falsification checks)
- Unit tests for every estimator and diagnostic module
