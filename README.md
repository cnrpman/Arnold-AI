# Sahara Weekly Review

## Jira auth

- This app now uses Atlassian OAuth 3LO from the browser.
- Configure a Jira OAuth app with a callback URL that matches your local app URL, for example `http://127.0.0.1:4173`.
- In the app, fill `Jira site URL`, `Atlassian OAuth client ID`, and `Atlassian OAuth client secret`, then click `Connect Jira`.
- This is an experimental pure-frontend flow. The Jira client secret, access token, and refresh token are stored in `localStorage`.

## Manual verification

- Confirm `Connect Jira` redirects to Atlassian and returns to the local app.
- Confirm the Jira status line changes to `Connected ...` or `Connected as ...`.
- Confirm the default window is last Thursday 17:00 to this Thursday 17:00 in UTC+8.
- Confirm invalid initiative keys are ignored instead of blocking the run.
- Confirm initiative `browse/...` URLs are normalized into issue keys.
- Confirm `Meeting Script` re-fetches Jira before generating output.

## Usage

1. Start the app with `yarn dev`.
2. Enter your Jira site URL, OAuth client ID, and OAuth client secret.
3. Click `Connect Jira` and finish the Atlassian consent flow.
4. Enter initiative keys separated by spaces, commas, newlines, or pasted `browse/...` URLs.
5. Run Follow-up and use the assignee prompts to update Jira manually.
6. Run Meeting Script after Jira is updated.
