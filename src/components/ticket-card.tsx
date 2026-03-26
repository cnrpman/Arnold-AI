import { useState } from "react"
import { ExternalLink } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  type FollowUpIssue,
  type IssueTreeNode,
  formatFollowUpIssueSource,
  formatFollowUpIssueStatus,
} from "@/features/follow-up/issue-tree"

const GUIDE_STEP = 28
const GUIDE_X = 13
const ELBOW_Y = 24

type FlatTreeRow = {
  node: IssueTreeNode
  depth: number
  ancestorHasNext: boolean[]
  isLastSibling: boolean
}

function flattenTree(
  node: IssueTreeNode,
  depth = 0,
  ancestorHasNext: boolean[] = [],
  isLastSibling = true,
): FlatTreeRow[] {
  const rows: FlatTreeRow[] = [{ node, depth, ancestorHasNext, isLastSibling }]

  node.children.forEach((child, index) => {
    rows.push(
      ...flattenTree(
        child,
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
      return "border-slate-300 bg-white text-slate-700"
    case "Epic":
      return "border-blue-200 bg-blue-50 text-blue-700"
    case "Sub-task":
      return "border-indigo-200 bg-indigo-50 text-indigo-700"
    default:
      return "border-slate-300 bg-white text-slate-700"
  }
}

function cardAccent(node: IssueTreeNode, issue?: FollowUpIssue) {
  if (node.issueType === "Initiative") {
    return "before:bg-blue-500"
  }
  if (node.issueType === "Epic") {
    return "before:bg-blue-700"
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
    return "border-slate-300 bg-[linear-gradient(180deg,#ffffff_0%,#fafbfc_100%)]"
  }
  if (node.issueType === "Epic") {
    return "border-slate-300 bg-slate-50"
  }
  return "border-slate-200 bg-white"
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
  const statusLabel = formatFollowUpIssueStatus(issue)
  const sourceLabel = formatFollowUpIssueSource(issue.displaySource)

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
        <span className="text-slate-500">Owner: {issue.assignee}</span>
        <span
          className={`inline-flex items-center rounded-md border px-2 py-1 font-medium ${statusTone(issue)}`}
        >
          {statusLabel}
        </span>
      </div>
      <Collapsible open={commentsOpen} onOpenChange={setCommentsOpen} className="space-y-2">
        <CollapsibleTrigger className="text-sm font-medium text-teal-700">
          {commentsOpen ? "Hide comments" : "Show comments"} ({commentCount})
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-2">
          {commentCount ? (
            issue.comments.map((comment) => (
              <pre
                key={comment.id}
                className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-700"
              >
                {comment.bodyText}
              </pre>
            ))
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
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
        className={`relative rounded-xl border px-4 py-3 shadow-[0_1px_2px_rgba(9,30,66,0.08)] before:absolute before:bottom-0 before:left-0 before:top-0 before:w-1 before:rounded-l-xl ${cardSurface(row.node)} ${cardAccent(row.node, issue)}`}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={`rounded-full px-2 py-0 text-[11px] ${issueTypeTone(row.node.issueType)}`}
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

          {issue ? <IssueMeta issue={issue} /> : null}
        </div>
      </article>
    </div>
  )
}

export function TicketCard({ node }: { node: IssueTreeNode }) {
  const rows = flattenTree(node)

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <TreeRow key={row.node.key} row={row} />
      ))}
    </div>
  )
}
