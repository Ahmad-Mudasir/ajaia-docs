# Architecture note

## What I built and why

The brief asks for a believable slice of a collaborative editor in a few hours. I prioritised the flows a reviewer will actually test end to end — create → format → save → reopen → share → open as another user — and kept every part simple enough to finish properly.

## Shape of the system

```
React (Vite) + TipTap  ──fetch /api──▶  Express 5  ──▶  SQLite (node:sqlite)
        │                                  │
   hash routing,                   auth middleware (mocked),
   autosave, share panel           access checks, validation, upload parsing
```

One Node process serves both the API and the built React app, so deployment is a single free web service with no CORS setup.

### Data model

- `users(id, email, name)` – three seeded demo accounts.
- `documents(id, owner_id, title, content, created_at, updated_at)` – `content` is the editor's HTML.
- `shares(document_id, user_id)` – one row per person a document is shared with.

### Access rules (enforced on the server)

- A document is visible only to its owner and the users in `shares`. Anyone else gets **404**, so document ids are not leaked.
- Owner and collaborators can read and edit (title and content).
- Only the owner can share, unshare or delete (**403** for collaborators).

These rules are covered by the automated tests in `server/test/access.test.js`.

## Key decisions and trade-offs

| Decision | Why | Trade-off |
|---|---|---|
| TipTap (ProseMirror) for editing | Mature rich-text editing with keyboard shortcuts and a clean HTML output | Larger client bundle |
| Store content as HTML | Simple, preserves formatting, loads straight back into the editor; the editor's schema drops unknown tags on load | Not ideal for diffing or real-time merging (a JSON doc or CRDT would be better later) |
| SQLite via built-in `node:sqlite` | Zero setup, no native compile step on the host | Ephemeral on free hosting; one writer |
| Mocked auth with seeded users | Lets reviewers test sharing in seconds | Not secure; a real product needs sessions/OAuth |
| Autosave with a short debounce + flush on leave | Feels like a modern doc editor; fewer lost edits | Last-write-wins if two people edit at once |
| Import `.txt` / `.md` only | Covers the common "turn notes into a doc" case with reliable parsing | No `.docx` |

## Deliberately left out

Real-time co-editing and presence, comments/suggestions, version history, export, role levels (viewer/commenter), `.docx` import, and real authentication. Each is a meaningful feature on its own; doing any of them half-way would have weakened the core flows.

## What I would build next (2–4 hours)

1. Real sign-in (email magic link or OAuth) and HTTP-only session cookies.
2. Viewer vs editor roles on shares.
3. Version history (store snapshots on save) and restore.
4. Move to Postgres for durable hosted data; then real-time editing with Yjs + TipTap Collaboration.
