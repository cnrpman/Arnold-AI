# Follow-up Situation Awareness Design

Date: 2026-03-26
Status: Drafted for review

## Summary

Improve the `Follow-up` run feedback so the user can always tell whether the workflow is idle, running, succeeded, or failed, and which stage it is currently sitting in.

The current UI only changes the button label to `Running...`, which is too weak and too easy to miss. The next version should add a persistent run-status strip at the top of the `Follow-up` tab and surface the current stage of the workflow in plain language.

## Approaches Considered

### Option 1: Keep button-only loading

- smallest change
- still poor visibility
- no clue where the run is stuck

This is not enough.

### Option 2: Add transient toast notifications

- slightly better than button-only feedback
- easy to miss
- bad for longer runs
- not useful if the user looks away and comes back

This is still too weak.

### Option 3: Add a persistent run-status strip

- always visible while the user is in `Follow-up`
- clearly shows `idle / running / succeeded / failed`
- can name the current stage
- gives the user a place to look first when something appears stuck

This is the recommended option.

## Design

### Run Status Strip

Add a compact strip directly under the `Follow-up` heading row.

It should show:

- overall state: `Idle`, `Running`, `Success`, or `Failed`
- current stage label
- elapsed time while running
- the most recent error message when failed

The strip should remain visible after completion so the user can see what just happened without relying on a toast or console.

### Stage Model

Track these stages in order:

1. `Validating initiatives`
2. `Loading statuses`
3. `Searching epics`
4. `Searching child issues`
5. `Searching subtasks`
6. `Fetching comments`
7. `Drafting assignee prompts`
8. `Done`

If a stage is skipped because there is no work, the next visible stage should be shown normally without surfacing the skipped step.

### Error Handling

If any stage fails:

- keep the last visible stage name
- set overall state to `Failed`
- show the existing error text alongside the stage name

This makes the failure actionable, for example: `Failed at Searching epics`.

### Implementation Shape

- `runFollowUp` should optionally accept a progress callback
- the callback should emit structured stage updates instead of free-form strings
- `App.tsx` should own the run-status state
- `FollowUpTab` should render the status strip from props instead of computing it locally

### Testing

Add tests for:

- status strip rendering for idle, running, success, and failed states
- stage text changes during a run
- failure state preserving the last stage

## Non-Goals

- background polling
- percent-complete estimates
- cross-tab global notifications
- redesigning the whole `Follow-up` layout
