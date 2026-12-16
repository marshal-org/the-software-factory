---
layout: ../../layouts/Term.astro
term: "Dark factory"
title: "What is a dark factory?"
definition: "A dark factory is a software delivery line where no person writes the code and no person reads it before it ships. Specifications go in, working software comes out, and machines do all the checking in between."
description: "A dark factory is a software delivery line where no person writes or reads the code before it ships. Where the term comes from, and what has to be true first."
aka: ["Lights-out factory", "Dark software factory"]
play: trust-is-earned-with-evidence
related: ["holdout-scenarios", "human-in-the-loop", "comprehension-debt"]
---

## Where the term comes from

Manufacturing. A plant run entirely by robots needs no lighting, so it can run in the dark. FANUC, the Japanese robot maker, is the usual example.

Dan Shapiro applied the image to AI-assisted programming in January 2026, in his [five levels](https://www.danshapiro.com/blog/2026/01/the-five-levels-from-spicy-autocomplete-to-the-software-factory/), which run from zero to five and end at the dark factory. Two weeks later [StrongDM](https://factory.strongdm.ai/) published the two rules its team works by: code must not be written by humans, and code must not be reviewed by humans.

## Light or dark

In a light factory, agents do most of the work and a person still reads what matters before it ships. In a dark one, nobody does. [Addy Osmani](https://addyosmani.com/blog/software-factories/) draws the line in the same place.

The two can live in one company. A line can be dark for dependency bumps and copy changes, and fully lit for payments. Asking "are we a dark factory?" is less useful than asking "which kinds of change can go dark next?"

## What has to be true first

Turning the lights off is the result of other work:

- every agent has an [environment of its own](/playbook/environment-per-agent/), so a change can be run before it is believed
- the checks are ones the agent [cannot see or rewrite](/glossary/holdout-scenarios/)
- every bug becomes a regression test
- someone can say [what an agent is able to touch](/playbook/guardrails-before-autonomy/)
- a bad release undoes itself

Skip these and you have the same factory with nobody watching it.

## What people get wrong

Dark does not mean empty. People are still there, at the two ends: deciding what is worth building, and judging the exceptions. That is usually the [last constraint](/playbook/keep-the-line-fed/) a team meets.
