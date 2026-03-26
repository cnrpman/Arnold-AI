export function parseInitiativeTokens(value: string) {
  return [
    ...new Set(
      value
        .split(/[\s,]+/)
        .map((token) => token.trim().toUpperCase())
        .filter(Boolean),
    ),
  ]
}
