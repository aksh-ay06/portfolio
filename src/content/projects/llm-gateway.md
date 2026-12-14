---
title: "LLM gateway"
summary: "One service between my three claims apps and the model provider: failover, exact and paraphrase caching, per-app daily budgets, versioned prompts, and a trace and cost record for every request. The apps switch to it with two environment variables."
lede: "Each of my claims apps was calling the Anthropic API on its own, with its own retries and its own idea of what it spent. The gateway does that once for all of them: it fails over when a provider errors or rate-limits, answers repeated questions from a cache, stops an app at its daily budget, and records what every request cost."
result: "150 req/s at 1.06 s p95 with an 81% cache hit rate; through a 30% outage of the primary provider, 0% errors with failover against 20% without"
date: 2026-12-13
order: 0.9
featured: true
repo: "https://github.com/aksh-ay06/llm-gateway"
stack: ["FastAPI", "OpenTelemetry", "Prometheus", "Grafana", "Docker", "Locust"]
---

## Problem

The [coverage assistant](/projects/coverage-policy-assistant), the [triage agent](/projects/claims-triage-agent) and the [extraction pipeline](/projects/claims-document-extraction) all call Claude. Without a shared layer, each needs its own retries and backoff, none can fall back to a second provider account, the same coverage question is paid for every time a reviewer asks it, and nothing stops a runaway loop from spending a week's budget in an hour.

## Design

The gateway speaks the Anthropic Messages API, so an app switches by setting `ANTHROPIC_BASE_URL` and using its gateway key; no code changes.

```text
app (anthropic SDK) -> auth -> rate limit -> prompt registry -> exact cache -> semantic cache
                                                                                   | miss
          <- response + x-gateway-* headers <- cost, budget, ledger, trace <- router
                                                         |
                       retries -> circuit breaker -> failover -> model fallback (opt-in)
```

- **Failover:** jittered retries, `retry-after` honoured up to a limit (beyond it, move to the next provider instead of waiting), a circuit breaker per provider, and a stream that fails over only before its first byte reaches the app.
- **Caching:** exact repeats, plus close paraphrases for apps that opt in. Claim numbers, codes and words like "not" must match exactly: the embedding models scored "covered" and "not covered" at 0.98 similarity, so similarity alone would have served the opposite answer.
- **Budgets:** daily token and dollar limits per app, with in-flight requests reserved so concurrent calls can't overspend. A spent budget is a 429 the SDK knows not to retry.
- **Observability:** an OpenTelemetry span per request, Prometheus metrics, a Grafana dashboard, a built-in cost dashboard, and a SQLite ledger with one row per request.
- **Evals stay honest:** each app has a second key for eval runs that never caches and never switches models, so an eval measures the model, not the cache.

## Results

Locust against the gateway and two mock providers (0.8 s ± 0.4 s per answer), 60 s per scenario at 150 req/s offered:

| Scenario | Served | Errors | Cache hit rate | p95 |
|---|---|---|---|---|
| Healthy providers | 146.8 req/s | 0% | 80.9% | 1.06 s |
| Primary fails 12% of calls | 146.6 req/s | 0% | 80.9% | 1.06 s |
| Primary down for 30% of the run | 146.3 req/s | 0% | 80.8% | 1.08 s |
| Same outage, failover off | 146.8 req/s | 8.6% (20% during the outage) | 86.6% | 0.96 s |

**The load test found the bottleneck wasn't the gateway.** Throughput stalled near 165 req/s with the CPU busy. A profile pointed at the HTTP client's connection pool, whose per-request cost grew with the square of the pool size. Two smaller fixes didn't help; moving upstream calls to aiohttp's pool took the same load from 80 to 145 req/s, measured back to back.

**Running the real apps through it found a bug the tests hadn't.** The triage agent's SDK keeps multi-turn conversations on the API's side ("message threads") and sends only the new turn. The gateway served turn 1 from its cache under a new id, so turn 2 pointed at a conversation the API had never seen. Fix: threaded requests are never cached, a conversation's later turns go to the provider that holds it, and if that provider is down the SDK is told to replay the conversation elsewhere. Fifteen tests cover it, one with the real SDK surviving an outage mid-conversation.

## How it was built

I picked this project from a portfolio plan I worked out with Claude, with its targets (100+ req/s, p95 under 2 s, cache hit rate over 40%), and had Claude Code build it with a commit and tests after every step. Claude wrote the code and the decision log, which records each choice and the evidence behind it. I approved each step that spent money or went public, such as the runs against the real API and publishing the repo.

## Limitations

- Load numbers are from one Windows laptop with mock providers; real provider latency under load wasn't measured.
- State (caches, budgets, circuit breakers) lives in one process, so it runs as a single instance; several would need Redis.
- The Docker image is built and smoke-tested in CI, but the full Compose stack and the AWS deployment guide haven't been run.
