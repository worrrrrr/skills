# Schemas and Trigger Evaluation Guide

## Test Case Set Schema

```json
{
  "skill_name": "example-skill",
  "evals": [
    {
      "id": 1,
      "prompt": "Realistic user request",
      "expected_output": "Description of expected result",
      "assertions": [
        "Output includes all required sections"
      ]
    }
  ]
}
```

## Trigger Evaluation Schema

Include a balanced mix of realistic should-trigger and should-not-trigger queries (including subtle near-misses):

```json
[
  {
    "query": "Concrete user prompt that should activate the skill",
    "should_trigger": true
  },
  {
    "query": "Similar-looking request that should not activate the skill",
    "should_trigger": false
  }
]
```
