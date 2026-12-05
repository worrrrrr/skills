# Tool Wiring Matrix

## 0. The wired chain

For every tool, all five links must be real:

~~~text
1. user action          click, Enter, drop file, keyboard shortcut
2. dispatch             route -> handler -> registry / client / process manager
3. runtime              builtin execute, child process, MCP call, image pipeline
4. result or error      real output, status code, stderr, protocol error
5. observable state     DOM, message stream, log panel, error banner, persisted record
~~~

If any link is simulated, the tool is not wired. A UI-only state change is link 1 plus a lie.

## 1. Common contract

Every tool declares:

| Field | Requirement |
|---|---|
| `name` | Stable identifier used by the dispatcher |
| `description` | What it does, shown to the model/user |
| `inputSchema` | Typed schema; reject unknown or missing required fields |
| `execute(input, context)` | Real implementation; returns a result or throws a typed error |
| `timeoutMs` | Explicit limit; abort the runtime on expiry |
| `cancel()` | User-initiated cancellation path |
| `errorMap` | Runtime failures mapped to user-visible messages |
| `render` | How the result or error appears in the UI |
| `test` | At least one integration test plus failure cases |

## 2. builtin

**Real wiring**
- Dispatcher resolves the tool from the actual registry.
- Schema is validated before execution.
- `execute` performs the work and returns the actual value.
- Unknown tool, invalid args, and thrown errors surface as typed failures.

**Fake tells**
- A switch statement returning fixtures.
- `return { ok: true }` without side effects.
- The UI calls a local function directly and bypasses the registry.
- Every tool "succeeds" even with invalid input.

**Test cases**
1. Valid input -> actual result shape and content.
2. Unknown tool -> `TOOL_NOT_FOUND`.
3. Invalid args -> validation error, execution not called.
4. `execute` throws -> mapped error, no success state.
5. Timeout/cancel -> aborted status.

## 3. script

**Real wiring**
- Spawn the real interpreter (`node`, `bun`, `python`, `bash`) with an argument array.
- Set a bounded working directory and environment allowlist.
- Capture stdout, stderr, exit code, duration.
- Enforce timeout and kill the process tree on cancel.
- Non-zero exit becomes an error with stderr attached.

**Fake tells**
- `exec("echo ...")` or a hardcoded stdout.
- A shell string built by concatenating user input (command injection).
- `setTimeout` resolves success without waiting for the process.
- Process is never killed on timeout.
- stderr is discarded.

**Test cases**
1. Script prints -> stdout captured and rendered.
2. Exit code 1 -> error contains stderr, UI shows failure.
3. Sleeping script -> timeout kills it, status is timeout.
4. Cancel button -> process exits, no orphan.
5. Malicious argument -> passed as a literal arg, not executed as shell syntax.

## 4. MCP

**Real wiring**
- Create a real client over the configured transport (stdio or HTTP).
- Perform initialization and `tools/list` against a real server.
- Validate the selected tool's schema; call `tools/call` with real arguments.
- Stream or return the actual result; map protocol errors and transport failures.
- Handle server disconnect, missing tool, timeout, and invalid arguments.

**Fake tells**
- The "MCP" branch returns a fixture without opening a connection.
- The client is mocked at the UI boundary.
- Tool list is hardcoded.
- Errors are swallowed into `{ content: [] }`.
- The test never starts a server.

**Test cases**
1. Local fixture server over the real protocol -> `tools/list` returns expected names.
2. `tools/call` returns real content -> rendered.
3. Server down -> visible `MCP_UNAVAILABLE`.
4. Unknown tool -> `TOOL_NOT_FOUND`.
5. Invalid args -> server/protocol validation error surfaced.
6. Timeout/cancel -> connection closed or request aborted.

For tests, a local fixture server is the right move when an external server is unavailable. It must speak the real transport and protocol; mocking the client API is not a substitute.

## 5. image / multimodal

**Real wiring**
- Accept real bytes (file input, drag-drop, paste), validate MIME and size.
- Decode dimensions; reject corrupt files.
- Store or read the actual bytes; pass the real image to the pipeline/model.
- Render the returned result; include alt text and a remove/replace action.
- Surface specific errors for wrong type, oversized file, decode failure, pipeline failure.

**Fake tells**
- A hardcoded preview image or sample base64.
- The "vision" result is a canned description.
- Validation checks the file name only.
- The upload never leaves the browser but the UI says "analyzed".
- No error path for corrupt or oversized files.

**Test cases**
1. Valid PNG/JPEG -> real bytes reach the pipeline, result rendered.
2. Unsupported MIME -> rejected with a specific error.
3. Oversized file -> rejected before upload.
4. Corrupt bytes -> decode error, no crash.
5. Remove image -> pipeline state cleared, no stale result.

## 6. http / external API

- Real fetch with timeout, abort signal, retry policy, and status handling.
- Non-2xx is an error, not `{ ok: true }`.
- Test against a local fixture server; assert method, path, body, and timeout.
- Never log secrets; redact headers in errors.

## 7. Fake vs real at a glance

| Surface | Fake (reject) | Real (accept) |
|---|---|---|
| Builtin result | `return { ok: true }` | `return await registry.execute(name, args)` |
| Script output | hardcoded `"done"` | captured stdout/stderr from a child process |
| Script failure | always success | exit code + stderr -> typed error |
| MCP list | hardcoded array | `tools/list` over a live connection |
| MCP call | fixture content | `tools/call` response, including protocol errors |
| Image | sample data URL | user's bytes decoded and passed through |
| Progress | `setTimeout` animation | request/process lifecycle events |
| Error UI | swallowed | visible, specific, actionable message |
| Test | mock of the unit under test | real module/runtime at the chosen level |

## 8. Failure surface checklist

For every tool, verify:
- [ ] Invalid input is rejected before execution.
- [ ] Timeout is enforced and visible.
- [ ] Cancel stops the runtime, not just the spinner.
- [ ] Non-zero exit / protocol error is shown with enough detail to act.
- [ ] Empty result is distinguishable from failure.
- [ ] Retry is possible without duplicating side effects.
- [ ] Loading, success, empty, error, and cancelled states are all represented.
- [ ] The tool cannot be invoked twice concurrently if it is not safe.
- [ ] Sensitive inputs/outputs are redacted from logs.
