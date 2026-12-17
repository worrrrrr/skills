---
description: wormode - route a task to the right skill, playbook, and principles, then execute it to completion (pstack-style)
argument-hint: <task or question>
---
Load the `skill-router` skill and follow it for this request: $ARGUMENTS

Rules:
- Show the route block first: Skills, Playbook, Principles, Why.
- Read the selected playbook and principle files in full before acting.
- Do the work to completion in this same turn: auto-route when no table row matches (closest skill by description, otherwise playbooks/general.md). Never stop after routing and never ask the user to choose a route.
- Ask at most one focused question, only if a genuine blocker prevents correct work. Otherwise assume the smallest reasonable default, state it, and continue.
- For multi-part work, run the delivery pipeline: numbered plan + acceptance checklist → one part at a time → verify each part → audit before finishing.
- In the final response, name the principles that shaped decisions, report concrete evidence (commands run + results), and mark anything unverified as UNKNOWN.
- If no arguments were given, infer the task from the conversation; if it is still unclear, ask one focused question.
