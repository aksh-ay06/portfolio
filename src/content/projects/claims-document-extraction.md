---
title: "Claims document extraction"
summary: "Turns OCR'd claim forms and supply invoices into schema-validated JSON through a rules → Haiku → Opus cascade. Fields are accepted only on checks the code can verify, and anything left unresolved goes to a reviewer."
lede: "Payers still receive many claim forms and invoices as scans. This pipeline reads the OCR text into typed JSON, sends only the fields it cannot verify to a stronger model, and routes what no tier can settle to a human reviewer, whose corrections become evaluation data."
result: "98.4% field accuracy on held-out documents, matching Opus alone at 24% lower cost; 68% of documents processed with no human review"
date: 2026-12-13
order: 0.6
featured: true
repo: "https://github.com/aksh-ay06/claims-document-extraction"
stack: ["Claude API", "Structured outputs", "Pydantic", "FastAPI", "pytest"]
---

![Review screen: the page on the left; flagged fields with each tier's reading and the failed check on the right](/images/cde-review-screen.png)

## Problem

In claims intake, a wrong value that is accepted without review is far more expensive than a field sent to a person: a misread member ID or charge flows straight into adjudication. So the headline metric is the **silent error rate**, the share of accepted fields that are wrong, reported alongside accuracy, review load and cost. A model's own confidence score is never used to decide what gets accepted.

## Approach

```text
OCR text -> rules (no cost) -> checks -> settled? -> accept
                                    | no
            Claude Haiku 5.5 reads the page -> checks + agreement -> settled? -> accept
                                    | no
            Claude Opus 5.5 reads the page; only its readings of unsettled fields are used
                                    | still unsettled
                                    -> human review queue
```

A field is accepted only when checks pass: NPI check digits, code and identifier formats, the value appearing on the page (allowing for common OCR character swaps), line charges summing to the total, or two independent tiers reading the same value. A printed total that does not add up is kept as printed and flagged, not silently corrected.

**A design the live run overturned.** The first version sent Opus only the unsettled fields together with the earlier readings, expecting a smaller request. It cost more: $0.018 per call against $0.010 for a full read, because a full read reuses a cached system prompt and the targeted request did not. That made the cascade 37% more expensive than Opus alone on held-out documents. Switching to the full read reduced held-out cost from $0.0134 to $0.0074 per document with equal or better accuracy, re-scored from recorded responses without new API calls.

## Evaluation

No public set of labelled claim forms exists, so documents come from a seeded generator using real HCPCS and ICD-10-CM codes, with deliberate traps such as a referring-provider NPI printed next to the billing NPI and totals that do not add up. The held-out set of 60 documents, scored below, includes 17 in a layout the rules have never seen. "Reviewed" is the share of fields sent to a person; "Docs automatic" is the share of documents with none.

| Strategy | Accuracy | Silent errors | Reviewed | Docs automatic | Valid JSON | Cost / doc |
|---|---|---|---|---|---|---|
| Rules | 64.2% | 4.3% | 36.3% | 41.7% | 45.0% | $0 |
| Haiku 5.5 | 97.4% | 1.2% | 5.4% | 65.0% | 86.7% | $0.0003 |
| Opus 5.5 | 98.4% | 0.8% | 4.2% | 70.0% | 91.7% | $0.0098 |
| **Cascade** | **98.4%** | **0.7%** | 4.3% | 68.3% | **95.0%** | $0.0074 |

**Choosing between Haiku and the cascade.** Haiku alone costs about 25 times less ($0.30 per thousand documents against $7.40) and is already 97.4% accurate. What the cascade buys is fewer wrong values entering adjudication unreviewed (0.7% of accepted fields against 1.2%) and more documents that produce valid JSON (95.0% against 86.7%). Whether that is worth the difference depends on what a wrong accepted value costs downstream. Against Opus on every page, the cascade matches accuracy at 24% lower cost on held-out documents, 45% on the development set and 79% on clean scans.

Every model response from the live run is recorded, so CI re-scores every strategy without an API key. The full evaluation, all strategies on both sets, cost $2.34.

## How it was built

I built this with Claude Code as a pair programmer. The repository's `DECISIONS.md` records each design choice, including approaches that were tried and not adopted.

## Limitations

- The documents are synthetic. Real scans, and real OCR errors, vary more.
- The pipeline takes text only: there is no OCR stage and no page images are sent to the models, so a value destroyed by OCR can be flagged but not recovered.
- Format checks validate the shape of codes, not membership in the full HCPCS and ICD-10-CM code sets.
