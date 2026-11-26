# Submission – Mudasir Ahmad, AI-Native Full Stack Developer Assignment

- **Live product URL:** https://ajaia-docs-00is.onrender.com
- **Walkthrough video:** https://www.loom.com/share/66159f6ef03f47a4a73bac2f44373af0 (also in `VIDEO_LINK.txt`)
- **Demo accounts:** alice@example.com, bob@example.com, carol@example.com (no password; pick on the sign-in screen)

## Included in this folder

| Item | Path |
|---|---|
| Source code (server + client) | `server/`, `client/`, `package.json` |
| Setup and run instructions | `README.md` |
| Architecture note | `docs/ARCHITECTURE.md` |
| AI workflow note | `docs/AI_WORKFLOW.md` |
| Automated tests | `server/test/access.test.js` (`npm test`) |
| Deployment config | `render.yaml` |
| Walkthrough video link | `VIDEO_LINK.txt` |
| Screenshots | `docs/screenshots/` |

## Status

**Working end to end:** sign-in with demo users, create/rename/edit/autosave/reopen documents, rich text (bold, italic, underline, H1/H2, bulleted and numbered lists), `.txt`/`.md` upload into a new document, sharing by email with owner vs shared views, server-side access rules, validation and error messages, automated tests.

**Incomplete / intentionally left out:** real-time co-editing, comments, version history, export, viewer-only role, `.docx` import, real authentication. Hosted data resets on free-tier restarts (see README).

**Next 2–4 hours:** real auth and sessions, viewer/editor roles, version history, Postgres for durable hosted data.
