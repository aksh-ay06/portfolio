---
title: "Coverage policy assistant"
summary: "Cited answers to Medicare coverage questions from the 345 national coverage policies (NCDs), with a refusal when the policy doesn't answer. Hybrid retrieval, Claude with structured output, and evals for retrieval, answers and faithfulness."
lede: "A reviewer aid for claims and prior-authorization staff. You ask a coverage question in plain words and get an answer, the conditions that apply, and quotes from the policy that are checked word for word. When national policy doesn't answer the question, it says so instead of guessing."
result: "Answers 49/51 answerable training questions and refuses 9/9 unanswerable ones, every quote verbatim; held-out sets run once"
date: 2026-12-06
order: 0
featured: true
repo: "https://github.com/aksh-ay06/coverage-policy-assistant"
stack: ["Claude API", "BM25", "sentence-transformers", "FastAPI", "Docker", "pytest"]
---

![The web demo: acupuncture limits with quoted citations, a refusal for hearing aids, and a plain-language PSA question](/images/cpa-demo.gif)

## Problem

Claims and utilization-management reviewers check national coverage before they approve a claim or a prior-authorization request. The rules are spread over 345 National Coverage Determinations (NCDs) from CMS, and people ask about them in their own words ("a breathing machine for sleep apnea"), not the policy's ("CPAP for obstructive sleep apnea"). A wrong answer that sounds confident is worse than no answer, so the assistant has to cite its source and refuse when the policy is silent.

## Design

```text
CMS Coverage API -> clean HTML -> section-aware chunks (1,171)
                                   |
question -> BM25 + embeddings (RRF) -> top 5 + each NCD's rules section
                                   |
               Claude (structured output) -> answer, conditions, quotes
                                   |
                  every quote checked against the chunks it cites
                  (one retry, then downgrade to a refusal)
```

- **Retrieval:** BM25 written from scratch plus bge-small embeddings, merged with reciprocal rank fusion. On plain-language questions recall@5 rose from 0.76 (BM25) to 0.96.
- **Context:** besides the top 5 chunks, each retrieved policy brings its coverage-rules section. This took answered questions from 0.879 to 0.939, because the right policy was often retrieved through its background section while its rules sat outside the top 5.
- **Answering:** Claude Opus 5.5 returns a typed answer (supported or not, answer, conditions, citations). Code, not the model, checks that each quote appears in the cited chunk.
- **Serving:** a FastAPI app with a one-page demo, and a Docker image with CPU-only PyTorch and the index built in.

## Evaluation

I wrote 60 training questions, 48 of them in plain wording, including deliberate traps such as hearing aids, which pull in the cochlear-implant policy. Then I wrote two held-out sets from policies sampled with a fixed seed. Labels were frozen before each held-out run, and each set was run once.

| | Answered (answerable) | Refused (unanswerable) | Quotes verbatim |
|---|---|---|---|
| Training, 60 questions (default config) | 0.961 | 1.00 | 1.00 |
| Held-out set 1, 36 questions | 0.931 | 1.00 | 1.00 |
| Held-out set 2, 35 questions | 1.00 | 0.714 | 1.00 |

The held-out runs used the reranker, which was the default at the time. Both misses on set 2 turned out to be my label errors (the answers were grounded and correct), but the score stays as recorded because the labels were frozen. A question costs about $0.034 and takes 6.8 s at p50.

A cross-encoder reranker reached recall@5 1.00 on the training questions, but on held-out set 1 it was worse than plain hybrid (0.931 vs 0.966). I made it the default and then switched back, and the reasoning for both decisions is in the repo.

A quote can exist and still be misread, so I added a faithfulness judge (Claude Sonnet 5.5) that grades each claim against the excerpts. Before trusting it, I checked it against 30 answers I labelled by hand. It caught 10 of 10 unfaithful answers (kappa 0.857). Its two false alarms were both on hedges such as "a reviewer will check the claim".

## Next steps

I'm fixing the judge's hedge false alarms and measuring the fix on a new label set, and I'm comparing cheaper answering models against Opus. The next project uses this one as a tool: an agent that triages claim exceptions with policy, claims and provider tools and a human approval step.

The [system design write-up](/writing/coverage-assistant-system-design) covers the decisions in more detail.
