# Sahara Weekly Review

Local Jira weekly-review tool for one board scope.

## Jira auth

- This app uses Jira Cloud `email + API token`.
- The browser stores `Jira site URL`, `Atlassian account email`, and `Jira API token` in `localStorage`.
- The frontend talks only to a local Node proxy at `/api/jira`.
- The local proxy forwards requests to your Jira site with basic auth and does not persist credentials.

Create a Jira API token here:

- `https://id.atlassian.com/manage-profile/security/api-tokens`

## Usage

1. Install dependencies with `yarn`.
2. Start the app with `yarn dev`.
3. Your default browser opens automatically.
4. Fill `Jira site URL`, `Atlassian account email`, and `Jira API token`.
5. Click `Validate Jira`.
6. Enter initiative keys separated by spaces, commas, newlines, or pasted `browse/...` URLs.
7. Run `Follow-up`, update Jira manually, then run `Meeting Script`.

## Manual verification

- Confirm `yarn dev` starts both the local Jira proxy and Vite.
- Confirm the browser opens automatically.
- Confirm `Validate Jira` works with a real Jira site URL, email, and API token.
- Confirm the default window is last Thursday 17:00 to this Thursday 17:00 in UTC+8.
- Confirm invalid initiative keys are ignored instead of blocking the run.
- Confirm initiative `browse/...` URLs are normalized into issue keys.
- Confirm `Meeting Script` re-fetches Jira before generating output.
