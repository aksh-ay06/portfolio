---
title: "Two-stage recommender"
tagline: "Picks 12 products per shopper from 105,000"
metric: "21.8% better ranking"
metricNote: "than the best baseline"
group: ml
home: true
summary: "Two-tower and EASE retrieval with a LightGBM reranker, tested on MovieLens-1M and H&M. The MovieLens model also runs as a FastAPI service."
lede: "A retrieve-then-rank recommender I built from scratch. I tested it on MovieLens-1M against tuned baselines, with three split protocols and bootstrap confidence intervals, and then repeated it on the H&M Kaggle data (31.8M purchases, 105k articles)."
result: "+21.8% MAP@12 over the best baseline on H&M (offline). The served MovieLens model matches its offline NDCG exactly, at 9 ms p50"
date: 2026-11-07
order: 2
featured: true
repo: "https://github.com/aksh-ay06/two-stage-recommender"
stack: ["PyTorch", "LightGBM", "FastAPI", "Feast", "Docker", "FAISS"]
---

## Motivation

Most recommender tutorials train a two-tower model, report Recall@K and stop there. I wanted to build the second stage too, a ranker that scores a few hundred candidates with more features, and compare the whole thing against EASE. EASE is a closed-form linear model that beats many neural recommenders on MovieLens when it is tuned properly, so it seemed like a fair test.

I had three questions:

1. Does a learned reranker beat the retriever's own ordering once noise is accounted for?
2. Where does the improvement come from?
3. Does any of it carry over from a 3.7k-item movie catalog to a 105k-item fashion catalog?

## Design

```text
user history + profile
  |
  +-- two-tower --> top 200 --+
  +-- EASE -------> top 200 --+
                              |
                              v
             union, ~310 candidates per user
                              |
                              v
               38 features -> LightGBM LambdaRank -> top K
```

Two retrievers each take their top 200 items from the full catalog, and their union (about 310 items per user) is the candidate set. The two-tower model is written in PyTorch. The user tower uses user ID, demographics and the mean of the last 30 item embeddings; the item tower uses item ID, genres and release year. It is trained with in-batch softmax and a logQ correction for popularity. During training the user's history only includes items before the target, since otherwise the target leaks into its own input. EASE is the usual closed-form item-item model, with λ tuned on validation.

A LightGBM LambdaRank model then reranks the candidates using 38 features. These include both retrievers' scores and ranks, similarity to the user's last 5 items, item popularity and age, and how far the item is from the genres the user usually watches. User and item statistics are computed offline, so scoring a request is mostly lookups.

## Evaluation

I used three protocols: leave-last-5 per user (3 seeds), a global time split where every user shares one cutoff date, and leave-last-5 with only ratings ≥ 4 counted as positives. The global split is harder and closer to how a deployed system is used. The baselines (popularity, item-kNN and EASE) were tuned on grids wide enough that no selected value sat at the edge.

All choices were made on validation. Validation users were split 80/20. The 80% trained the rankers and the 20% picked between six ranker variants, including which candidate pool to use. After that everything was refit and the test set was scored once. Comparisons use a paired bootstrap over users with 2,000 resamples. On seed 42, validation picked a different variant than test would have (0.1763 vs 0.1751 on the holdout), and I kept validation's choice even though it lowers the headline number slightly.

## Results on MovieLens-1M

NDCG@10 on test:

| Protocol | Two-tower | EASE (tuned) | Two-tower cands + GBM | Two-stage | vs EASE |
|---|---|---|---|---|---|
| Leave-last-5, 3 seeds | 0.113 | 0.071 | 0.139 | 0.158 | +117% to +126% |
| Ratings ≥ 4 only | 0.086 | 0.072 | 0.114 | 0.130 | +80% |
| Global time split | 0.187 | 0.284 | 0.254 | 0.303 | +6.7% [+2.2, +11.4] |

![NDCG@K on the MovieLens test set for each system](/images/tsr-ndcg_at_k.png)

