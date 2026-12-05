---
name: real-wiring-tdd
description: Use for every feature, tool integration, bug fix, or rescue where behavior must actually work. Enforces red-green TDD (a failing test before code), real end-to-end wiring for builtin, script, MCP, and image tools, and absolutely forbids deleting, skipping, or weakening files and tests to escape a bug. Triggers on "wire it up", "implement the tool", "MCP", "make it work", "it's broken", "fix the failing test", or any claim that a feature is done.
---

# Real Wiring TDD (No Fake Shells)

A green test suite means nothing if the test never touched the runtime. A working button means nothing if it only toggles a local flag. This skill forces three things in order: a test that fails for the right reason, the smallest real implementation, and proof that the user's action reached the actual tool.

## Iron Laws

1. **RED BEFORE GREEN.** Write the smallest failing test that describes the user-visible contract. Run it and save the failure output before writing production code. A test written after the implementation is a regression test, not TDD, and cannot prove the test would have caught the bug.
2. **GREEN WITH THE SMALLEST REAL CHANGE.** Implement only enough to pass. Do not add speculative abstractions, hidden fallbacks, or "just in case" code. Refactor only while green.
3. **WIRED MEANS END TO END.** A tool is wired only when this whole chain is real: user action -> dispatch -> actual runtime (builtin registry, child process, MCP client, image pipeline) -> real result or error -> observable UI/store state. Any break in that chain is a fake.
4. **NEVER DELETE OR WEAKEN TO HIDE A FAILURE.** Deleting a test, deleting a source file, adding `.skip`, commenting out an assertion, loosening an expected value, swallowing an exception, or removing the broken UI is forbidden. Fix the root cause instead. The only exception is an explicit user instruction to remove an obsolete test, recorded in the change.
5. **NO STUB SUCCESS, NO FAKE PROGRESS.** `return { ok: true }` without executing, hardcoded sample results, `setTimeout` progress bars, `status: "success"` written before the runtime responds, and placeholder tool branches are defects.
6. **EVERY TOOL HAS A CONTRACT.** Input schema, validation, execution, timeout, cancellation, error mapping, result rendering, and a test for each failure mode. "It works on the happy path" is half a tool.
7. **EVIDENCE PER TASK.** Save the RED output, the GREEN output, and one real runtime log/response per tool. Update `plan.json` only with evidence attached.

## Workflow

### Step 1 - Read the behavior contract
Take the behavior slice from `atomic-plan`. If there is no contract, write one sentence: `Given <state>, when <action>, then <observable result>`. Do not start with a file.

### Step 2 - Pick the lowest level that still proves wiring
| Level | Use it for | Must be real |
|---|---|---|
| Unit | Schema validation, token serialization, error mapping, pure transforms | The function itself; no mock of the thing under test |
| Integration | Tool dispatch, child process execution, MCP call, image decode | The actual runtime and transport |
| E2E | User action to visible result | Real UI + real runtime; use `browser-dom-qa` |

Do not use a UI test to compensate for an untested integration. Do not use a unit test with a mocked runtime to claim a tool is wired.

### Step 3 - Write the RED test
- One assertion that would fail on the current code for the expected reason.
- Run the exact command. Save stdout/stderr and exit code.
- If it passes immediately, the test is not red. Tighten the contract or choose a deeper seam. Do not proceed pretending it was red.

### Step 4 - Implement the smallest slice
- Add the real branch/handler; do not stub.
- Validate input at the boundary.
- Map runtime failures into user-visible errors.
- Keep the change inside the files named in the plan.

### Step 5 - Prove GREEN and wire the edge cases
Run the test again. Then add tests for: invalid input, timeout, non-zero exit, unavailable MCP server, oversized or wrong-type image, cancellation. Each failure must produce a visible, specific error, not a silent empty state.

