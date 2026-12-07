---
title: "Designing a coverage assistant that cites or refuses"
description: "The system design behind a RAG assistant for Medicare coverage policy: how the data is chunked, how retrieval and context assembly work, why code checks every quote, and how I evaluated it without fooling myself."
date: 2026-12-06
---

This is a write-up of the design decisions behind my [coverage policy assistant](/projects/coverage-policy-assistant), a question-answering system over the 345 Medicare National Coverage Determinations (NCDs). The code, the eval sets and a dated log of every decision are in the [repo](https://github.com/aksh-ay06/coverage-policy-assistant).

## Requirements

The user is a claims or prior-authorization reviewer who needs to know what national policy says before deciding on a request. That shapes the requirements more than any technical choice:

- **Every statement needs a source.** A reviewer has to be able to check the answer against the policy text, so the answer quotes it and names the NCD and section.
- **Refusing beats guessing.** If the NCDs don't answer the question, the right output is "national policy doesn't say", not a plausible-sounding answer. A confident wrong answer can approve or deny a claim.
- **Plain language in, policy language out.** People ask about "a breathing machine for sleep apnea", and the policy says "CPAP for obstructive sleep apnea". Retrieval has to bridge that.
- **Cost and latency only need to be reasonable.** It's a reviewer aid, not a real-time API: a few seconds and a few cents per question is fine.

Non-goals for v1: local coverage policies (LCDs), commercial payers, and parsing messy PDFs. NCDs come as structured JSON from the CMS Coverage API, so v1 measures retrieval and grounding, not document parsing.

## The pipeline

```text
ingest    CMS Coverage API -> unescape and clean HTML -> 345 NCDs (cached)
chunk     NCD sections -> chunks of up to 1,500 characters (1,171 in total)
retrieve  question -> BM25 + bge-small embeddings -> reciprocal rank fusion
context   top 5 chunks + each retrieved NCD's coverage-rules chunk
answer    Claude, structured output -> {supported, answer, conditions, citations}
check     each quote must appear verbatim in its cited chunk -> retry once -> refuse
serve     FastAPI (/ask, /search, /health, demo page), Docker
```

Each stage is a plain Python module with one job, and every stage after ingestion is deterministic except the answer. That made it possible to test most of the system without calling a model.

## Chunking follows the policy's structure

An NCD has named sections: a description of the item or service, the indications and limitations (where the coverage rules are), and so on. I chunk within sections, so a chunk never mixes background with rules, and every chunk carries its NCD ID, title, section, version and effective date. The section matters later, because context assembly looks for rules sections by name.

One policy broke this. NCD 280.1 is a 16,000-character reference list of durable medical equipment, one line per item ("Telephone Alert Systems: Deny"). A question about a bedside commode needs one row, and a 1,500-character chunk of 40 rows dilutes it. I added one extra chunk per row of that list. Some rows only say "See Patient Lifts", so a row like that also carries the row it points to. List-style questions went from recall@5 0.80 to 1.00.

## Retrieval: two cheap signals, fused by rank

BM25 is good at exact policy terms ("AHI", "TAVR") and bad at paraphrase. Embeddings are the opposite. I use both: BM25 written from scratch (with plural stripping, so "humidifier" matches the "Humidifiers" row) and `bge-small-en-v1.5` embeddings run locally on CPU. They are combined with reciprocal rank fusion (k = 60), which merges ranks rather than scores, so there are no weights to tune and no score scales to calibrate.

| Retriever | Plain-language recall@5 | All questions recall@5 | p50 query |
|---|---|---|---|
| BM25 | 0.76 | 0.82 | 2 ms |
| Dense (bge-small) | 0.90 | 0.91 | |
| Hybrid (RRF) | 0.96 | 0.97 | 37 ms |
| Hybrid + cross-encoder rerank | 1.00 | 1.00 | 1.8 s |

The reranker row shows the most useful lesson of the project. A cross-encoder over the hybrid top 20 fixed the two training questions it was added for, and recall@5 reached 1.00. I made it the default. Then the first held-out set came back, and the reranker was *worse* than plain hybrid there (recall@5 0.931 vs 0.966, MRR 0.871 vs 0.899). Most of its training gain was fitted to the questions it was chosen to fix. Hybrid is the default again, and the reranker is kept as an option.

## Context assembly: measure what the model reads

My first answer eval wrongly refused 4 of 33 answerable questions. In two of them the right policy *was* retrieved, but only its background section. The rules were ranked just outside the top 5, so the model, correctly, said the excerpts had no coverage criteria.

The real bug was in my metric. Retrieval recall counted the first five distinct NCDs from a 50-chunk pool (0.97), but the model reads the top five *chunks*. Measured on what the model actually sees, the right rules section was there for only 0.864 of questions.

The fix is a small rule: for every NCD among the top chunks that has no rules chunk, add its best-ranked rules chunk, plus the opening rules chunk, which often holds the main criteria. The context barely grows: the first version of the rule took it from 5 to 5.24 chunks on average. Answered questions went from 0.879 to 0.939, and I changed the retrieval eval to report what reaches the model, not only what is in the pool.

A second rule caps list rows at one per NCD in the context, so the DME list can't fill all five slots with neighbouring rows and push out the policy that actually answers the question.

## Answering: a typed contract, then code checks it

The model (Claude Opus 5.5, effort medium) returns structured output, not free text:

```text
Answer
  supported:   bool         # false = national policy doesn't answer this
  answer:      str
  conditions:  list[str]    # limits, frequencies, criteria
  citations:   list[{chunk_id, quote}]
```

The prompt asks for quotes, but I don't trust the prompt to enforce it. After the call, code checks that each quote appears verbatim (ignoring case and whitespace) in the chunk it cites. If any check fails, the model gets one retry with the failures listed. If it fails again, the answer is downgraded to `supported = false`. An unverifiable answer becomes a refusal, which matches the requirement that refusing beats guessing.

Every request is logged as one JSON line: request ID, model, prompt version, chunk IDs, latency, tokens and cost. Prompts are versioned files (`answer_v1.md`, `answer_v2.md`), so every logged answer and every eval result says which prompt produced it.

## Evaluation without fooling myself

The design is only as good as the evals, so most of my time went there.

**Questions.** I wrote 60 training questions: 48 in plain wording, some about list-style policies and lab tests, and 9 unanswerable traps. One example is hearing aids. No NCD addresses them, but retrieval pulls in the cochlear-implant NCD, which looks like an answer and isn't. Every label cites the NCD section it comes from.

**Held-out sets.** Every fix above was designed on the training questions, so the training score is optimistic by construction. I wrote two held-out sets from policies sampled with a fixed seed, froze the labels, and ran each set once. Nothing was changed because of a held-out result.

| | Answered (answerable) | Refused (unanswerable) | Quotes verbatim |
|---|---|---|---|
| Training, 60 questions | 0.961 | 1.00 | 1.00 |
| Held-out set 1, 36 questions | 0.931 | 1.00 | 1.00 |
| Held-out set 2, 35 questions | 1.00 | 0.714 | 1.00 |

On set 2, both "unanswerable" questions the system answered turned out to be *my* labelling mistakes. The medical alert button is in the DME list, and tattoo removal falls under the general laser policy. The answers were grounded and correct. The score stays as recorded, because changing frozen labels after seeing results defeats the point of freezing them.

**Faithfulness.** The verbatim check proves a quote exists. It can't tell whether the answer *means* what the quote says: a visit count of 20 next to a quote that says 12 still passes. So a second model (Claude Sonnet 5.5, a different model from the one that writes the answers) splits each answer into claims and grades each one against the excerpts as supported, unsupported or contradicted. Code, not the judge, decides the verdict.

I didn't trust the judge until I had checked it against my own labels. I built 30 items, 10 of them with a planted error such as a changed number, a flipped rule or a dropped "only if". I labelled all 30 by hand before running the judge. It caught all 10 unfaithful answers (kappa 0.857 with my labels) and raised two false alarms, both on hedges like "a reviewer will check the claim". I'm now fixing those hedges, and I'm measuring the fix on a *new* label set, because re-scoring on the items that exposed the problem would just reward fitting them.

## Serving

The API calls the same functions the evals measure, with no separate demo prompt and no skipped checks, so the eval numbers describe what the demo serves. `/search` is retrieval only and costs nothing; `/ask` runs the whole pipeline. The index is built once at startup. A missing API key returns a 503 that says how to fix it instead of a stack trace.

The Docker image installs CPU-only PyTorch (it only embeds short queries, so the CUDA wheels would be gigabytes of dead weight). It downloads the policies and builds the index at build time, so the container is ready in about 10 seconds. It runs as a non-root user with a health check, and the API key is passed in at run time, never baked into the image.

## Cost and latency

A question costs about $0.034 and takes 6.8 s at p50 (15 s at p95). Almost all of that is the answering call. Retrieval is 37 ms, and the judge, when the eval runs it, adds about 40% to the cost. For a reviewer aid that's acceptable. If it weren't, the first things I'd measure are a smaller answering model on the same eval set and caching the answers to common questions.

## What would change at scale

- **More policies.** LCDs and commercial policies are PDFs with tables and footnotes. Parsing becomes a real stage with its own eval, and the corpus grows from hundreds to tens of thousands of documents. BM25 and embeddings still work at that size, but the index would move from in-memory to a search service.
- **Policy versions.** NCDs change. Every chunk already carries its version and effective date. A production system would answer "as of the date of service", which means keeping old versions rather than replacing them.
- **Multiple users.** The demo has no auth and no rate limits, which is fine on localhost and not anywhere else. Because `/ask` costs money per call, auth and a spending cap come before any public deployment.
- **Monitoring.** The request log already has latency, tokens and cost per request. The next step is summarising it over real traffic and sampling answers for the faithfulness judge, so quality is measured on real questions and not only on the eval set.

## What I'd keep

The two decisions I'd repeat on any RAG project are measuring retrieval on what the model actually reads, and keeping the system's guarantees in code (verbatim quotes, refusal on failure, a verdict computed from the judge's claims) rather than in the prompt. The third is to write the held-out set before you need it, and then leave its score alone, even when a mistake in it is your own.
