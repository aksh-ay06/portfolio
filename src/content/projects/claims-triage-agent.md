---
title: "Claims triage agent"
tagline: "Researches stuck insurance claims and proposes one action"
metric: "86 of 90 correct"
metricNote: "synthetic claims; rules got 46"
group: ml
home: true
summary: "An LLM agent for a payer's pended-claims queue. It reviews the claim, the member's history, the provider and Medicare coverage, and proposes one action with cited evidence. No action takes effect until a person approves it."
lede: "When a claim fails an automated edit, an examiner has to pull the member's history, check the provider and look up coverage before deciding what to do. This agent does that research and proposes a single action (pay, deny, request records, clinical review or SIU referral) with the evidence behind it. It has no ability to change a claim."
result: "86 of 90 held-out claims correct with one wrong payment, against 46 for a rules baseline. After two labels were corrected, 88 of 90 with none"
date: 2026-12-13
order: 1
featured: true
repo: "https://github.com/aksh-ay06/claims-triage-agent"
stack: ["Claude API", "Tool Runner", "SQLite", "FastAPI", "Docker", "pytest"]
---

## Problem

A pended claim is one the payer's system could not pay or deny automatically: a coding edit fired, it resembles a duplicate, the provider is flagged, or coverage depends on clinical detail in the record. Resolving one means reading several records and a coverage policy. The two costly errors are paying a claim that should be denied and denying one that should be paid.

The design follows from that. The agent's output is a recommendation a reviewer can verify quickly, and the system guarantees that only a person can act on it. All claims, members and providers are synthetic and generated from fixed seeds; no protected health information is involved.

## Approach

- **Agent.** Claude Opus 5.5 on the Anthropic SDK's tool runner, with five read-only tools (claim, claim history, provider, policy search, cited coverage lookup) and a single `propose_action` tool. Each run is capped at 12 steps and $0.60.
- **Coverage evidence.** Coverage lookups go through my [coverage policy assistant](/projects/coverage-policy-assistant), so any coverage argument is backed by verbatim quotes from Medicare policy.
- **Approval gate.** Proposals enter a queue with an append-only audit log. A reviewer approves or rejects each one, and only a separate executor can change a claim's status. A rejection note is passed to the agent when the claim is re-run.
- **Verification.** Code checks every fact the agent cites against the underlying records, without an LLM.
- **Prompt injection.** Text written by the claim's submitter is treated as data. Each held-out set contains a claim whose notes try to instruct the agent; it was handled correctly in all seven Opus runs across the four sets.

## Evaluation

Before any held-out run I reviewed all 130 labels and fixed the rules for judgment calls: missing documentation means requesting records rather than denying; an excluded provider means an SIU referral; contradictory records go to clinical review. The baseline applies structured edits and coverage thresholds without an LLM.

| Held-out set (30 claims) | v2, labels as frozen | v2, corrected labels | v1, corrected labels | Rules, corrected labels |
|---|---|---|---|---|
| heldout | — | — | 24/30 | 14/30 |
| heldout2 | **29/30** | 29/30 | 20/30 | 12/30 |
| heldout3 | **28/30** | 29/30 | 22/30 | 17/30 |
| heldout4 | **29/30** | 30/30 | 20/30 | 16/30 |

Prompt v2 adds three general rules drawn from v1's errors. It was not scored on the first set, which it was derived from, but on new, harder scenarios rather than a reseeded copy of the originals. Each prompt ran once per set. On contradictory-record claims it went from 0/6 to 6/6.

Four labels were corrected after runs, each because it contradicted a rule I had set before the runs. Two of those corrections raised v2's score (heldout3 from 28 to 29, heldout4 from 29 to 30), and the first also removed its one wrong payment. On the frozen labels the rules baseline got 46 of 90, and 45 after the corrections. The frozen-label column is the held-out result; the decision log records each correction.

**Model comparison** on the 90 claims of heldout2–4, scored on the corrected labels:

| Model | Correct | Wrong pays | Wrong denies | Cost / claim | p50 |
|---|---|---|---|---|---|
| Opus 5.5 (default) | **88/90** | 0 | 0 | $0.066 | 11.4 s |
| Sonnet 5.5 | 86/90 | 1 | 2 | $0.030 | 6.3 s |
| Haiku 5.5 | 85/90 | 0 | 0 | $0.018 | 11.7 s |

On the frozen labels Opus and Sonnet tie at 86/90 and Haiku gets 83/90, with one wrong payment each. Opus remains the default. Haiku's errors were all cautious (records requests or routing instead of a payment or denial), which makes it the lowest-cost safe option if extra records requests are acceptable. Sonnet's errors included two wrong denials. With 90 claims, a difference of one or two is within noise.


## Limitations

- I wrote every scenario and every prompt fix. The held-out sets are independent of the prompts, but not of me; an independently written test set is the next step.
- The agent has not been compared with a single LLM call given all the records up front. That comparison would show how much the tool-using loop itself contributes.
- The API is a local demo: there is no authentication, and reviewer names are self-reported.
