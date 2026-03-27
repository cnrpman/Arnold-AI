import { useState } from "react"
import dayjs from "dayjs"
import utc from "dayjs/plugin/utc"
import timezone from "dayjs/plugin/timezone"
import { ChevronDown, ChevronRight, ExternalLink } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { BOARD_SCOPE } from "@/config/board-scope"
import {
  type FollowUpIssue,
  type IssueTreeNode,
  formatFollowUpIssueSource,
  formatFollowUpIssueStatus,
} from "@/features/follow-up/issue-tree"

const TIMEZONE = BOARD_SCOPE.timezone
const GUIDE_STEP = 28
const GUIDE_X = 13
const ELBOW_Y = 24

dayjs.extend(utc)
dayjs.extend(timezone)

type FlatTreeRow = {
  node: IssueTreeNode
  depth: number
  ancestorHasNext: boolean[]
  isLastSibling: boolean
  descendantCount: number
  collapsed: boolean
}

function countDescendants(node: IssueTreeNode): number {
  return node.children.reduce((count, child) => count + 1 + countDescendants(child), 0)
}

function flattenTree(
  node: IssueTreeNode,
  collapsedKeys: Set<string>,
  depth = 0,
  ancestorHasNext: boolean[] = [],
  isLastSibling = true,
): FlatTreeRow[] {
  const collapsed = collapsedKeys.has(node.key)
  const rows: FlatTreeRow[] = [
    {
      node,
      depth,
      ancestorHasNext,
      isLastSibling,
      descendantCount: countDescendants(node),
      collapsed,
    },
  ]

  if (collapsed) {
    return rows
  }

  node.children.forEach((child, index) => {
    rows.push(
      ...flattenTree(
        child,
        collapsedKeys,
        depth + 1,
        [...ancestorHasNext, index < node.children.length - 1],
        index === node.children.length - 1,
      ),
    )
  })

  return rows
}

function issueTypeTone(issueType: string) {
  switch (issueType) {
    case "Initiative":
      return "border-sky-200 bg-sky-50 text-sky-700"
    case "Epic":
      return "border-violet-200 bg-violet-50 text-violet-700"
    case "Sub-task":
      return "border-slate-200 bg-slate-100 text-slate-700"
    default:
      return "border-slate-200 bg-slate-100 text-slate-700"
  }
}

function cardAccent(node: IssueTreeNode, issue?: FollowUpIssue) {
  if (node.issueType === "Initiative") {
    return "before:bg-sky-500"
  }
  if (node.issueType === "Epic") {
    return "before:bg-violet-500"
  }

  const value = issue ? formatFollowUpIssueStatus(issue).toLowerCase() : ""

  if (value.includes("->")) {
    return "before:bg-amber-500"
  }
  if (value.includes("review")) {
    return "before:bg-purple-500"
  }
  if (value.includes("progress") || value.includes("development")) {
    return "before:bg-blue-500"
  }
  if (value.includes("done")) {
    return "before:bg-emerald-500"
  }

  if (node.issueType === "Sub-task") {
    return "before:bg-indigo-500"
  }

  return "before:bg-slate-400"
}

function cardSurface(node: IssueTreeNode) {
  if (node.issueType === "Initiative") {
    return "border-sky-200 bg-[linear-gradient(180deg,#f7fbff_0%,#ffffff_100%)]"
  }
  if (node.issueType === "Epic") {
    return "border-violet-200 bg-[linear-gradient(180deg,#fcfaff_0%,#ffffff_100%)]"
  }
  return "border-[#dfe1e6] bg-white"
}

function statusTone(issue?: FollowUpIssue) {
  const value = issue ? formatFollowUpIssueStatus(issue).toLowerCase() : ""

  if (value.includes("->")) {
    return "border-amber-200 bg-amber-50 text-amber-700"
  }
  if (value.includes("progress") || value.includes("development")) {
    return "border-blue-200 bg-blue-50 text-blue-700"
  }
  if (value.includes("review")) {
    return "border-purple-200 bg-purple-50 text-purple-700"
  }
  if (value.includes("done")) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700"
  }

  return "border-slate-200 bg-slate-50 text-slate-600"
}

function sourceTone(source: FollowUpIssue["displaySource"] | undefined) {
  switch (source) {
    case "changed":
      return "border-amber-200 bg-amber-50 text-amber-700"
    case "inProgress":
      return "border-blue-200 bg-blue-50 text-blue-700"
    case "both":
      return "border-cyan-200 bg-cyan-50 text-cyan-700"
    default:
      return "border-slate-200 bg-slate-50 text-slate-600"
  }
}

