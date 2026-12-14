---
title: "LLM gateway"
summary: "A shared service between my three claims applications and the model provider: failover, exact and paraphrase caching, per-application daily budgets, versioned prompts, and a trace and cost record for every request. Applications switch to it by changing two environment variables."
lede: "My three claims applications each called the Anthropic API directly, each with its own retry logic and its own view of what it had spent. The gateway handles that once for all of them: it fails over when a provider errors or rate-limits, answers repeated questions from a cache, stops an application at its daily budget, and records the cost of every request."
result: "146 req/s at 1.06 s p95 in a load test; with the primary provider down for 30% of the run, 0% errors with failover against 8.6% without"
date: 2026-12-13
order: 0.9
featured: true
repo: "https://github.com/aksh-ay06/llm-gateway"
stack: ["FastAPI", "OpenTelemetry", "Prometheus", "Grafana", "Docker", "Locust"]
---

## Problem

The [coverage policy assistant](/projects/coverage-policy-assistant), the [triage agent](/projects/claims-triage-agent) and the [extraction pipeline](/projects/claims-document-extraction) all call Claude. Without a shared layer, each needs its own retries and backoff, none can fall back to a second provider account, a frequently asked coverage question is paid for every time, and nothing prevents a faulty loop from exhausting a budget.

Open-source gateways such as LiteLLM and Portkey address much of this, and in production I would evaluate them first. I built this one to understand and measure the mechanisms myself, and to control two behaviours these applications depend on: how paraphrases are matched in the cache, and keeping evaluation traffic out of it.

## Approach

The gateway implements the Anthropic Messages API, so an application switches by setting `ANTHROPIC_BASE_URL` and using its gateway key, with no code changes.

```text
app (anthropic SDK) -> auth -> rate limit -> prompt registry -> exact cache -> semantic cache
                                                                                   | miss
          <- response + x-gateway-* headers <- cost, budget, ledger, trace <- router
                                                         |
                       retries -> circuit breaker -> failover -> model fallback (opt-in)
```

- **Failover.** Jittered retries, `retry-after` honoured up to a limit (beyond it, the request moves to the next provider rather than waiting), a circuit breaker per provider, and streaming responses that fail over only before their first byte reaches the application.
- **Caching.** Exact repeats, plus close paraphrases for applications that opt in. Claim numbers, codes and negations must match exactly: the embedding models scored "covered" and "not covered" at 0.98 similarity, so similarity alone would have returned the opposite answer.
- **Budgets.** Daily token and dollar limits per application. In-flight requests are reserved against the budget, so concurrent calls cannot overspend it, and an exhausted budget returns an error the SDK knows not to retry.
- **Evaluation traffic.** Each application has a separate key for evaluation runs that never uses the cache and never switches models, so an evaluation measures the model rather than the cache.
- **Observability.** An OpenTelemetry span per request, Prometheus metrics, a Grafana dashboard, a built-in cost dashboard, and a SQLite ledger with one row per request.
- **Data handling.** The ledger stores request metadata (application, model, tokens, cost, latency), not prompt or response text. Cached responses are held in memory and are visible only to the application that produced them.

## Results

Locust against the gateway and two mock providers that answer in 0.8 s ± 0.4 s, 60 seconds per scenario at 150 requests/s offered, on one laptop:

| Scenario | Served | Errors | Cache hits | p95 |
|---|---|---|---|---|
| Healthy providers | 146.8 req/s | 0% | 80.9% | 1.06 s |
| Primary fails 12% of calls | 146.6 req/s | 0% | 80.9% | 1.06 s |
| Primary down for 30% of the run | 146.3 req/s | 0% | 80.8% | 1.08 s |
| Same outage, no failover | 146.8 req/s | 8.6% | 86.6% | 0.96 s |

- **Without failover, 20% of requests failed during the outage** (8.6% over the whole run). Failed requests return within milliseconds and are excluded from the latency and hit-rate figures, which is why those two columns look better in that row.
- **The cache hit rate depends on the workload.** The test draws from 400 distinct questions with a skewed popularity, three phrasings each, and 15% one-off questions. Real traffic may repeat less.

**The load test located a bottleneck outside the gateway's own logic.** Early runs plateaued near 165 requests/s with the CPU saturated. Profiling traced it to the HTTP client's connection pool, whose per-request cost grew with the square of the pool size. Two smaller changes did not help. Replacing the pool with aiohttp's resolved it. Measured back to back on the same machine (later in the day, when the laptop was slower overall):

| Upstream HTTP client | Served at 150 req/s offered | p95 latency |
|---|---|---|
| Original (httpx connection pool) | 80.2 req/s | 5.84 s |
| aiohttp connection pool | 144.8 req/s | 1.09 s |

**Running the real applications through it exposed a bug the tests had not.** The triage agent's SDK keeps multi-turn conversations on the provider's side ("message threads") and sends only the new turn. The gateway had served the first turn from its cache under a new message ID, so the second turn referred to a conversation the provider had never seen. The fix: threaded requests are never cached, later turns are routed to the provider that holds the conversation, and if that provider is unavailable the SDK is told to replay the conversation elsewhere. Fifteen tests cover this, including one in which the real SDK completes a conversation through a provider outage.

## How it was built

I selected this project from a portfolio plan I worked out with Claude, including its targets (over 100 requests/s, p95 under 2 s, a cache hit rate above 40%), and built it with Claude Code, committing and testing after every step. Claude wrote the code and the decision log, which records each design choice and the evidence for it. I reviewed and approved each step that spent money or was published, including the runs against the real API.

## Limitations

- Load numbers come from one Windows laptop with mock providers; latency from a real provider under load was not measured.
- Caches, budgets and circuit breakers live in one process, so the gateway runs as a single instance. Running several would require shared state, for example in Redis.
- CI builds and smoke-tests the Docker image, but the full Docker Compose stack and the AWS deployment guide have not been run.
