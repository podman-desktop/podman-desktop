---
name: epic-final-documentation
description: >-
  Verify and finalize user-facing documentation for an epic
  or its documentation follow-up.
  Use when you need to trace related issues and implementation PRs,
  check what shipped,
  and plan or make the resulting documentation updates.
---

# Finalize an epic's documentation

Use the epic to reconstruct the customer-facing changes
and the documentation issue to define the deliverable.
When the user asks for a plan first,
do the read-only investigation and stop after presenting the plan.

## Find the work that matters

- Read the epic, the named documentation issue, and relevant comments.
  If only the epic is given,
  look for a linked documentation issue or draft docs PR
  before inferring the scope from the epic.
- Follow child issues, blockers, closing PRs,
  and cross-references that affect user behavior.
  On GitHub, check the epic's sub-issues and timeline as well as its body.
  Search for an existing docs PR by the issue number or feature name
  if the links are incomplete.
- Confirm which PRs merged and into which branches.
  Check follow-ups
  for changes to the behavior or fix described in the original PR.
  Trace changes in a dependency
  when it determines a prerequisite or what users can do.

## Verify the behavior and the existing docs

- Identify the product repository, documentation repository,
  and target branch or release.
  The current checkout may belong to a related project,
  and a feature merged to the default branch may still be unreleased.
  Use the current implementation for the target version,
  including UI strings, CLI help, manifests, and tests as relevant.
  Use release tags or notes when publication depends on a version.
- Walk through the paths users will actually take.
  Check the exact entry points, labels, and commands,
  when an option appears, who can use it, any upgrade or migration steps,
  and how users can tell it worked.
  Include older versions or skipped setup when they change the instructions.
  Resolve differences between issue acceptance criteria
  and shipped behavior before writing.
- Search the target docs for feature names, commands, UI labels,
  and phrases that describe the previous behavior.
  Read the surrounding procedures and follow existing links
  to find inconsistent prerequisites, how-to steps, and troubleshooting advice.
  Check whether a release note or draft already covers part of the workflow.
- For a large epic, keep a brief mapping of user-facing changes
  to their evidence, affected pages, and unresolved questions.
  Skip implementation details
  that do not affect the reader's actions or expectations.

## Plan or update the docs

- In a plan, name the pages or sections, the concrete changes for each,
  the issue or PR evidence supporting them, and how you will verify them.
  Call out material gaps such as an unreleased dependency
  or a workflow that needs a particular test environment.
- When editing, follow the target repository's contributor guidance
  and preserve existing terminology and stable links.
  Put the complete procedure where readers are most likely to look for it.
  Point related pages to it and correct any outdated claims in context.

## Validate and report

- Run the repository's relevant formatting, lint,
  and docs build or preview checks.
  Verify the changed links and anchors.
  When a suitable environment is available,
  walk through the affected paths using the documented steps
  and confirm the expected result.
- Summarize the docs covered,
  link to the evidence for decisions readers may need to review,
  and state which checks ran and which parts remain unverified or pending.
