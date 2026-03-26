function normalizeInitiativeToken(token: string) {
  const trimmed = token.trim()
  const browseMatch = trimmed.match(/\/browse\/([A-Z][A-Z0-9_]*-\d+)/i)

  if (browseMatch) {
    return browseMatch[1].toUpperCase()
  }

  return trimmed.toUpperCase()
}

export function parseInitiativeTokens(value: string) {
  return [
    ...new Set(
      value
        .split(/[\s,]+/)
        .map((token) => normalizeInitiativeToken(token))
        .filter(Boolean),
    ),
  ]
}
