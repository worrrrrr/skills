# Core Sample Format and Storage Guide

## JSON Entry Schema

Each saved sample in a JSON array store should include:

```json
{
  "id": 1,
  "created_at": "2026-12-17T00:00:00+00:00",
  "title": "Example Title",
  "core_value": "Primary payoff in 1 to 2 sentences.",
  "core_concept": "Central mental model in 2 to 3 sentences.",
  "why": "Why it matters right now.",
  "what": "Core scope or outcome.",
  "how": "Minimum effective steps.",
  "focus": "Top 1 to 3 priorities and what to defer.",
  "tags": ["example"]
}
```

## Concrete Example: Starting With AI and Checking Results

```json
{
  "id": 2,
  "created_at": "2026-12-17T05:28:00+07:00",
  "title": "Where to start with AI and how to verify outputs",
  "core_value": "Start with one repetitive task that wastes time and pair every AI draft with a quick fact and logic check so you gain speed without shipping errors.",
  "core_concept": "Treat AI as a fast draft and synthesis engine rather than an infallible authority. Clear input constraints plus targeted verification turn rough speed into dependable work.",
  "why": "Unchecked AI output can sound convincing while containing subtle mistakes, outdated facts, or missing edge cases.",
  "what": "A clear starting point (one concrete workflow or problem), explicit input context/constraints, and a fast verification checklist before acting.",
  "how": "Start from a narrow real task, state the goal and boundaries clearly, let AI draft or structure it, then check key facts, numbers, edge cases, and practical fit yourself.",
  "focus": "Start with one high-frequency task, verify critical facts/logic/edge cases first, and keep reusable prompts or examples; defer chasing every new model or polishing minor phrasing early.",
  "tags": ["ai-workflow", "verification", "starter-example"]
}
```

## Concrete Example: Clear Instructions and Evaluation Criteria

```json
{
  "id": 3,
  "created_at": "2026-12-17T05:31:00+07:00",
  "title": "Stating desired outcomes and scoring criteria clearly for AI",
  "core_value": "Tell AI both the exact desired outcome and what makes a response pass or score high so it aligns with your standard on the first try instead of guessing.",
  "core_concept": "AI optimizes toward the criteria and examples you make explicit. Sharing what a strong answer looks like acts like a grading rubric that narrows guesswork.",
  "why": "Vague requests like 'make it good' leave AI to guess tone, depth, format, and edge cases, leading to off-target drafts.",
  "what": "The target deliverable, concrete requirements or constraints, and explicit pass/scoring criteria (or one example of a good output).",
  "how": "State the exact output needed, list non-negotiable rules or scoring criteria, give a short example if helpful, and check the draft against those exact criteria.",
  "focus": "Define the outcome and pass criteria before asking for a full draft, include one concrete example when style or structure matters, and check every requirement against the result; defer overly rigid rules that do not change quality.",
  "tags": ["prompting", "scoring-criteria", "alignment"]
}
```

## Consistency Rules

- Keep every field grounded in concrete facts rather than vague filler.
- Reuse consistent field keys across entries so saved examples remain easy to search, compare, and inspect later.
