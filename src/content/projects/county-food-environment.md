---
title: "County food and health"
tagline: "Predicts county diabetes rates from local food data"
metric: "R² of 0.62"
metricNote: "about 2,500 counties"
group: research
summary: "Nested cross-validation, PCA and clustering, and bootstrap stability checks on about 300 USDA Food Environment Atlas indicators for about 2,500 U.S. counties."
lede: "A team project for IE 593 (Machine Learning) at West Virginia University. We used about 300 county-level food environment indicators to predict food insecurity, diabetes prevalence and obesity hotspots, then grouped counties by profile. The scores came out very high in two of the three tasks, and most of this write-up is about why."
result: "Diabetes R² 0.62 (nested-CV RMSE 1.02 pts). Food insecurity R² 0.99 and obesity ROC-AUC 1.00, both explained by what the features already contain"
date: 2025-12-11
order: 8
featured: false
repo: "https://github.com/aksh-ay06/Machine-Learning-Fall-2025"
stack: ["scikit-learn", "pandas", "Gradient Boosting", "PCA", "K-Means"]
---

Built with Mahfuza Maisha Mouri and Juan Marino, Fall 2025.

## The problem

The data is the USDA Food Environment Atlas joined across 2,514 training counties and 623 held-out test counties, with about 300 indicators. These cover food store access, assistance programs (SNAP, WIC, school meals), local prices and taxes, restaurants, and health and socioeconomic measures. There were three supervised tasks and one unsupervised one:

| Task | Target | Type |
|---|---|---|
| A | Household food insecurity, 2021–23 (%) | Regression |
| B | Adult diabetes prevalence, 2019 (%) | Regression |
| C | Obesity hotspot, 2022 (adult obesity at or above the 75th percentile) | Classification, 25% positive |
| D | County profiles | PCA + K-Means |

## Keeping time in order

Every indicator name ends in a year (`PCT_SNAP17`, `POVRATE21`), so I parsed the suffix and kept only features from the target's year or earlier. Food insecurity used features up to 2021 (276 columns), diabetes up to 2019 (207) and obesity up to 2022 (288). Without this filter the diabetes model could see 2020 health data while predicting 2019.

## Preprocessing

The Atlas codes missing values as −9999 and −8888. Left as numbers, they would have dominated scaling and the tree splits. The preprocessing was a scikit-learn pipeline, so each step was fit only on the training folds:

1. A custom transformer replaces the sentinels with NaN.
2. Columns with more than 40% missing values are dropped (25 columns, such as the 2020 supercenter and specialty-store counts).
3. Remaining gaps are filled with the median, since most county indicators are heavily skewed.
4. Everything is standardized for PCA and the linear model.

## Model selection

I used nested cross-validation: a 3-fold grid search inside each of 5 outer folds. The outer score therefore comes from data the tuning never saw. Random forest and gradient boosting were compared for the two regressions, and L2 logistic regression with balanced class weights was used for the classifier.

| Task | Best model | Nested-CV score | Held-out split |
|---|---|---|---|
| Food insecurity | Gradient boosting (200 trees, depth 3, lr 0.05) | RMSE 0.063 ± 0.069 | R² 0.994 |
| Diabetes | Gradient boosting (same settings) | RMSE 1.016 ± 0.056 | R² 0.617, MAE 0.81 |
| Obesity hotspot | Logistic regression (C = 1) | ROC-AUC 0.9995, PR-AUC 0.997 | 503/503 correct |

Gradient boosting beat the random forest on both regressions, but only by about 3 to 5%, which is within one fold's standard deviation.

## Why two of the scores are too good

**Food insecurity.** The 2021–23 food insecurity figure in the Atlas is a state-level estimate repeated for every county in that state. Our 623 test predictions contain only 57 distinct values across 47 states. The top features (WIC participation among women, school breakfast participation and the 2018–20 food insecurity rate) are also largely state-level program figures. So the model is mostly identifying which state a county is in. An R² of 0.994 shows that the pipeline works, not that county-level food insecurity can be predicted. If I did this again I would group the cross-validation folds by state.

**Obesity hotspots.** The hotspot label is a threshold on the 2022 obesity rate, and the features include the 2017 obesity rate for the same county. Obesity rates change slowly, so this is closer to a lookup than a prediction, and the calibration curve has the step shape you would expect. We said this in the presentation. A fair version of the task would drop earlier obesity measures, or predict the change.

**Diabetes** is the honest result. The 2015 diabetes rate accounts for 60% of the model's importance, and SNAP benefits per capita, 2017 adult obesity and low-access population counts each add a few percent. An R² of 0.62 is about what you would expect for a slow-moving chronic condition using five-year-old values plus some environment signal.

