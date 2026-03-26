import { describe, expect, test } from "vitest"

import {
  FOLLOW_UP_STAGE_LABELS,
  createIdleFollowUpRunStatus,
  createRunningFollowUpRunStatus,
} from "./progress"
import type { FollowUpRunStatus } from "./progress"

type ExpectFalse<T extends false> = T

type IdleWithStageIsAssignable = {
  state: "idle"
  stage: "searchingEpics"
  startedAt: null
  finishedAt: null
  errorMessage: null
} extends FollowUpRunStatus
  ? true
  : false

type FailedWithoutErrorMessageIsAssignable = {
  state: "failed"
  stage: "searchingEpics"
  startedAt: 1234
  finishedAt: 1234
  errorMessage: null
} extends FollowUpRunStatus
  ? true
  : false

type SuccessWithoutFinishedAtIsAssignable = {
  state: "success"
  stage: "done"
  startedAt: 1234
  finishedAt: null
  errorMessage: null
} extends FollowUpRunStatus
  ? true
  : false

type _IdleWithStageMustBeRejected = ExpectFalse<IdleWithStageIsAssignable>
type _FailedWithoutErrorMessageMustBeRejected = ExpectFalse<FailedWithoutErrorMessageIsAssignable>
type _SuccessWithoutFinishedAtMustBeRejected = ExpectFalse<SuccessWithoutFinishedAtIsAssignable>

describe("follow-up progress", () => {
  test("exposes stage labels", () => {
    expect(FOLLOW_UP_STAGE_LABELS.validatingInitiatives).toBe(
      "Validating initiatives",
    )
    expect(FOLLOW_UP_STAGE_LABELS.loadingStatuses).toBe("Loading statuses")
    expect(FOLLOW_UP_STAGE_LABELS.searchingEpics).toBe("Searching epics")
    expect(FOLLOW_UP_STAGE_LABELS.searchingChildIssues).toBe(
      "Searching child issues",
    )
    expect(FOLLOW_UP_STAGE_LABELS.searchingSubtasks).toBe(
      "Searching subtasks",
    )
    expect(FOLLOW_UP_STAGE_LABELS.fetchingComments).toBe("Fetching comments")
    expect(FOLLOW_UP_STAGE_LABELS.draftingAssigneePrompts).toBe(
      "Drafting assignee prompts",
    )
    expect(FOLLOW_UP_STAGE_LABELS.done).toBe("Done")
  })

  test("creates idle run status", () => {
    expect(createIdleFollowUpRunStatus()).toEqual({
      state: "idle",
      stage: null,
      startedAt: null,
      finishedAt: null,
      errorMessage: null,
    })
  })

  test("creates running run status", () => {
    expect(createRunningFollowUpRunStatus("searchingEpics", 1234)).toEqual({
      state: "running",
      stage: "searchingEpics",
      startedAt: 1234,
      finishedAt: null,
      errorMessage: null,
    })
  })
})
