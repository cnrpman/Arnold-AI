import { describe, expect, test } from "vitest"

import {
  FOLLOW_UP_STAGE_LABELS,
  createIdleFollowUpRunStatus,
  createRunningFollowUpRunStatus,
} from "./progress"

describe("follow-up progress", () => {
  test("exposes stage labels", () => {
    expect(FOLLOW_UP_STAGE_LABELS.validatingInitiatives).toBe(
      "Validating initiatives",
    )
    expect(FOLLOW_UP_STAGE_LABELS.fetchingComments).toBe("Fetching comments")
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
