---
title: "Coverage policy assistant"
summary: "Cited answers to Medicare coverage questions from CMS's 345 National Coverage Determinations, with a refusal when the policy is silent. Hybrid retrieval, Claude with structured output, quotes checked in code, and held-out evals."
lede: "A reviewer aid for claims and prior-authorization staff. You ask a coverage question in plain words and get an answer, the conditions that apply, and quotes from the policy that code checks word for word. When national policy doesn't answer the question, it says so instead of guessing."
result: "49/51 answerable training questions answered and 9/9 unanswerable ones refused, every quote verbatim. Two frozen held-out sets, each run once"
date: 2026-12-06
order: 0
featured: true
repo: "https://github.com/aksh-ay06/coverage-policy-assistant"
stack: ["Claude API", "BM25", "sentence-transformers", "FastAPI", "Docker", "pytest"]
---

![The web demo: acupuncture limits with quoted citations, a refusal for hearing aids, and a plain-language PSA question](/images/cpa-demo.gif)

## Problem

Before approving a claim or a prior-authorization request, a reviewer has to check what national Medicare policy says. Those rules are spread over 345 National Coverage Determinations (NCDs). People ask about them in their own words ("a breathing machine for sleep apnea"), not the policy's ("CPAP for obstructive sleep apnea"). A confident wrong answer can approve or deny a claim, so this tool has two hard requirements: every statement must cite the policy text, and when the policy doesn't answer the question, the right output is a refusal.

The NCDs come as structured JSON from the CMS Coverage API. That leaves PDF parsing out of version 1 and keeps the evals focused on retrieval and grounding.

## Design

```text
CMS Coverage API -> clean HTML -> section-aware chunks (1,171)
                                   |
question -> BM25 + bge-small embeddings, fused by rank (RRF)
                                   |
             top 5 chunks + each retrieved NCD's coverage-rules section
                                   |
          Claude Opus 5.5, structured output -> answer, conditions, quotes
                                   |
       code checks every quote against the chunk it cites
       (one retry, then the answer is downgraded to a refusal)
```

- **Chunking** follows the policy's own sections, so a chunk never mixes background with rules. One policy needed special handling. NCD 280.1 is a 16,000-character list of medical equipment, one line per item ("Telephone Alert Systems: Deny"), so it gets one chunk per row. Rows that only say "See Patient Lifts" also carry the row they point to. On list-style questions, recall@5 went from 0.80 to 1.00.
- **Retrieval** combines BM25, written from scratch, with local `bge-small-en-v1.5` embeddings, merged by reciprocal rank fusion. On plain-language questions, recall@5 went from 0.76 with BM25 alone to 0.96.
- **Context assembly** turned out to matter more than ranking. In two of the first answer-eval failures, the right policy was retrieved, but only its background section, and its rules ranked just outside the top 5. Each retrieved NCD now brings its rules section. That raised the share of answerable questions answered from 0.879 to 0.939. I also changed the retrieval eval to measure what actually reaches the model, not just what is in the candidate pool.
- **Answering** returns a typed object (`supported`, `answer`, `conditions`, `citations`). Guarantees live in code, not the prompt: a quote that doesn't appear verbatim in its cited chunk triggers one retry, and a second failure turns the answer into a refusal. Every request is logged with prompt version, chunk IDs, tokens, latency and cost.
- **Serving** is a FastAPI app with a one-page demo, calling the same functions the evals measure. The Docker image uses CPU-only PyTorch, builds the index at build time, runs as a non-root user and is ready in about 10 seconds.

## Evaluation

There are 60 training questions, 48 of them in plain wording. Nine are unanswerable traps. In one, retrieval for hearing aids pulls in the cochlear-implant policy, which looks like an answer but isn't. Every fix was designed on these questions, so they give a training score. On the default configuration (hybrid retrieval), the assistant answers 49 of 51 answerable questions and refuses all 9 unanswerable ones. Every quote is verbatim, and a question costs about $0.034 at 6.8 s p50.

For an honest number there are two held-out sets. Each covers 30 policies sampled with a fixed seed, has labels written from the policy text, was frozen before its first run, and was run exactly once:

| | Answered (answerable) | Refused (unanswerable) | Quotes verbatim |
|---|---|---|---|
| Training, 60 questions (default: hybrid) | 0.961 | 1.00 | 1.00 |
| Held-out set 1, 36 questions | 0.931 | 1.00 | 1.00 |
| Held-out set 2, 35 questions | 1.00 | 0.714 | 1.00 |

Both held-out runs used the cross-encoder reranker, which was the default at the time. On set 1, the two misses were retrieval misses, and the model correctly refused. On set 2, both "unanswerable" questions it answered were label errors: the medical alert button is in the equipment list, and tattoo removal falls under the general laser policy. Its answers were grounded and correct, but the score stays as recorded because the labels were frozen.

**The reranker didn't generalize.** On the training questions it reached recall@5 of 1.00, and I made it the default. On held-out set 1 it was slightly worse than plain hybrid (0.931 vs 0.966), and on later list and lab-test questions it dropped results that hybrid found. On training, the two get the same number of correct answers, so I switched back to hybrid and kept the reranker behind a flag. Hybrid is simpler and its retrieval takes 63 ms instead of 3.1 s. The repo's decision log records the reasoning for both switches.

**Faithfulness.** The verbatim check proves a quote exists, but not that the answer means what the quote says: a visit count of 20 next to a quote saying 12 still passes. A second model (Claude Sonnet 5.5) splits each answer into claims and grades each one against the excerpts, and code computes the verdict. Before trusting it, I hand-labelled 30 answers, 10 of them with a planted error such as a changed number or a dropped "only if". Claude made the edits, and I labelled all 30 without looking at the answer key. The judge caught all 10 (kappa 0.857). It raised two false alarms, both on hedges like "a reviewer will check the claim". On the training run it flagged 4 of 49 answers. Three of those look like the same hedge pattern and one is a minor real overreach. That reading of the 4 flags was Claude's, and I haven't checked it myself yet.

## How it was built

I built this with Claude Code as a pair programmer. Claude wrote most of the code and drafted both held-out sets and the later training questions from the policy text, and I reviewed every label. I set the requirements, the experiment plan, the eval protocol and the calls on what to keep or reject, such as reverting the reranker. The repo's `DECISIONS.md` says for each step who did what. One caveat: Claude drafted the held-out questions after seeing the training failures, which may bias them. So the next held-out set is one I'm writing myself.

## Limitations and next steps

- National policies only. Local coverage policies (LCDs) and commercial-payer PDFs would make parsing a real stage with its own eval.
- The demo has no authentication or rate limits, and `/ask` costs money per call, so it runs on localhost only.
- Next: a held-out set I write myself, a fix for the judge's hedge false alarms measured on new labels, and a comparison of cheaper answering models (Sonnet, Haiku) against Opus on the same questions.
