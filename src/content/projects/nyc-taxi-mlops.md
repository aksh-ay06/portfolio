---
title: "Taxi fare pipeline on GCP"
summary: "BigQuery to Cloud Run: dbt feature models, XGBoost training, and all infrastructure in Terraform."
lede: "A cloud-native pipeline that goes from BigQuery public data to a deployed model. Features are built with SQL and dbt, an XGBoost model is trained, and a FastAPI backend and Streamlit frontend both run on Cloud Run. All infrastructure is defined in Terraform."
result: "Terraform for GCS, BigQuery, Artifact Registry, Cloud Run and IAM"
date: 2026-02-09
order: 5
featured: false
repo: "https://github.com/aksh-ay06/Trip-Cost-Prediction"
stack: ["BigQuery", "dbt", "XGBoost", "Cloud Run", "Terraform", "Kestra"]
---

## Pipeline

```text
BigQuery public data -> GCS (Parquet) -> taxi_raw -> taxi_staging
  -> dbt: stg_taxi_trips -> fct_taxi_features
  -> XGBoost training -> model artifact in GCS
  -> FastAPI on Cloud Run <- Streamlit on Cloud Run
```

## Highlights

- **Infrastructure as code:** Terraform creates the buckets, BigQuery datasets, Artifact Registry, Cloud Run services, and IAM bindings.
- **Layered warehouse:** data moves through raw, staging, and production layers, and dbt builds the staging views and feature mart.
- **Orchestration:** Kestra runs each pipeline step in its own Docker container.