The global split is the row I care about most. My first version only used two-tower candidates, and on this split it lost to EASE by 10.7%. Adding EASE scores as ranker features barely helped (0.270, still below EASE's 0.284). Adding EASE as a second candidate source did help. The two-tower top 200 contained 31.7% of the items users rated next, and the union contained 48.7%. The ranker can only reorder what retrieval gives it.

Ablations on leave-last-5, averaged over 3 seeds:

| Ranking | Candidates | NDCG@10 | vs two-tower order |
|---|---|---|---|
| Two-tower score | two-tower | 0.1130 | – |
| Recency similarity only | two-tower | 0.0872 | −23% |
| GBM, no EASE features | two-tower | 0.1392 | +23% |
| GBM, all features | two-tower | 0.1556 | +38% |
| GBM, no recency features | union | 0.1330 | +18% |
| GBM, all features | union | 0.1601 | +42% |

Recency features were the most useful group (removing them cost 17%), but ranking by recency alone was 23% worse than the two-tower order, so the GBM is getting something from the combination. I also dropped a user-occupation feature after it made validation NDCG worse (0.1901 vs 0.1974). It is constant within each user's query group, and early stopping was firing at 74 trees instead of 152, so I think the ranker was using it to memorize users.

## H&M

I reran the same design on the H&M Personalized Fashion data with weekly splits, as in the Kaggle competition. Test is the last week, validation is the week before, and two earlier weeks add ranker training data. Most of the 1.37M customers have only a few purchases, so the user tower uses age, club status and recent purchases in place of a customer ID. There are four candidate sources (two-tower, EASE, the customer's past purchases and last week's best-sellers), which give about 163 articles per user.

Test results for 49,219 buyers with history, one seed:

| System | MAP@12 | Recall@12 | NDCG@12 |
|---|---|---|---|
| Popularity (last week) | 0.0091 | 0.0255 | 0.0161 |
| Re-buy, then popular | 0.0331 | 0.0634 | 0.0462 |
| EASE (tuned) | 0.0148 | 0.0394 | 0.0247 |
| Two-tower | 0.0076 | 0.0229 | 0.0140 |
| GBM on two-tower candidates | 0.0207 | 0.0419 | 0.0310 |
| Two-stage, four sources | 0.0404 | 0.0817 | 0.0581 |

The two-stage system beats "re-buy, then popular" by 21.8% on MAP@12 (95% CI +19.5% to +24.3%). These numbers can't be compared with the Kaggle leaderboard, which used a different week and included new customers.

Some things were different from MovieLens. Going from one to three weeks of ranker training data raised MAP@12 by about 7%, which was more than any model change I tried. The two-tower model ranks below last-week popularity on its own, but it has the highest recall of the four sources. Without the logQ correction its recall dropped from 9.5% to 0.7% in smoke runs. Even so, the union only contains 19% of what people go on to buy, so retrieval limits everything after it.

## Serving

I served the MovieLens-1M model as a FastAPI endpoint that takes a user ID and returns a ranked list. User features come from a Feast online store, and everything ships as a Docker image. H&M is not served (see limitations).

The thing I most wanted to avoid was training/serving skew. Features are computed once, by the same code the ranker was trained on, and written to Feast, and the service runs the same transform function on them. A unit test checks that online and offline features are identical. Replaying all 6,040 test users through the service gives the same metrics as the offline pipeline:

| Seed 44, test set | NDCG@10 | Recall@10 | NDCG@20 | Recall@20 |
|---|---|---|---|---|
| Offline pipeline | 0.1608 | 0.1838 | 0.2020 | 0.2802 |
| Served | 0.1608 | 0.1838 | 0.2020 | 0.2802 |

The load test found a bug the unit tests missed. At four concurrent requests some requests failed with `sqlite3.InterfaceError`, because FastAPI's threads were sharing one SQLite connection inside Feast. I switched to one Feast client per thread and added a concurrency test for it. Results after the fix, with two workers and the load generator on the same 4-core laptop:

| Concurrent requests | Requests/s | p50 | p95 | p99 | Failures |
|---|---|---|---|---|---|
| 1 | 95 | 9 ms | 14 ms | 18 ms | 0 |
| 4 | 161 | 23 ms | 31 ms | 37 ms | 0 |
| 16 | 102 | 100 ms | 130 ms | 170 ms | 0 |
| 32 | 146 | 180 ms | 330 ms | 470 ms | 0 |

Two workers saturate at about four requests in flight, so the Cloud Run config caps each instance at four and adds instances instead. Since the laptop was also running the load generator, these numbers are probably a lower bound.

I also injected faults into the feature store, and the first version handled them badly. An empty store returned popular items with HTTP 200, a failing store returned 500s while the health check still passed, and a slow store had no timeout. Now feature reads have a 100 ms deadline, and a store or ranker failure falls back to popular items with a reason that is counted in Prometheus. A readiness endpoint reads a real feature row. Each artifact build also gets an ID that is stored with both the model and the features, and the service won't use features from a different build. Each of these cases has a test.

A request takes 8.2 ms end to end at p50 on one CPU thread, and about 75% of that is the GBM. I also compared FAISS HNSW with brute-force search on synthetic catalogs. Brute force is faster below about 50k items; at 1M items HNSW is about 5× faster at 97.6% recall. I wrote Terraform for Cloud Run but haven't deployed it.

## Limitations

- Only the MovieLens leave-last-5 protocol has three seeds. The other results have one, so their confidence intervals only cover variation across users.
- Ranker selection on the global split is based on 104 holdout users, which is noisy.
- Neither dataset has impressions, so the ranker learns from what people interacted with and not from what they picked out of what they were shown. Checking that needs an online test, and I wrote an [A/B test plan](https://github.com/aksh-ay06/two-stage-recommender/blob/main/AB_TEST_PLAN.md) for it.
- EASE's item-item matrix is dense. At H&M's 105k articles it would need about 44 GB per worker, which is why only the MovieLens model is served.
- Served features are only as fresh as the last batch build, and the service doesn't log what it showed yet.

## Next steps

I'd like to try a sequential user tower (SASRec-style) to see whether it picks up the recency signal the GBM uses now. For H&M, retrieval is the bottleneck, so the next thing there is more candidate sources, such as items often bought together with a customer's recent purchases.
