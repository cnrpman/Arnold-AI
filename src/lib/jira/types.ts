export type JiraSelf = {
  displayName: string
}

export type JiraIssue = {
  key: string
  fields: {
    summary: string
  }
}
