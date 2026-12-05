# Red-Green Protocol

## 1. Preconditions

- Behavior contract exists (from `atomic-plan`).
- The current test command and baseline are known.
- The exact files to touch are named.
- The dev server/runtime is running if the test needs it.

## 2. The sequence

### RED
1. Write one test for one behavior.
2. Run the exact command from the plan.
3. Confirm it fails for the expected reason (missing element, wrong value, unhandled error), not a syntax/import error.
4. Save the output to `evidence/red-<task>.log`.
5. If it passes, the test is not red. Tighten it or move to a deeper seam. Do not write production code yet.

### GREEN
6. Implement the smallest real change.
7. Run the same command.
8. Confirm it passes and the output shows the expected assertion count.
9. Save the output to `evidence/green-<task>.log`.

### REFACTOR
10. Improve names/structure only while green.
11. Re-run the test after every refactor.
12. Never change behavior and structure in the same step.

## 3. Choosing the test level

Start at the lowest level that can still fail for the real reason:

- Pure logic -> unit test of the real function.
- Dispatch/serialization -> unit or integration, but call the real module.
- Runtime execution -> integration with the real process/server.
- User-visible interaction -> end-to-end browser test.

If a unit test can pass while the feature is broken for the user, it is not enough. Add the level that closes the gap.

## 4. Writing a useful red test

Good:
~~~ts
it("typing @ opens the mention picker with one active option", async () => {
  await input.type("@");
  await expect(picker).toBeVisible();
  expect(await options.filter({ active: true }).count()).toBe(1);
});
~~~

Bad:
- Asserts only that a function was called.
- Snapshot of the whole page with no behavioral assertion.
- Uses a mock of the component under test.
- Passes on the current broken code.
- Has no failure message a human can understand.

## 5. Evidence format

| Task | Phase | Command | Exit | Key output | Artifact |
|---|---|---|---|---|---|
| T01 | RED | `bun test composer` | 1 | 0 pickers, expected 1 | `evidence/red-T01.log` |
| T02 | GREEN | `bun test composer` | 0 | 1 passed | `evidence/green-T02.log` |
| T02 | RUNTIME | `curl /api/tools` | 0 | tool list includes composer | `evidence/runtime-T02.json` |

Keep logs small and searchable. Do not paste 500 lines into `EVIDENCE.md`; quote the assertion line and link the file.

## 6. When a test is flaky

- Find the race: missing await, animation timing, shared state, network.
- Replace sleeps with condition waits.
- Isolate state per test (fresh context, temp dir, unique IDs).
- Never mark it skipped to get a green suite. A skipped test is an unverified claim.

## 7. Forbidden shortcuts

| Shortcut | Why it is forbidden |
|---|---|
| Delete the failing test | Removes the only proof of the bug |
| `.skip` / `xit` / `todo` | Hides the failure while pretending coverage |
| `.only` committed | Silently disables the rest of the suite |
| `expect(true)` | Asserts nothing |
| Weaken expected value | Turns a real defect into "expected" behavior |
| Comment out an assertion | Same as deleting it, with extra steps |
| Catch and ignore | The user still sees the failure |
| Delete the broken UI | Ships a smaller lie |
| Mock the unit under test | Tests the mock |

## 8. Completion criteria

A task is done only when:
- RED and GREEN logs exist and reference the same test.
- The test calls the real seam.
- Failure modes have tests or a written, evidenced blocker.
- `verify-wiring.mjs` exits 0 (warnings justified in `EVIDENCE.md`).
- Browser QA and screenshots pass for user-facing behavior.
