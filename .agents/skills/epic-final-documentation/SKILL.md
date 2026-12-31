---
name: epic-final-documentation
description: >-
  Plan, update, or review Podman Desktop user documentation for product
  changes using an epic, documentation issue, implementation PR, or release
  as the starting point.
---

# Document Podman Desktop changes

Use the user's request to establish the deliverable and target version.
For a planning request, investigate and return the plan before editing.

## Determine what users can do

- Start with the supplied issue, PR, or release. When an epic is supplied,
  check its sub-issues, timeline, and any linked documentation follow-up.
  Follow blockers, implementation PRs, and later fixes when they affect
  user behavior. Use existing drafts and their review comments when they
  are part of the task.
- Confirm the target branch or release and where the relevant PRs landed.
  A merge to the default branch can precede a release. Check release tags
  or notes when availability matters, and verify dependencies that change
  the prerequisites or steps.
- Verify the behavior for the target version using the implementation,
  UI, CLI help, or tests as appropriate. Capture only differences that
  change what readers can do, what they need, or what result to expect.

## Decide which docs need updating

- Search the maintained guides for the feature, its commands and UI
  labels, and descriptions of the previous behavior. Read the surrounding
  steps and linked pages for affected prerequisites and troubleshooting.
  If the guides already cover the verified behavior, report that outcome.
- Use published blog posts and release announcements as historical
  sources. Edit a published post or announcement only when the request
  explicitly calls for a correction there.
- Put the complete procedure where readers will look for it. Update
  related guides where the change affects their steps or expectations,
  and link to the complete procedure. Preserve stable links and local
  documentation conventions. A plan should name the affected sections,
  the evidence for the changes, and how to verify them.

## Write and check the procedure

- Read the draft from the user's entry point. Follow each applicable path
  in order, including conditional steps, optional skips, and recovery.
  Check where each action takes the reader, especially at a branch or
  screen transition. State when a version, platform, or permission
  changes the available path, and where the reader continues if a
  conditional screen is absent.
- For an upgrade or a changed prerequisite, walk through the path from
  the previous setup as well as a fresh install. If the feature removes
  the need for a workaround, verify how readers undo it and confirm that
  their existing setup still works.
- Give readers enough information to perform each action. Use exact
  control labels and paths, explain what a permission prompt asks them
  to do, and give runnable commands where a procedure calls for them.
  Verify the commands used in the affected steps, including commands
  retained from the existing docs. Explain meaningful side effects and
  how readers can tell the procedure worked. Include a screenshot when it helps readers locate
  or recognize a control or state, using the applicable version.
- Run the relevant formatting, lint, and docs build or preview checks.
  Check the rendered steps, links, and anchors. Walk through the changed
  workflow in the product when the required environment is available.
  Report the evidence, the checks that ran, and any steps verified only
  against the implementation.
