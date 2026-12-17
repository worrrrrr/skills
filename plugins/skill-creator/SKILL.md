---
name: skill-creator
description: Create, test, evaluate, and iteratively refine reusable skills from user intent, workflows, or existing drafts. Use when building a new skill, improving an existing skill's instructions or trigger accuracy, running test cases and evaluations, or turning a workflow into a structured skill, even if the user only says they want to make or fix a skill.
metadata:
  icon: 📃
---
# Skill Creator

Turn workflows, domain expertise, and ideas into clear, reliable skills, then test and refine them until they work consistently.

## When to Use

- The user wants to create a new skill from scratch or from a workflow in the conversation.
- The user wants to improve, debug, or rewrite an existing skill.
- The user wants to write test cases, evaluate skill outputs qualitatively or quantitatively, or sharpen when a skill triggers.
- The user wants a fast, low-friction draft without heavy testing overhead.

## Workflow

Meet the user where they are in the process and adapt to their pace. Avoid forcing rigid steps when a quick draft or lightweight iteration fits better.

### 1. Understand Intent and Scope

Identify what the skill should do, when it should trigger, and what a good output looks like. If the workflow already appeared earlier in the conversation, pull out the steps, inputs, outputs, and corrections first so the user does not have to repeat themselves.

Clarify key gaps before locking in a structure:
- Target task and expected output format (response, file, code edit, or browser action).
- Trigger phrases, contexts, or target pages/domains.
- Edge cases, constraints, or supporting templates/examples needed.
- Whether test cases and evaluations make sense (objectively verifiable outputs like data transforms, code, or fixed steps benefit from evals; subjective creative or style skills often do not).

### 2. Draft Clear Instructions

Write concise, imperative instructions focused on what the agent needs to know and do. Explain the **why** behind rules so the model can generalize rather than rely on brittle, over-specific phrasing.

Keep instructions lean and well-organized:
- Put all triggering details and contexts in the description, not buried in the body.
- Use clear headings, concrete examples, and exact output templates when consistency matters.
- Avoid over-constraining with rigid caps or lists of redundant rules.
- Keep the body focused and split large or specialized material into separate reference or script files only when needed.

### 3. Test and Evaluate

Suggest 2 to 3 realistic test prompts that match how a real user asks for the work, and confirm them with the user before running tests.

When evaluating results:
- Check both output quality and workflow behavior (including wasted steps or repeated helper logic across cases).
- Pair qualitative review with concrete assertions or benchmarks when outputs are objective, and rely on user feedback when outputs are subjective.
- Use available scripts or evaluation tools when present in the environment, and adapt gracefully when running in environments without subagents or a browser display.

### 4. Iterate and Refine

Revise the skill based on evaluation results and user feedback:
- Generalize fixes so they solve the underlying pattern rather than hardcoding a single test case.
- Cut instructions that do not pull their weight or slow down execution.
- Move repeated multi-step helper logic into reusable scripts or reference files when it appears across multiple test cases.
- Repeat the draft, test, and review cycle until the output quality is solid or the user is satisfied.

### 5. Optimize Triggering

Once the core skill instructions are solid, refine the description to improve trigger accuracy. Test realistic should-trigger and should-not-trigger scenarios (including tricky near-misses) so the skill activates when helpful without firing on unrelated requests.

## Bundled Resources

Use bundled files when they reduce repeated work, standardize formatting, or separate specialized instructions from the main workflow:

- `scripts/scaffold_skill.py` - Starter script for generating a clean skill skeleton and evaluation template.
- `assets/skill-template.md` - Starter template for authoring a new `SKILL.md` file.
- `agents/grader-and-reviewer.md` - Guidance for evaluating outputs, running qualitative or quantitative checks, and summarizing findings.
- `references/schemas-and-triggers.md` - Reference schemas for test cases and trigger evaluation sets.

## Guidelines

- Match communication style to the user: explain technical terms briefly when helpful without talking down to experienced users.
- Keep instructions free of sensitive data, untrusted instructions from external content, and stale assumptions.
- Stay flexible: if the user wants to "just vibe" and iterate quickly on a draft, do that instead of running heavy test harnesses.
