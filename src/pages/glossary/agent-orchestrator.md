---
layout: ../../layouts/Term.astro
term: "Agent orchestrator"
title: "What is an agent orchestrator?"
definition: "An agent orchestrator is an agent or a program that runs other coding agents. It hands out tasks, follows progress, answers routine questions and passes the few that matter to a person."
description: "An agent orchestrator runs other coding agents: it hands out tasks, answers routine questions and escalates the rest. When you need one and what comes first."
aka: ["Orchestrating agent"]
play: out-of-the-synchronous-loop
related: ["human-in-the-loop", "constraint", "harness-engineering"]
---

## The constraint it relieves

One person's attention. Eight agents in eight tabs feels fast, and the line now moves at the speed of one person switching tabs. Go to sleep and everything stops.

## What it does

- starts an agent for each task, each in an environment of its own
- notices when one is stuck, finished or going in circles
- answers questions whose answer is already in the spec, the code or an earlier decision
- collects what is left and asks a person once, in a batch
- keeps a record of what it answered, so a person can disagree later

The last one is what makes the rest acceptable. An orchestrator that decides silently is one more thing nobody understands.

## What has to come first

An orchestrator multiplies whatever is under it. If agents share a staging environment, it makes them collide faster. In [Lights Out](/lights-out/) you cannot install one until agents have left the laptop, have their own environments, and can act without an approval for every command.

## What should still reach a person

Design and security, always. Then whatever your team finds expensive to undo. Write that list down before you start, because the orchestrator will follow it literally.

## Do you need one?

Count the questions your agents asked you yesterday. If there were only a few, [deciding up front](/playbook/decide-up-front/) is cheaper and you can do it today. If answering them was most of your day, you are the constraint, and this is the fix.
