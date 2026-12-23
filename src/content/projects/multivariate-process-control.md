---
title: "Process control baseline"
tagline: "Finds abnormal readings in unlabeled factory data"
metric: "68 of 552 flagged"
metricNote: "209 measurements each"
group: research
summary: "Phase I statistical process control on an unlabeled manufacturing dataset with 552 observations of 209 variables: PCA, two outlier detectors, and a Hotelling's T² chart built from the in-control data that remained."
lede: "A course project for IENG 551 (Quality and Reliability Engineering) at West Virginia University. The data was a mix of in-control and out-of-control observations with no labels and no variable names. The job was to separate the two, estimate the in-control mean and covariance, and set a control limit for monitoring new data."
result: "68 of 552 observations flagged out of control (56 by Elliptic Envelope, 25 by Mahalanobis distance, 13 by both). Baseline mean and covariance estimated from the other 484, with a T² limit of 495.5 for new observations"
date: 2025-12-01
order: 9
featured: false
repo: "https://github.com/aksh-ay06/Quality-and-Reliability-Engineering-Final-Project"
stack: ["scikit-learn", "SciPy", "NumPy", "pandas", "Matplotlib"]
---

Solo project, Fall 2025.

## The problem

A control chart needs a baseline: the mean and covariance of the process when it is running normally. Here the historical data was 552 observations of 209 anonymized variables, and an unknown share of them came from the process running abnormally. Fitting the baseline to everything would stretch the covariance around those observations and hide future problems of the same kind. So the first step, Phase I, is to find and remove them.

The data had no missing values, but the variables were on very different scales (one sits near 0, another near 1,200) and many were skewed or had outliers.

## Approach

1. **Standardize and reduce.** After standardizing all 209 variables, PCA kept the first 46 components, which explain 85% of the variance.
2. **Elliptic Envelope.** A robust (minimum covariance determinant) fit in the 46-component space, with contamination set to 10%. It flagged 56 observations.
3. **Mahalanobis distance.** Squared distances in the same space, compared with a χ² limit with 46 degrees of freedom at α = 0.01 (71.2). This flagged 25 observations.
4. **Union.** An observation counts as out of control if either method flags it. Only 13 were flagged by both, which gives 68 out of control and 484 in control.
5. **Baseline and chart.** The in-control mean vector (209 values) and covariance matrix (209 × 209) came from the 484 observations. Hotelling's T² was computed for all 552, with a control limit of 495.5 from the F distribution (p = 209, m = 484, α = 0.01). The notebook also has a function that applies the same limit to new observations.

On the chart, the 484 in-control observations sit mostly around 150–250, and the flagged ones are the large spikes, some of them above 1,000.

## Slides

This is the report I submitted in December 2025. Scroll sideways to see all the slides, or [download the PDF](/images/qre-fall-2025/ieng551-mspc-report.pdf).

<div class="deck" role="region" aria-label="Report slides" tabindex="0">
<figure><img src="/images/qre-fall-2025/slide-01.jpg" alt="Title slide: IENG 551 Quality and Reliability Engineering Project" width="1467" height="826" loading="lazy" /><figcaption>1 / 10 · Title</figcaption></figure>
<figure><img src="/images/qre-fall-2025/slide-02.jpg" alt="The challenge: 552 observations of 209 anonymized variables, a mix of in-control and out-of-control data" width="1467" height="826" loading="lazy" /><figcaption>2 / 10 · Problem</figcaption></figure>
<figure><img src="/images/qre-fall-2025/slide-03.jpg" alt="Exploratory analysis: boxplots and histograms showing scale differences and skewed variables" width="1467" height="826" loading="lazy" /><figcaption>3 / 10 · EDA</figcaption></figure>
<figure><img src="/images/qre-fall-2025/slide-04.jpg" alt="PCA scree plot: 46 components explain 85% of the variance" width="1467" height="826" loading="lazy" /><figcaption>4 / 10 · PCA</figcaption></figure>
<figure><img src="/images/qre-fall-2025/slide-05.jpg" alt="Elliptic Envelope with 10% contamination flags 56 observations; PC1 versus PC2 score plot" width="1467" height="826" loading="lazy" /><figcaption>5 / 10 · Elliptic Envelope</figcaption></figure>
<figure><img src="/images/qre-fall-2025/slide-06.jpg" alt="Histogram of squared Mahalanobis distances with the chi-square limit of 71.2, flagging 25 observations" width="1467" height="826" loading="lazy" /><figcaption>6 / 10 · Mahalanobis distance</figcaption></figure>
<figure><img src="/images/qre-fall-2025/slide-07.jpg" alt="Flow diagram: 552 observations, PCA, two detectors, union, 484 in control and 68 out of control" width="1467" height="826" loading="lazy" /><figcaption>7 / 10 · Final split</figcaption></figure>
<figure><img src="/images/qre-fall-2025/slide-08.jpg" alt="In-control mean vector and covariance matrix estimated from the 484 in-control observations" width="1467" height="826" loading="lazy" /><figcaption>8 / 10 · Baseline</figcaption></figure>
<figure><img src="/images/qre-fall-2025/slide-09.jpg" alt="Phase I Hotelling T-squared chart for all 552 observations with an upper control limit of 495.5" width="1467" height="826" loading="lazy" /><figcaption>9 / 10 · T² chart</figcaption></figure>
<figure><img src="/images/qre-fall-2025/slide-10.jpg" alt="Conclusions and the path to Phase II monitoring" width="1467" height="826" loading="lazy" /><figcaption>10 / 10 · Conclusions</figcaption></figure>
</div>

## What I would change

- **Use the Phase I limit for the Phase I chart.** The 495.5 limit is the right kind for a new observation that played no part in estimating the baseline. The 484 in-control points did, and for them the exact limit comes from a beta distribution. With p = 209 and m = 484 it is about 245, half of 495.5. In-control points between 245 and 495 should be removed and the baseline re-estimated, repeating until nothing is left above the limit. The dataset isn't in the repo, so I haven't rerun this to count how many points it would remove.
- **Make the Mahalanobis step robust.** It used the ordinary covariance of all 552 points, outliers included, which inflates the covariance and can hide the outliers. That may be part of why it flagged only 25 points to the Elliptic Envelope's 56. Using the robust covariance from the Elliptic Envelope fit instead would fix this.
- **Don't let contamination set the answer.** Contamination at 10% means the Elliptic Envelope flags about 10% of points by construction (56 of 552). The share of out-of-control data should come out of the analysis, for example from where the robust distances separate, not be fixed in advance.
- **Monitor in the space the detection used.** Outliers were found in 46 principal components, but the T² chart uses all 209 raw variables, with a 209 × 209 covariance estimated from 484 points. A chart on the 46 components, plus a squared prediction error chart for the remaining variance, would be more stable and more consistent.
- **Test Phase II on data the baseline hasn't seen.** The Phase II example runs on the last 50 historical rows, which were already part of Phase I. A real check needs held-out data or simulated shifts, to measure how quickly the chart detects them (average run length).
