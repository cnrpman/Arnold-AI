export type FollowUpStage =
  | "validatingInitiatives"
  | "loadingStatuses"
  | "searchingEpics"
  | "searchingChildIssues"
  | "searchingSubtasks"
  | "fetchingComments"
  | "draftingAssigneePrompts"
  | "done"

export type FollowUpRunState = "idle" | "running" | "success" | "failed"

export type IdleFollowUpRunStatus = {
  state: "idle"
  stage: null
  startedAt: null
  finishedAt: null
  errorMessage: null
}

export type RunningFollowUpRunStatus = {
  state: "running"
  stage: FollowUpStage
  startedAt: number
  finishedAt: null
  errorMessage: null
}

export type SuccessFollowUpRunStatus = {
  state: "success"
  stage: "done"
  startedAt: number
  finishedAt: number
  errorMessage: null
}

export type FailedFollowUpRunStatus = {
  state: "failed"
  stage: FollowUpStage | null
  startedAt: number
  finishedAt: number
  errorMessage: string
}

export type FollowUpRunStatus =
  | IdleFollowUpRunStatus
  | RunningFollowUpRunStatus
  | SuccessFollowUpRunStatus
  | FailedFollowUpRunStatus

export const FOLLOW_UP_STAGE_LABELS: Record<FollowUpStage, string> = {
  validatingInitiatives: "Validating initiatives",
  loadingStatuses: "Loading statuses",
  searchingEpics: "Searching epics",
  searchingChildIssues: "Searching child issues",
  searchingSubtasks: "Searching subtasks",
  fetchingComments: "Fetching comments",
  draftingAssigneePrompts: "Drafting assignee prompts",
  done: "Done",
}

export function createIdleFollowUpRunStatus(): IdleFollowUpRunStatus {
  return {
    state: "idle",
    stage: null,
    startedAt: null,
    finishedAt: null,
    errorMessage: null,
  }
}

export function createRunningFollowUpRunStatus(
  stage: FollowUpStage,
  startedAt: number,
): RunningFollowUpRunStatus {
  return {
    state: "running",
    stage,
    startedAt,
    finishedAt: null,
    errorMessage: null,
  }
}