## Stability

I refit the final models on 200 bootstrap resamples and scored each one on its out-of-bag counties:

- Diabetes RMSE: mean 0.87, 95% interval 0.80–0.95
- Obesity ROC-AUC: mean 0.9996, 95% interval 0.997–1.000
- Food insecurity RMSE: mean 0.04, with a long right tail up to 0.20, which comes from resamples that miss a state

Over the same 200 resamples, random forest importances for food insecurity kept the same top two features, WIC women (0.66, coefficient of variation 0.02) and 2018–20 food insecurity (0.17, CV 0.05). Below those, CVs rise to 0.3–0.7, so the ordering from third place down should not be read too closely.

## County profiles

PCA kept 48 components (80% of the variance) from 255 cleaned features, and K-Means with k = 4 split the counties as follows:

- **Cluster 0** (1,087 counties, 43%): below-average use of assistance programs and the lowest food insecurity, 11.0%
- **Cluster 1** (1,022, 41%): high WIC, SNAP and school-breakfast participation, high child poverty, and the highest food insecurity, 14.2%
- **Cluster 2** (41, 2%): large urban counties, separated by raw store and restaurant counts
- **Cluster 3** (358, 14%): larger low-access populations, especially white and senior residents, 11.8%

Cluster 2 is an artifact of using absolute counts rather than per-capita rates, and those counties are the outliers on the first principal component. The split between clusters 0 and 1 is the useful one. It follows program participation and poverty, which agrees with the regression results.

## Slides

These are the slides we presented on December 11, 2025. Scroll sideways to see them all, or [download the PDF](/images/ml-fall-2025/ie593-food-environment-slides.pdf). The RMSE figures on slide 5 differ from the final notebook. The tables above use the notebook's numbers.

<div class="deck" role="region" aria-label="Presentation slides" tabindex="0">
<figure><img src="/images/ml-fall-2025/slide-01.jpg" alt="Title slide: Predicting Health Outcomes from Food Environment Data" width="1467" height="825" loading="lazy" /><figcaption>1 / 10 · Title</figcaption></figure>
<figure><img src="/images/ml-fall-2025/slide-02.jpg" alt="Problem framing: three supervised tasks and one unsupervised task" width="1467" height="825" loading="lazy" /><figcaption>2 / 10 · Problem framing</figcaption></figure>
<figure><img src="/images/ml-fall-2025/slide-03.jpg" alt="EDA: missingness handling and Spearman correlation heatmaps for each target" width="1467" height="825" loading="lazy" /><figcaption>3 / 10 · EDA</figcaption></figure>
<figure><img src="/images/ml-fall-2025/slide-04.jpg" alt="Processing pipeline: cleaning, transformation, nested CV, modeling" width="1467" height="825" loading="lazy" /><figcaption>4 / 10 · Pipeline</figcaption></figure>
<figure><img src="/images/ml-fall-2025/slide-05.jpg" alt="Regression results with top-15 feature importance charts for food insecurity and diabetes" width="1467" height="825" loading="lazy" /><figcaption>5 / 10 · Regression</figcaption></figure>
<figure><img src="/images/ml-fall-2025/slide-06.jpg" alt="Obesity hotspot classification and calibration curve" width="1467" height="825" loading="lazy" /><figcaption>6 / 10 · Classification</figcaption></figure>
<figure><img src="/images/ml-fall-2025/slide-07.jpg" alt="K-Means clusters plotted on the first two principal components" width="1467" height="825" loading="lazy" /><figcaption>7 / 10 · Clustering</figcaption></figure>
<figure><img src="/images/ml-fall-2025/slide-08.jpg" alt="Bootstrap metric distributions and confidence interval table" width="1467" height="825" loading="lazy" /><figcaption>8 / 10 · Bootstrap</figcaption></figure>
<figure><img src="/images/ml-fall-2025/slide-09.jpg" alt="Feature importance means and error bars across 200 bootstrap samples" width="1467" height="825" loading="lazy" /><figcaption>9 / 10 · Importance stability</figcaption></figure>
<figure><img src="/images/ml-fall-2025/slide-10.jpg" alt="Conclusions, limitations and future work" width="1467" height="825" loading="lazy" /><figcaption>10 / 10 · Conclusions</figcaption></figure>
</div>

## What I would change

- Group cross-validation folds by state, and treat the food insecurity target as the state-level value it is.
- Remove earlier measurements of the target (2017 obesity, 2015 diabetes), or predict the change, so the models have to rely on the food environment.
- Cluster on per-capita features so that county size does not form its own cluster.
