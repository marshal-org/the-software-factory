---
layout: ../../layouts/Term.astro
term: "Human in the loop"
title: "Human in the loop, on the loop, out of the loop"
definition: "Human in the loop means the work stops until a person acts. On the loop means the work continues while a person watches and can step in. Out of the loop means a person sees only the exceptions."
description: "In the loop, work stops until a person acts. On the loop, a person watches and can step in. Out of the loop, they see exceptions. When each one fits."
aka: ["HITL"]
play: out-of-the-synchronous-loop
related: ["agent-orchestrator", "dark-factory", "merge-confidence-score"]
---

## The three positions

| Position | What the person does | What happens when they go home |
|---|---|---|
| In the loop | Approves each step | Everything stops |
| On the loop | Watches, and steps in when needed | Work continues, unwatched |
| Out of the loop | Sets direction, takes exceptions | Work continues, exceptions wait |

## The question to ask

"Is there a human in the loop?" sounds like a safety question, and the answer is usually yes. A better one is: does this person have the time and the information to say no?

Someone who approves two hundred commands a day is in the loop on paper. In practice they are a delay with a button. The same goes for a pull request approved in thirty seconds.

## Where a person belongs

Keep people where the decision is hard to undo or hard to check by machine: design, security, money, deleting data, anything a customer will be told. Take them out of steps where the answer was already written down in the spec, the code or an earlier decision.

A useful exercise is to log every question an agent asks you for one day and mark the ones that already had an answer somewhere. It is the first move in [this play](/playbook/out-of-the-synchronous-loop/).

## What people get wrong

Stepping out without building anything to replace the person. The order matters: isolation, evidence and an audit trail first, then fewer approvals. That is the whole of [guardrails before autonomy](/playbook/guardrails-before-autonomy/).
