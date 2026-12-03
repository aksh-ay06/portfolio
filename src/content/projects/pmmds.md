---
title: "ML monitoring and drift detection"
summary: "A fare-prediction model with serving, PSI drift detection and champion/challenger retraining."
lede: "A small but complete model lifecycle: train a model, serve it, watch the inputs for drift, retrain, and replace the production model only if the new one is better."
result: "Drift alerts trigger retraining, and a challenger is promoted only if it beats the champion"
date: 2026-01-24
order: 3
featured: true
repo: "https://github.com/aksh-ay06/Production-ML-Monitoring-Drift-Detection-System"
stack: ["PySpark", "MLflow", "Prefect", "Prometheus", "FastAPI"]
---

## Problem

A deployed model can get worse without anyone noticing. I wanted to build the parts around the model that catch this: input checks, serving, drift detection and a safe way to swap in a new model.

## Approach

The data is NYC yellow taxi trips (about 500K rows after filtering), processed with PySpark. A gradient-boosted tree model predicts the fare from 12 features such as distance, duration, time of day and borough. Schema and range checks run on both training and inference inputs.

FastAPI serves the model from the MLflow registry and returns the model version and latency with each prediction. Every prediction is logged, and the Population Stability Index is computed for each feature with 20 bins. A feature with PSI above 0.2 raises an alert.

An alert starts a retraining run. The new model replaces the current one only if its RMSE is at least 0.5 lower, with MAE and R² as secondary checks. Prefect runs the pipelines, Prometheus collects metrics and the logs are structured JSON.

```text
client -> FastAPI /predict <-> MLflow registry
               |
               v
          inference log -> PSI per feature > 0.2 ?
                                  | yes
                                  v
                          train challenger -> beats champion ? -> promote
```

## What I learned

Training the model was the quick part. Most of my time went into deciding what should count as drift, and how much evidence to require before replacing a model.
