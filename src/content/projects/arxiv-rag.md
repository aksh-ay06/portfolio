---
title: "Research paper search"
tagline: "Answers questions about new AI papers and cites its sources"
metric: "69.7% in the top 3"
metricNote: "right papers found; keyword search got 62.4%"
group: ml
summary: "Question answering over arXiv AI papers that runs on a laptop: daily ingestion, hybrid search with reranking, a local LLM with citations, per-user access control and refusals."
lede: "Hundreds of AI papers come out every week, and their abstracts rarely answer a specific question. This system collects new ones every weekday, searches them, and writes a cited answer with a model running on my own laptop."
result: "Hybrid search with reranking found 69.7% of the labelled papers in the top 3, against 62.4% for keyword search, on 402 questions over 10,000 papers"
date: 2026-12-28
order: 2.5
featured: true
repo: "https://github.com/aksh-ay06/RAG"
stack: ["OpenSearch", "PostgreSQL", "Airflow", "FastAPI", "Ollama", "Redis", "Docker"]
---

## How it works

<ol class="plain">
<li><strong>Collect</strong>Airflow fetches new papers each weekday and picks up revisions of older ones.</li>
<li><strong>Search</strong>Keyword and meaning-based search run together, and their rankings are merged.</li>
<li><strong>Check</strong>A small model rescores the top five passages. If none is relevant enough, the system says so and never calls the LLM.</li>
<li><strong>Answer</strong>Llama 3.2 1B writes an answer from those passages and cites the papers.</li>
</ol>

## Does search find the right paper?

I tested it on 10,000 computer science papers (titles and abstracts) and 402 questions with known answers. The table shows how often the right papers came up.

| Search | Top 3 | Top 10 |
|---|---|---|
| Keywords only | 62.4% | 71.8% |
| Meaning only | 63.3% | 73.6% |
| Both | 67.0% | 79.6% |
| Both, then rescored | 69.7% | 79.6% |

Using both clearly beats keywords alone. The extra gain from rescoring could be chance, so I keep it mainly to spot questions the papers can't answer.

## Who can see what

Each paper lists the groups allowed to read it. Filtering only the keyword half of the search still leaked 33 of 4,000 results, so the filter now runs in both halves. When I tested search with that in place, none of 12,000 results went to someone who shouldn't see them.

## Where it falls short

- **Near misses fool it.** I removed the right papers for 75 questions, and the relevance check caught only 12. In a closer look at 10 questions like these, the full system gave a wrong answer to 5.
- **The model is small.** At 1B parameters, it's the main source of wrong answers.
- **It's slow without a GPU.** A first answer from abstracts takes about 25 seconds, and three from full papers took 70, 95 and 167.

Next, I'd use a larger model and check that each cited passage supports its claim.
