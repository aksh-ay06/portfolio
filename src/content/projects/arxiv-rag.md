---
title: "arXiv RAG"
summary: "Question answering over arXiv papers that are ingested daily, using hybrid BM25 and k-NN search and a local LLM."
lede: "A RAG system over arXiv CS papers. New papers are ingested every weekday, and you can ask follow-up questions about them. The LLM runs locally, so there is no API key and no per-token cost."
result: "~72 ms hybrid search, idempotent indexing"
date: 2026-03-02
order: 2
featured: true
repo: "https://github.com/aksh-ay06/RAG"
stack: ["FastAPI", "OpenSearch", "Airflow", "Ollama", "Redis", "Langfuse"]
---

## Problem

cs.AI and cs.LG get hundreds of new papers a week, and reading abstracts doesn't answer questions like *how do the attention mechanisms in these two papers differ?* I wanted something that runs locally and keeps track of context across follow-up questions.

## Approach

Search combines BM25 and k-NN in one OpenSearch index, merged with reciprocal rank fusion. BM25 finds exact terms, k-NN finds paraphrases, and RRF has no weights to tune.

Papers are parsed with Docling on a GPU. Chunks follow section boundaries (600 words with a 100-word overlap), so a retrieved chunk usually starts somewhere sensible instead of mid-paragraph.

A query without a session can be answered from an exact-match cache with a 6-hour TTL. If the client sends a `session_id`, the conversation history is kept in Redis for 24 hours.

An Airflow DAG runs ingestion (fetch, download, parse, chunk, embed, index) with retries, and Langfuse traces each step of a query.

```text
ingest   arXiv API -> PDFs -> Docling (sections) -> chunker -> Jina embeddings
                                    |                                   |
                                    v                                   v
                          metadata in PostgreSQL         OpenSearch (BM25 + k-NN)

serve    query -> FastAPI -> hybrid search (RRF) -> Ollama LLM -> answer
```

## Results

| Metric | Value |
|---|---|
| Hybrid search latency | ~72 ms |
| Cached response | ~390 ms, 145× faster than a full LLM call |
| Retrieval + embedding | < 500 ms combined |
| PDF parsing (GPU) | 7–35 s per paper |
| LLM generation (Llama 1B, CPU) | ~51 s |

Generation on CPU is by far the slowest step.

## Next steps

I want to add a RAGAS evaluation set so I can compare chunking strategies and models with numbers. After that I'd try a cross-encoder reranker on the top 20 results, and run Ollama on the GPU, which should bring generation from about 51 s to under 2 s.
