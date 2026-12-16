---
layout: ../../layouts/Term.astro
term: "Flow efficiency"
title: "What is flow efficiency?"
definition: "Flow efficiency is the share of a change's total time in which somebody, or some agent, was working on it. The rest is waiting."
description: "Flow efficiency is the share of a change's total time in which someone was working on it. How to work it out, and why AI coding agents can push it down."
play: set-a-baseline
related: ["constraint", "merge-confidence-score"]
---

## How to work it out

> flow efficiency = time being worked on ÷ total time from start to shipped

Take the ticket from the [manifesto](/manifesto/). An agent writes the change in four minutes. CI takes forty. Then it waits for staging, for a reviewer and for the release. Six days pass.

Count CI as work and you get 44 minutes out of about 8,640. That is half of one percent.

## Why agents can make it look worse

Suppose the same change used to take a developer one full day, followed by the same waiting. Flow efficiency was poor, and not absurd. Cut the day to four minutes and leave the waiting alone, and the percentage collapses, even though the change ships sooner.

So do not set a target for the percentage. Use it to settle an argument. When someone proposes a faster coding agent, it shows how little of the six days that agent could ever win back.

## Where to get the numbers

Most of the timestamps already exist: ticket started, first commit, pull request opened, CI finished, first review, merged, deployed. The gaps between them are your waits. [factorymeter](https://github.com/marshal-org/factorymeter), a free tool from the people behind this site, reads most of them from GitHub history. A spreadsheet and twenty recent pull requests will also do.

## What people get wrong

Reading low flow efficiency as people not working hard enough. Everyone on the line can be fully busy while every change sits in a queue. In fact, that is one way the queues get long: a station with no slack makes everything behind it wait.
