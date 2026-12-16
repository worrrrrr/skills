---
description: wormode - route a task to the right skill, playbook, and principles (pstack-style)
argument-hint: <task or question>
---
Load the `skill-router` skill and follow it for this request: $ARGUMENTS

Rules:
- Show the route block first: Skills, Playbook, Principles, Why.
- Read the selected playbook and principle files in full before acting.
- If no arguments were given, infer the task from the conversation; if it is still unclear, ask one focused question.
