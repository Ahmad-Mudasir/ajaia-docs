# AI workflow note

> DRAFT – Mudasir: edit every line so it is true for you before submitting. Replace the [brackets].

## Tools used

- **Claude (Anthropic)** – used as my coding assistant through the whole build: planning the scope, generating the first version of the backend, frontend, tests and docs, and debugging.
- [Any other tool you used, e.g. VS Code]

## Where AI materially sped things up

- Turning my scope decisions into a working Express + SQLite API with access checks and validation.
- Wiring the TipTap editor, toolbar and autosave in React, and a second pass on the UI (layout, typography, share panel) after my review.
- Writing the automated tests for the sharing rules and the README/architecture docs.

## What I changed or rejected

- [Write what you changed after reviewing the AI output. Examples you can use only if you actually did them: changed the share/visibility rules, adjusted the UI text, changed the file-size limits, removed a feature to keep scope tight.]
- While testing, an automated UI check clicked the "Share with" label instead of the Share button and reported sharing as broken; the bug was in the test, not the app, and the selector was fixed.
- Chose not to accept a larger scope (real-time editing, .docx import) and kept the cuts documented instead.

## How I verified correctness and quality

- Ran `npm test`: 3 automated tests for access rules, validation and Markdown import all pass.
- Ran an end-to-end browser check: Alice creates a document, formats it (H1, bold, list), renames it, shares it with Bob; after a reload the formatting is preserved; Bob sees it under "Shared with me"; Carol cannot access it.
- [Describe your own manual testing on the deployed URL: which flows you clicked through, any issues you found and fixed.]
