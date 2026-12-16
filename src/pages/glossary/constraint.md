---
layout: ../../layouts/Term.astro
term: "Constraint"
title: "What is a constraint in software delivery?"
definition: "The constraint is the one station that limits how much your whole delivery line can ship. Improving any other station changes nothing you can measure until this one is relieved."
description: "The constraint is the one station that limits what your delivery line can ship. How to find it, why it moves after every fix, and what AI coding agents do to it."
aka: ["Bottleneck"]
play: find-the-constraint
related: ["flow-efficiency", "agent-orchestrator"]
---

## Where the term comes from

Eliyahu Goldratt's theory of constraints, which he introduced in his 1984 novel *The Goal*, about a manufacturing plant. His method is a loop: find the constraint, get the most out of it, make everything else serve it, raise its capacity, then go back to the start because it has moved.

## Why agents make it matter more

Before coding agents, writing the code was often slow enough to hide everything behind it. Agents removed that cover. The change takes four minutes, and then it meets a forty-minute CI run, one shared staging environment and a reviewer with eleven other tabs open.

In [one R&D organisation](/stories/developers-first-then-everyone-else/) the constraint went from developers to code review, to quality, to QA, to CI, and then to product. Every fix was real. Every fix moved the problem one station along.

## How to find yours

Put two numbers on each station: how many items are waiting, and for how long. The constraint is normally the station with the longest wait in front of it.

Two things mislead people here:

- **The busiest team is not always the constraint.** A team can be busy with rework that was created two stations earlier.
- **The loudest team often sits right after the last fix.** That is a good clue to where the constraint is going.

## What people get wrong

Treating it as a one-time project. The constraint never disappears, it only moves. A healthy line knows where it is this week. You can practise on [Lights Out](/lights-out/), where fixing the wrong station costs you money and moves nothing.
