# AI workflow note

## Tools used

- **Claude (Anthropic)** – my main AI assistant for this assignment. I used it to plan the scope, generate the first version of the backend, frontend, tests and documentation, and to iterate on the UI.
- **My local editor and terminal** – to run, review and test the project, and to push it to GitHub.

## How I split the work with AI

I made the product decisions and used AI to execute them quickly:

- **Scope:** I chose a narrow, testable slice — create/edit/save documents, rich-text basics, `.txt`/`.md` import, owner-based sharing with mocked users — and explicitly cut real-time editing, comments, version history and `.docx` import.
- **Stack:** I chose React + Node.js/Express because it is the stack I use at work (React, Node, MongoDB/PostgreSQL), so I can review and maintain every line. SQLite keeps setup free and simple for reviewers.

## Where AI materially sped up the work

- Turning the scope into a working Express API with server-side access checks and input validation.
- Wiring the TipTap editor, formatting toolbar and debounced autosave in React.
- Writing the automated tests for the sharing rules, validation and Markdown import.
- Drafting the README, architecture note and submission checklist.

## What I changed or rejected

- **Rejected the first UI.** The first version worked but looked generic (default blue buttons, plain lists). I asked for a more product-like design: slate text with green primary actions and purple accents, document "paper" layout, a toolbar with a text-style dropdown, a slide-in share panel with people and roles, a table-style document list with "last edited" times, a visible save status, and subtle motion that respects reduced-motion settings. I then pushed back on the share panel animation: it popped in and out abruptly, so it was reworked to slide open and closed smoothly while pushing the page aside. I also replaced the browser's native delete confirmation (which showed "localhost says…") with a centered in-app dialog.
- **Added product details in the same UI pass:** delete for owners (with confirmation), word count, collaborator count on my documents, clearer empty states and error messages.
- **Cleaned up the repository** so reviewers only see what matters: notes and screenshots moved into `docs/`, build output, `node_modules` and the local database excluded via `.gitignore`.
- **Caught a false failure in an AI-written test script.** An automated browser check reported sharing as broken; the check was clicking the "Share with" label instead of the Share button. The app was fine; the selector was fixed.

## How I verified correctness and quality

- **Automated tests (`npm test`):** 3 tests pass — private-by-default access, owner-only sharing and deleting, collaborator edit rights, owned vs shared lists, title/email validation, `.md` import and rejection of other file types.
- **End-to-end browser check:** Alice creates a document, sets a heading, bold text and a bulleted list, renames it and shares it with Bob; after a reload the formatting is intact; Bob sees it under "Shared with me" with the owner shown; Carol has no access. No console errors.
- **Manual run:** I installed and ran the project locally (`npm install`, `npm run build`, `npm start`) and clicked through the main flows before pushing to GitHub.
- **Deployed build:** I tested the same flows on the live URL after deploying to Render.

## Limits I am aware of

Mocked authentication, last-write-wins when two people edit at once, and an ephemeral database on the free hosting tier. These are documented in the README and architecture note with what I would do next.
