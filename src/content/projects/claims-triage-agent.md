---
title: "Claims exception triage agent"
summary: "An LLM agent that works a payer's pended-claims queue: it reads the claim, the member's history, the provider and Medicare coverage, then proposes one action with cited evidence. Nothing changes until a person approves it."
lede: "Claims that fail an automated edit land in an exceptions queue, where an examiner pulls the history, checks the provider and looks up coverage before deciding. This agent does that legwork and proposes pay, deny, request records, clinical review or an SIU referral, with the evidence for it. It cannot change a claim itself."
result: "97–100% on three held-out sets of 30 claims, against 40–57% for a rules baseline, with 0 wrong pays or denies"
date: 2026-12-13
order: 0.3
featured: true
repo: "https://github.com/aksh-ay06/claims-triage-agent"
stack: ["Claude API", "Tool Runner", "SQLite", "FastAPI", "Docker", "pytest"]
---

## Problem

A pended claim is one the payer's system wouldn't pay or deny on its own: a coding edit fired, it looks like a duplicate, the provider has a flag, or the coverage rule depends on something in the notes. Working one means opening several records and a policy, and the two expensive mistakes are paying a claim that should have been denied and denying one that should have been paid. So the agent's job is a recommendation with evidence a reviewer can check quickly, and the system's job is to make sure only a person can act on it.

All claims, members and providers are synthetic, generated from fixed seeds. No PHI.

## Design

- **Agent:** Claude Opus 5.5 on the Anthropic SDK's tool runner, with five read tools (claim, claim history, provider, policy search, cited coverage lookup) and one `propose_action`. A run is capped at 12 steps and $0.60. Notes written by the claim's submitter are passed as data, never as instructions; the injected claims in every set were handled correctly.
- **Coverage lookups** go through my [coverage policy assistant](/projects/coverage-policy-assistant), so a coverage argument comes with verbatim quotes from the Medicare policy.
- **Approval gate:** proposals go to a queue with an append-only audit log. A person approves or rejects, and only a separate executor changes claim status. A rejection's note is fed into the agent's rerun.
- **Evidence check:** every fact the agent cites as evidence is checked against the records by code, without an LLM.

## Evaluation

Before any held-out run I reviewed all 130 labels and set the rules for the judgment calls: missing documentation means request records, not deny; an excluded provider means an SIU referral; contradictory records go to clinical review. A rules baseline applies structured edits plus coverage thresholds, with no LLM.

| Held-out set (30 claims, run once per prompt) | Agent, prompt v2 | Agent, prompt v1 | Rules baseline |
|---|---|---|---|
| heldout | not scored (v2 was written from its misses) | 80% | 47% |
| heldout2 | **97%** | 67% | 40% |
| heldout3 | **97%** | 73% | 57% |
| heldout4 | **100%** | 67% | 53% |

Prompt v2 is v1 plus three general rules drawn from v1's misses. I scored it on new hard scenarios rather than a reseeded copy of the old ones, which would have flattered it, and never on the set it was written from. Contradictions went from 0/6 to 6/6.

Model comparison on the 90 claims of heldout2–4:

| Model | Accuracy | Wrong pays | Wrong denies | Cost per claim |
|---|---|---|---|---|
| Claude Opus 5.5 (default) | **98%** | 0 | 0 | $0.066 |
| Claude Sonnet 5.5 | 96% | 1 | 2 | $0.030 |
| Claude Haiku 5.5 | 94% | 0 | 0 | $0.018 |

## How it was built

I built this with Claude Code as a pair programmer: Claude drafted the code, the plan and the decision log, and the decisions are mine, including every label rule above and the one-run-per-prompt guard on held-out sets. Four labels were corrected after runs, each because it contradicted a rule I had already set; the repo's `DECISIONS.md` lists them.

## Limitations

- I wrote every scenario and every fix, so the held-out sets are independent of the prompts but not of me. An independent test set is the next step.
- The API is a localhost demo: no authentication, and reviewer names are self-asserted.