function formatMetaDate(value?: string) {
  return value ? dayjs(value).tz(TIMEZONE).format("MMM D, HH:mm") : "None"
}

function formatCommentCount(count: number) {
  return `${count} comment${count === 1 ? "" : "s"}`
}

function getLatestCommentAt(issue: FollowUpIssue) {
  return issue.comments.reduce<string | undefined>((latest, comment) => {
    if (!comment.createdAt) {
      return latest
    }
    if (!latest) {
      return comment.createdAt
    }

    return dayjs(comment.createdAt).valueOf() > dayjs(latest).valueOf()
      ? comment.createdAt
      : latest
  }, undefined)
}

function IssueTitleLink({
  issueKey,
  title,
  href,
  titleClassName,
}: {
  issueKey: string
  title: string
  href: string
  titleClassName: string
}) {
  return (
    <div data-title-row={issueKey} className="mt-1 flex items-start gap-2">
      <p className={`min-w-0 ${titleClassName}`}>{title}</p>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={`Open ${issueKey}`}
        className="mt-0.5 shrink-0 text-slate-400 hover:text-slate-700"
      >
        <ExternalLink className="h-4 w-4" />
      </a>
    </div>
  )
}

function IssueMeta({ issue }: { issue: FollowUpIssue }) {
  const [commentsOpen, setCommentsOpen] = useState(false)
  const commentCount = issue.comments.length
  const commentCountLabel = formatCommentCount(commentCount)
  const statusLabel = formatFollowUpIssueStatus(issue)
  const sourceLabel = formatFollowUpIssueSource(issue.displaySource)
  const activityLabel = issue.statusChange ? "Status change" : "Updated"
  const activityValue = issue.statusChange
    ? formatMetaDate(issue.statusChange.changedAt)
    : formatMetaDate(issue.updatedAt)
  const lastCommentValue = formatMetaDate(getLatestCommentAt(issue))

  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {sourceLabel ? (
          <span
            className={`inline-flex items-center rounded-md border px-2 py-1 font-medium ${sourceTone(issue.displaySource)}`}
          >
            {sourceLabel}
          </span>
        ) : null}
        <span className="rounded-md bg-[#f4f5f7] px-2 py-1 font-medium text-[#44546f]">
          Owner: {issue.assignee}
        </span>
        <span
          className={`inline-flex items-center rounded-md border px-2 py-1 font-medium ${statusTone(issue)}`}
        >
          {statusLabel}
        </span>
      </div>
      <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[10px] border border-[#ebecf0] bg-[#fafbfc] px-3 py-2 text-[12px]">
        <div className="inline-flex items-center gap-1.5">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6b778c]">
            {activityLabel}
          </dt>
          <dd className="font-medium text-[#172b4d]">{activityValue}</dd>
        </div>
        <div className="inline-flex items-center gap-1.5">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6b778c]">
            Last comment
          </dt>
          <dd className="font-medium text-[#172b4d]">{lastCommentValue}</dd>
        </div>
        <div className="inline-flex items-center gap-1.5">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6b778c]">
            Comments
          </dt>
          <dd className="font-medium text-[#172b4d]">{commentCountLabel}</dd>
        </div>
      </dl>
      <Collapsible open={commentsOpen} onOpenChange={setCommentsOpen} className="space-y-2">
        <CollapsibleTrigger className="text-sm font-medium text-[#0c66e4] hover:text-[#0055cc]">
          {commentsOpen ? "Hide comments" : "Show comments"} ({commentCount})
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-2">
          {commentCount ? (
            issue.comments.map((comment) => (
              <div
                key={comment.id}
                className="rounded-[12px] border border-[#dfe1e6] bg-white p-3 shadow-[0_1px_2px_rgba(9,30,66,0.06)]"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6b778c]">
                  {comment.createdAt ? `Commented ${formatMetaDate(comment.createdAt)}` : "Comment"}
                </p>
                <pre className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#172b4d]">
                  {comment.bodyText}
                </pre>
              </div>
            ))
          ) : (
            <div className="rounded-[12px] border border-dashed border-[#dfe1e6] bg-[#f7f8f9] px-3 py-2 text-xs text-[#6b778c]">
              No comments
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}

