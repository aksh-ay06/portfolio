---
title: "Claims document extraction"
summary: "OCR'd claim forms and supply invoices to schema-validated JSON through a rules → Haiku → Opus cascade. Fields are accepted on checks code can verify, not on the model's confidence, and the rest go to human review."
lede: "Payers still receive claim forms and invoices as scans. This pipeline reads the OCR text into typed JSON, escalates only the fields it can't verify to a stronger model, and sends what no tier can settle to a reviewer, whose corrections become eval data."
result: "Opus-level accuracy (98.4% of fields on held-out) at 24–45% lower cost per document, 79% lower on clean scans; 0.7% of accepted fields wrong"
date: 2026-12-13
order: 0.6
featured: true
repo: "https://github.com/aksh-ay06/claims-document-extraction"
stack: ["Claude API", "structured outputs", "Pydantic", "FastAPI", "pytest"]
---

![Review screen: page image on the left, flagged fields with each tier's reading and the failed check on the right](/images/cde-review-screen.png)

## Problem

A wrong member ID or a misread charge that goes through unreviewed costs more than a field sent to a person. So the measure that matters is not accuracy alone but the *silent error rate*: the share of accepted fields that are wrong. And a model's own confidence score can't decide what gets accepted.

## Design

```text
OCR text -> rules (free) -> checks -> settled? -> accept
                                  | no
            Claude Haiku 5.5 reads the page -> checks + agreement -> settled? -> accept
                                  | no
            Claude Opus 5.5 reads the page; only its readings of open fields count
                                  | still unsettled
                                  -> review queue
```

A field is accepted when checks pass: NPI check digits, code and ID formats, the value appearing on the page (allowing for common OCR swaps), line charges adding up to the total, or two independent tiers agreeing. A printed total that doesn't add up is kept as printed and flagged, not "fixed".

**A design the live run overturned.** The first version sent Opus only the open fields, with the earlier readings, expecting a small request. It cost more: $0.018 per call against $0.010 for a full read, because a full read reuses a cached system prompt and the targeted request doesn't. On held-out, that made the cascade 37% dearer than Opus alone. Switching to the full read cut the held-out cost from $0.0134 to $0.0074 per document, at equal or better accuracy, re-scored from recorded responses with no API calls.

## Evaluation

No public set of labelled claim forms exists, so documents come from a seeded generator with real HCPCS and ICD-10-CM codes and deliberate traps (a referring-provider NPI next to the billing NPI, totals that don't add up). The held-out set adds a layout the rules have never seen.

| Strategy | Held-out accuracy | Held-out silent errors | Held-out cost / doc | Dev cost / doc |
|---|---|---|---|---|
| Rules only | 64.2% | 4.3% | $0 | $0 |
| Haiku 5.5 only | 97.4% | 1.2% | $0.0003 | $0.0004 |
| Opus 5.5 only | 98.4% | 0.8% | $0.0098 | $0.0109 |
| **Cascade** | **98.4%** | **0.7%** | **$0.0074** | **$0.0060** |

Every model response from the live run is recorded, so CI re-scores every strategy without an API key. The full evaluation, all strategies on both sets, cost $2.34.

## Limitations

- Synthetic documents; real scans and real OCR errors vary more.
- Text in, no OCR stage and no page images to the models: a value the OCR destroyed can be flagged but not recovered.
- Format checks validate code shapes, not membership in the full code sets.
