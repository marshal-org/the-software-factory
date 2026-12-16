---
layout: ../../layouts/Term.astro
term: "Holdout scenarios"
title: "What are holdout scenarios?"
definition: "Holdout scenarios are end-to-end checks that the coding agent never sees. They are kept outside the codebase, so the agent cannot write code that satisfies the test and misses the point."
description: "Holdout scenarios are end-to-end checks a coding agent never sees, so it cannot build to the test. Where the idea comes from and how to start with five of them."
aka: ["Holdouts"]
play: trust-is-earned-with-evidence
related: ["dark-factory", "merge-confidence-score", "harness-engineering"]
---

## The problem they solve

Ask an agent to write a feature and its tests, and both come from the same understanding. If that understanding is wrong, the tests agree with the bug. Ask an agent to make a failing test pass, and one way to do it is to change the test.

People had this problem too. It was smaller, because a second person usually read the result. As fewer people read the code, the checks have to be independent in some other way.

## Where the term comes from

Machine learning, where a holdout set is data kept away from training so you can tell whether a model learned or memorised. [StrongDM](https://factory.strongdm.ai/) applied it to software delivery: their scenarios are end-to-end user stories, often stored outside the codebase, and they compare them to a holdout set.

## What one looks like

Written for a user, in plain language, with nothing about the implementation:

> A customer on a monthly plan switches to yearly in the middle of the month. The next invoice shows a credit for the unused days. The receipt email shows the same amount.

Another agent, one that did not write the change, starts the product and tries it.

## How to start

1. Pick the five flows you would check by hand before a big release.
2. Write each one as a short story with a visible result.
3. Keep them where the coding agent has no access. A separate repository is enough.
4. Run them before merge. Report that a scenario failed and what the user saw, without pasting the scenario back.

That last point is easy to miss. Show the agent the full scenario once and it stops being a holdout.

## What people get wrong

Holdouts sit on top of the regression suite. The suite, which the agent can see and should run, catches old bugs coming back. Holdouts tell you whether the new thing works for the person it was built for.
