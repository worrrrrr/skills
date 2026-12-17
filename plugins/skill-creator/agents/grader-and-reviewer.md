# Grader and Reviewer Guidance

Use this guide when evaluating skill outputs and preparing an iteration pass.

## Qualitative Review

Inspect outputs across test cases and ask:
- Did the skill follow the workflow and produce a useful, accurate result?
- Is the tone and level of detail right for the task?
- Are there unnecessary steps, repetitive boilerplate, or missing edge cases?

## Quantitative Checks

For tasks with objective criteria (formatting, required fields, schema validity, file creation):
- Define clear, unambiguous assertions with descriptive names.
- Record pass/fail outcomes alongside concrete evidence from the output.
- Track timing and token usage when comparing versions so regressions in speed or cost are visible.

## Synthesis for Iteration

- Group issues by root cause rather than patching single prompts in isolation.
- Remove instructions that add noise without improving output quality.
- Move repeated logic or templates into `scripts/`, `references/`, or `assets/`.
