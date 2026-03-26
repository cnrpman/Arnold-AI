import { FOLLOW_UP_STAGE_LABELS, type FollowUpRunStatus } from "@/features/follow-up/progress"

const STATE_LABELS = {
  idle: "Idle",
  running: "Running",
  success: "Success",
  failed: "Failed",
} as const

type Props = {
  runStatus: FollowUpRunStatus
  elapsedLabel?: string
}

export function FollowUpRunStatusStrip({ runStatus, elapsedLabel }: Props) {
  const stageLabel =
    runStatus.stage === null ? "Waiting to run" : FOLLOW_UP_STAGE_LABELS[runStatus.stage]

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="font-medium text-slate-900">{STATE_LABELS[runStatus.state]}</span>
        <span className="text-slate-500">•</span>
        <span>{stageLabel}</span>
        {elapsedLabel ? (
          <>
            <span className="text-slate-500">•</span>
            <span>{`${elapsedLabel} elapsed`}</span>
          </>
        ) : null}
      </div>
      {runStatus.errorMessage ? <p className="mt-2 text-red-700">{runStatus.errorMessage}</p> : null}
    </div>
  )
}
