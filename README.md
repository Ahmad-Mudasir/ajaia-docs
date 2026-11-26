# Ajaia Docs – lightweight collaborative document editor

A small full-stack document editor inspired by Google Docs: create, rename, edit (rich text), save/reopen, import `.txt`/`.md` files, and share documents with other users.

**Live demo:** https://ajaia-docs-00is.onrender.com  
**Walkthrough video:** https://www.loom.com/share/66159f6ef03f47a4a73bac2f44373af0

> Hosted on Render's free tier: the first request after a period of inactivity can take about 50 seconds while the server wakes up.

## Demo accounts (mocked sign-in, no password)

| User  | Email               |
|-------|---------------------|
| Alice | alice@example.com   |
| Bob   | bob@example.com     |
| Carol | carol@example.com   |

**Try the sharing flow:** sign in as Alice → *New document* → type and format some text → in the *Sharing* panel enter `bob@example.com` → *Switch user* → sign in as Bob → the document is listed under *Shared with me* and opens with a "Shared with you by Alice" badge. Carol cannot see it.

## Features

- **Documents:** create, rename (click the title), edit, autosave (~1 s after typing stops) with a visible save status, reopen after refresh, delete (owner only).
- **Rich text (TipTap):** bold, italic, underline, Normal / Heading 1 / Heading 2, bulleted and numbered lists, word count. Content is stored as HTML, so formatting survives reloads.
- **File upload:** upload a `.txt` or `.md` file (max 1 MB) on the documents page → it becomes a new editable document. Markdown headings, lists and emphasis are converted; plain-text paragraphs are kept. Other file types are rejected with a clear message.
- **Sharing:** every document has one owner. The owner can grant edit access by email and remove it. The list page separates *My documents* from *Shared with me*. Collaborators can edit but cannot re-share or delete.
- **Validation and errors:** empty/too-long titles, unknown share emails, unsupported or too-large files, oversize documents and unauthorised access all return clear errors shown in the UI.

## Tech stack

- Frontend: React 19 + Vite, TipTap 3 editor
- Backend: Node.js (>= 22.13) + Express 5
- Storage: SQLite through Node's built-in `node:sqlite` (file at `data/app.db`, no native build step)
- Upload parsing: multer (memory) + marked (Markdown → HTML)
- Tests: Node's built-in test runner (`node --test`)

## Run locally

Requires Node.js 22.13 or newer.

```bash
npm install          # server dependencies
npm run build        # installs and builds the React client into client/dist
npm start            # http://localhost:3000
```

For development with hot reload, use two terminals:

```bash
npm run dev:server   # API on :3000 (restarts on change)
npm run dev:client   # Vite on :5173, proxies /api to :3000
```

The database file is created automatically at `data/app.db` and the three demo users are seeded on startup. Delete the `data/` folder to reset.

## Tests

```bash
npm test
```

Covers the sharing/access rules (private by default, owner-only sharing, collaborator edit rights, owned vs shared lists), input validation, and `.md` import.

## Deploy (Render, free)

The repo includes `render.yaml`. On Render: *New → Blueprint* (or *Web Service*) → connect the GitHub repo. Build command `npm install && npm run build`, start command `npm start`.

Note: Render's free tier uses an ephemeral disk, so the SQLite data resets when the service restarts or redeploys. Demo users are re-seeded automatically. For durable data, attach a persistent disk or switch to Postgres (see ARCHITECTURE.md).

## Known limitations

- Mocked authentication (user id sent in a header) – not secure, by design for this scope.
- No real-time co-editing: if two people edit the same document at once, the last save wins.
- Only `.txt` and `.md` import (no `.docx`).
- Single permission level for collaborators (edit).

## Project structure

```
server/          Express API, SQLite access, tests
client/          React + Vite front end (TipTap editor)
docs/            Architecture note, AI workflow note, screenshots
render.yaml      Render deployment config
SUBMISSION.md    What is included in the submission
VIDEO_LINK.txt   Walkthrough video link
```