### Step 6 - Run the wiring gate
~~~bash
node real-wiring-tdd/scripts/verify-wiring.mjs --base HEAD
~~~
Fix every ERROR. WARN findings need a written justification in `EVIDENCE.md`.

### Step 7 - Verify in the browser
Integration tests do not prove the DOM. Run `browser-dom-qa` for any user-facing tool, then `show-me-your-work`.

## What "Real" Looks Like

### builtin
- Registry lookup by stable name; schema validation; actual execute function.
- Result is the runtime's result, not a fixture.
- Unknown tool returns a typed error, not an empty success.

### script
- Spawns a real interpreter/process with an argument array (never a shell-concatenated string).
- Captures stdout, stderr, and exit code; enforces timeout and cancellation.
- Non-zero exit becomes an error object with the captured stderr.

### MCP
- Real client connection over the configured transport (stdio/HTTP).
- Real tool discovery and schema, then a real `callTool`.
- Errors: server down, tool missing, timeout, invalid arguments, transport drop.
- A local fixture server is acceptable for tests only if the test speaks the real protocol; mocking the client at the UI boundary is not.

### image
- Real upload bytes validated (MIME, size, dimensions), stored/read, passed to the real pipeline.
- Rendered output with alt text; invalid file produces a specific error.
- No hardcoded preview or base64 sample masquerading as the user's image.

Full contracts and failure matrices: `references/tool-wiring-matrix.md`.

## Red Flags - Stop Immediately

- The test was written after the implementation and has never failed.
- A tool handler returns a constant, a sample array, or `{ ok: true }` without calling anything.
- The UI shows a progress animation driven by `setTimeout` while no request is in flight.
- The test mocks the exact module it is supposed to verify.
- A failing test was deleted, skipped, renamed, or had its assertion relaxed.
- The MCP integration test never opens a connection.
- The image feature is tested with a hardcoded data URL instead of real bytes.
- "The happy path works, I'll add errors later."
- "I removed the broken tab so the app looks clean."

## Rationalization Prevention

| Excuse | Reality | Do instead |
|---|---|---|
| "Red tests slow me down." | Without red, you cannot know the test exercises the bug. | Spend 5 minutes writing the failing assertion first. |
| "The test is flaky, I'll skip it." | Flakiness hides a real race or missing wait. | Fix determinism; never skip. |
| "Deleting this test unblocks the suite." | The bug is now invisible and will ship. | Fix the code or the test's setup, keep the test. |
| "Mocking the registry is fine for integration." | Then you tested the mock, not the wiring. | Use the real registry or a real local fixture. |
| "The API key is missing, I'll stub the MCP call." | The tool is not wired; the user will hit the same wall. | Build a local fixture server or report the concrete blocker. |
| "The button updates state, that's enough." | State without runtime is theater. | Trace the action through to a real result or error. |
| "I'll add timeout/error tests after shipping." | Failure paths are the product. | Add them before marking the tool wired. |
| "I deleted the file because it was broken." | Deleting evidence is not fixing. | Repair or isolate it with a failing test. |

## Handoff

- Plan with `atomic-plan`.
- Enforce chip/DOM invariants with `anti-slop-ui`.
- Prove the UI with `browser-dom-qa`.
- Ship evidence with `show-me-your-work`.

## Path Convention

Command examples assume the repository root, where the five skill folders live. If this skill is installed globally, set `SKILLS_DIR` to `~/.config/opencode/skills` and replace the leading folder with `$SKILLS_DIR` (PowerShell: `$env:SKILLS_DIR`). If vendored into a project, set `SKILLS_DIR` to that project root.

## Bundled Resources

- `references/tool-wiring-matrix.md` - per-tool contracts, test cases, fake-vs-real examples, and failure matrices.
- `references/red-green-protocol.md` - exact RED/GREEN sequence, evidence capture, test-level selection, and flaky-test handling.
- `scripts/verify-wiring.mjs` - git-diff gate for deleted tests, skips, weakened assertions, mocked integration, and stub markers.
