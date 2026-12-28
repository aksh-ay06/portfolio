---
title: "Security audit tool"
tagline: "Matches system logs to federal security controls"
metric: "30% less manual work"
metricNote: "estimated, proof of concept"
group: ml
home: true
listed: false
summary: "A proof of concept that matches system logs to the federal security controls they support."
lede: "A proof of concept that reads system logs and shows auditors which federal security controls each one supports. We estimated it would cut manual audit work by 30%."
result: "Estimated to cut manual audit work by 30%"
date: 2025-12-31
order: 6
role: "Led a team of 4, working with a security contractor"
period: "Data Driven WV, Aug to Dec 2025"
stack: ["Python", "MiniLM", "PostgreSQL", "FastAPI", "Docker", "React"]
---

## The problem

NIST 800-53 is the U.S. government’s catalog of security controls. Auditors need evidence that each control is in place, and much of it sits in system logs.

Every source writes its logs differently, and nothing in a log says which control it supports. Someone has to match them by hand.

## One log, matched

<dl class="example">
<div><dt>Raw log</dt><dd>Event 4625: An account failed to log on. User jsmith, 6 attempts</dd></div>
<div><dt>Same format</dt><dd>Action: sign-in. Result: failed. Count: 6</dd></div>
<div><dt>Supports</dt><dd>AC-7, Unsuccessful Logon Attempts</dd></div>
</dl>

<p class="note">An invented example, to show the idea</p>

## How it works

<ol class="plain">
<li><strong>Put logs in one format</strong>Logs from different systems get the same set of fields</li>
<li><strong>Match by meaning</strong>MiniLM, a small language model, finds the controls closest in meaning to each log</li>
<li><strong>Check with rules</strong>Rules in PostgreSQL test each match, so nothing rests on a similarity score alone</li>
<li><strong>Show the auditor</strong>A React dashboard lists matches with confidence scores and past gaps</li>
</ol>

## Result

The project was approved for a second phase. The 30% is an estimate, not a measurement.

## Limits

It covers part of NIST 800-53, not the whole catalog. It is a proof of concept, not a finished product.