function TreeGuides({
  depth,
  ancestorHasNext,
  isLastSibling,
}: Pick<FlatTreeRow, "depth" | "ancestorHasNext" | "isLastSibling">) {
  if (depth === 0) {
    return null
  }

  return (
    <div
      aria-hidden="true"
      className="absolute inset-y-0 left-0"
      style={{ width: depth * GUIDE_STEP }}
    >
      {ancestorHasNext.map((hasNext, index) =>
        hasNext ? (
          <span
            key={`ancestor-${index}`}
            className="absolute top-0 bottom-0 w-px bg-slate-300"
            style={{ left: index * GUIDE_STEP + GUIDE_X }}
          />
        ) : null,
      )}

      <span
        className="absolute left-0 w-px bg-slate-300"
        style={{
          left: (depth - 1) * GUIDE_STEP + GUIDE_X,
          top: 0,
          height: isLastSibling ? ELBOW_Y : "100%",
        }}
      />
      <span
        className="absolute h-px bg-slate-300"
        style={{
          left: (depth - 1) * GUIDE_STEP + GUIDE_X,
          top: ELBOW_Y,
          width: GUIDE_STEP - GUIDE_X,
        }}
      />
    </div>
  )
}

function TreeRow({ row }: { row: FlatTreeRow }) {
  const issue = row.node.issue
  const hasChildren = row.node.children.length > 0
  const titleClassName =
    row.depth === 0
      ? "text-lg font-semibold leading-7 text-slate-900"
      : "text-sm font-medium leading-6 text-slate-800"

  return (
    <div
      data-depth={row.depth}
      data-node-kind={row.depth === 0 ? "initiative" : row.depth === 1 ? "epic" : "leaf"}
      className="relative"
      style={{ paddingLeft: row.depth * GUIDE_STEP }}
    >
      <TreeGuides
        depth={row.depth}
        ancestorHasNext={row.ancestorHasNext}
        isLastSibling={row.isLastSibling}
      />

      <article
        data-card-key={row.node.key}
        className={`relative overflow-hidden rounded-[16px] border px-4 py-3.5 shadow-[0_1px_2px_rgba(9,30,66,0.08)] before:absolute before:bottom-0 before:left-0 before:top-0 before:w-1 before:rounded-l-[16px] ${cardSurface(row.node)} ${cardAccent(row.node, issue)}`}
      >
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className={`rounded-full px-2 py-0 text-[11px] font-semibold ${issueTypeTone(row.node.issueType)}`}
                >
                  {row.node.issueType}
                </Badge>
                <span
                  className={
                    row.depth === 0
                      ? "text-base font-semibold text-slate-900"
                      : "text-sm font-semibold text-slate-900"
                  }
                >
                  {row.node.key}
                </span>
              </div>

              <IssueTitleLink
                issueKey={row.node.key}
                title={row.node.summary}
                href={row.node.jiraUrl}
                titleClassName={titleClassName}
              />
            </div>

            {hasChildren ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#dfe1e6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#44546f]">
                {row.collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                {row.collapsed ? `${row.descendantCount} hidden` : `${row.descendantCount} nested`}
              </span>
            ) : null}
          </div>

          {issue ? <IssueMeta issue={issue} /> : null}
        </div>
      </article>
    </div>
  )
}

export function TicketCard({ node }: { node: IssueTreeNode }) {
  const [collapsedKeys, setCollapsedKeys] = useState<Set<string>>(new Set())
  const rows = flattenTree(node, collapsedKeys)

  function toggleNode(key: string) {
    setCollapsedKeys((current) => {
      const next = new Set(current)

      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }

      return next
    })
  }

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <TreeRowWithToggle key={row.node.key} row={row} onToggle={toggleNode} />
      ))}
    </div>
  )
}

function TreeRowWithToggle({
  row,
  onToggle,
}: {
  row: FlatTreeRow
  onToggle: (key: string) => void
}) {
  const hasChildren = row.node.children.length > 0

  function isInteractiveTarget(target: EventTarget | null) {
    return target instanceof Element
      ? Boolean(target.closest("a,button,input,textarea,select,summary"))
      : false
  }

  function handleToggle() {
    if (!hasChildren) {
      return
    }

    onToggle(row.node.key)
  }

  return (
    <div
      onClick={(event) => {
        if (!hasChildren || isInteractiveTarget(event.target)) {
          return
        }

        handleToggle()
      }}
      onKeyDown={(event) => {
        if (!hasChildren || isInteractiveTarget(event.target)) {
          return
        }

        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          handleToggle()
        }
      }}
      role={hasChildren ? "button" : undefined}
      tabIndex={hasChildren ? 0 : undefined}
      aria-expanded={hasChildren ? !row.collapsed : undefined}
      className={hasChildren ? "cursor-pointer" : undefined}
    >
      <TreeRow row={row} />
    </div>
  )
}
