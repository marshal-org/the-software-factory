---
layout: ../../layouts/Term.astro
term: "Merge confidence score"
title: "What is a merge confidence score?"
definition: "A merge confidence score adds up the evidence behind a change and compares it with a bar. Above the bar, the change merges without a person reading it. Below it, a person looks."
description: "A merge confidence score adds up the evidence behind a change. Above the bar it merges by itself, below it a person looks. What to count and how to start."
aka: ["Confidence-score auto-merge"]
play: trust-is-earned-with-evidence
related: ["holdout-scenarios", "human-in-the-loop", "constraint"]
---

## Why a score

Most teams have one rule: every pull request needs an approval. A typo fix and a change to billing wait in the same queue for the same people. When agents multiply the number of pull requests, that queue becomes the [constraint](/glossary/constraint/).

A score lets you spend people's attention where it finds something.

## What goes into it

**Evidence that raises it**

- the regression suite passed
- the agent [ran the feature end to end](/playbook/agents-prove-their-work/) and attached what it saw
- two AI reviewers, on different models, found nothing
- [holdout scenarios](/glossary/holdout-scenarios/) passed

**Risk that lowers it**

- the change touches login, payments, permissions or a database migration
- it is large, or spread over many components
- the changed code has no tests
- changes like this one have caused incidents before

Some things should never be outvoted. A migration that deletes data goes to a person, however good the rest looks.

## How to start

1. Compute the score on every pull request and change nothing else. People still approve everything.
2. After a few weeks, look at the changes that scored high. Did a reviewer find anything real in them?
3. Open auto-merge for the one kind of change with the cleanest record.
4. When something bad gets through, add the check that would have caught it, then widen again.

## What people get wrong

Letting the agent that wrote the change report its own confidence. A model saying "I am 95% sure" is not evidence. The score has to come from things that ran.
