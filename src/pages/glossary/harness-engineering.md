---
layout: ../../layouts/Term.astro
term: "Harness engineering"
title: "What is harness engineering?"
definition: "Harness engineering is the work of building everything around a coding agent that makes its output dependable: the environment it runs in, the context it gets, the tools it can use and the checks it has to pass."
description: "Harness engineering is building what surrounds a coding agent: environment, context, tools and checks. What is in a harness, and why a good one is not enough."
play: agents-prove-their-work
related: ["holdout-scenarios", "constraint", "agent-orchestrator"]
---

## What is in a harness

- **Environment:** somewhere the agent can start the whole product and use it.
- **Context:** how this repository works, how the pieces relate, what was decided before.
- **Tools:** access to the systems the task needs, and to nothing else.
- **Feedback:** tests, linters and type checks that answer in seconds and say what is wrong.
- **Limits:** what the agent may not touch, and what it may spend.

The same model gives very different results in a good harness and a bad one. When an agent keeps making the same mistake, the useful question is what in the harness allowed it.

## Where the term comes from

Software has had test harnesses for decades. The agent meaning spread in early 2026. OpenAI used it as the title of [an account](https://openai.com/index/harness-engineering/) of building an internal product with no manually written code, where the engineers' job became designing environments, stating intent and building feedback loops.

## A small example

An agent reports "implemented and tested", and the button does nothing. You can correct the agent, and correct it again tomorrow. Or you can change the harness: give it the running product, and do not accept "done" without [evidence that the feature was used](/playbook/agents-prove-their-work/). The second fix applies to every task after it.

## Where it stops helping

A harness improves one station. If changes then wait two days for a reviewer, a better harness makes that queue longer. Dex Horthy makes a related case in his talk "Harness Engineering is not Enough", discussed in [Addy Osmani's piece](https://addyosmani.com/blog/software-factories/) on light and dark factories.

Build the harness, then look at [the line](/glossary/constraint/).
