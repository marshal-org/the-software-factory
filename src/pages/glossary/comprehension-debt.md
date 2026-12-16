---
layout: ../../layouts/Term.astro
term: "Comprehension debt"
title: "What is comprehension debt?"
definition: "Comprehension debt is the gap between how much code you have and how much of it anyone on the team still understands. Agents widen it, because code now arrives faster than people can read it."
description: "Comprehension debt is the gap between how much code exists and how much anyone understands. Why AI coding agents widen it, and which parts are worth paying down."
play: trust-is-earned-with-evidence
related: ["dark-factory", "human-in-the-loop"]
---

## How it differs from technical debt

Technical debt is in the code: a shortcut someone took, often on purpose. Comprehension debt is in the people. The code can be clean, tested and correct, and the debt is still there, because nobody could explain it at two in the morning.

[Addy Osmani](https://addyosmani.com/blog/software-factories/) uses the term for this widening gap in his writing about software factories.

## When it comes due

- An incident, when the first hour goes on finding out how the thing works.
- A design decision, when nobody can say what would break.
- A change that three agents in a row get wrong, because the module no longer has a clear idea behind it.

## Reading everything is not the way out

The usual answer is to make people read every pull request. At agent volume that turns into skimming, which leaves the debt in place and [adds a queue](/playbook/trust-is-earned-with-evidence/).

Decide instead what has to be understood, and by whom:

- **The shape of the system:** which parts exist, what each one promises the others. Someone should always hold this.
- **The risky parts:** money, access, customer data. Keep a named person who can explain them.
- **Everything else:** make sure it can be understood on demand. Clear boundaries, tests that describe behaviour, and a record of why each change was made.

## A quick test

Pick a module that changed a lot this month. Ask the team who could explain it without opening it. If nobody can, and it is on the risky list, you have found a payment that is due.
