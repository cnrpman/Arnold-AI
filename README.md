# Sahara Weekly Review

## Manual verification

- Validate Jira connection from the browser before relying on the app.
- Confirm the default window is last Thursday 17:00 to this Thursday 17:00 in UTC+8.
- Confirm invalid initiative keys are ignored instead of blocking the run.
- Confirm `Meeting Script` re-fetches Jira before generating output.

## Usage

1. Start the app with `yarn dev`.
2. Validate Jira connectivity in the browser.
3. Enter initiative keys separated by spaces, commas, or newlines.
4. Run Follow-up and use the assignee prompts to update Jira manually.
5. Run Meeting Script after Jira is updated.
