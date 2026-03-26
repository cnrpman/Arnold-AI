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

export type FollowUpRunStatus = {
  state: FollowUpRunState
  stage: FollowUpStage | null
  startedAt: number | null
  finishedAt: number | null
  errorMessage: string | null
}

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

export function createIdleFollowUpRunStatus(): FollowUpRunStatus {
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
): FollowUpRunStatus {
  return {
    state: "running",
    stage,
    startedAt,
    finishedAt: null,
    errorMessage: null,
  }
}
