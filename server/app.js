import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { marked } from 'marked';

const MAX_TITLE = 200;
const MAX_CONTENT = 1_000_000; // ~1 MB of HTML per document
const IMPORT_TYPES = ['.txt', '.md'];

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// Plain text -> paragraphs, so line breaks survive the round trip into the editor.
export function textToHtml(text) {
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\r?\n/g, '<br>')}</p>`)
    .join('');
}

function cleanTitle(raw) {
  if (raw === undefined) return undefined;
  if (typeof raw !== 'string') throw new HttpError(400, 'Title must be text');
  const t = raw.trim();
  if (!t) throw new HttpError(400, 'Title cannot be empty');
  if (t.length > MAX_TITLE) throw new HttpError(400, `Title must be at most ${MAX_TITLE} characters`);
  return t;
}

function cleanContent(raw) {
  if (raw === undefined) return undefined;
  if (typeof raw !== 'string') throw new HttpError(400, 'Content must be HTML text');
  if (raw.length > MAX_CONTENT) throw new HttpError(413, 'Document is too large (max ~1 MB)');
  return raw;
}

export function createApp(db, { clientDir } = {}) {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  const q = {
    userById: db.prepare('SELECT id, email, name FROM users WHERE id = ?'),
    userByEmail: db.prepare('SELECT id, email, name FROM users WHERE email = ?'),
    allUsers: db.prepare('SELECT id, email, name FROM users ORDER BY name'),
    doc: db.prepare('SELECT * FROM documents WHERE id = ?'),
    share: db.prepare('SELECT 1 FROM shares WHERE document_id = ? AND user_id = ?'),
    owned: db.prepare(`SELECT d.id, d.title, d.updated_at, u.name AS owner_name,
                         (SELECT COUNT(*) FROM shares s WHERE s.document_id = d.id) AS share_count
                       FROM documents d JOIN users u ON u.id = d.owner_id
                       WHERE d.owner_id = ? ORDER BY d.updated_at DESC`),
    shared: db.prepare(`SELECT d.id, d.title, d.updated_at, u.name AS owner_name
                        FROM shares s JOIN documents d ON d.id = s.document_id
                        JOIN users u ON u.id = d.owner_id
                        WHERE s.user_id = ? ORDER BY d.updated_at DESC`),
    collaborators: db.prepare(`SELECT u.id, u.email, u.name FROM shares s JOIN users u ON u.id = s.user_id
                               WHERE s.document_id = ? ORDER BY u.name`),
    insertDoc: db.prepare('INSERT INTO documents (owner_id, title, content) VALUES (?, ?, ?)'),
    insertShare: db.prepare('INSERT OR IGNORE INTO shares (document_id, user_id) VALUES (?, ?)'),
    deleteShare: db.prepare('DELETE FROM shares WHERE document_id = ? AND user_id = ?'),
    deleteDoc: db.prepare('DELETE FROM documents WHERE id = ?'),
  };

  // --- Mocked auth: the client sends the seeded user's id in a header. ---
  function auth(req, _res, next) {
    const id = Number(req.get('x-user-id'));
    const user = Number.isInteger(id) ? q.userById.get(id) : undefined;
    if (!user) return next(new HttpError(401, 'Please sign in'));
    req.user = user;
    next();
  }

  // Returns the document if the user may access it. Non-members get 404 so ids are not leaked.
  function loadDoc(req) {
    const id = Number(req.params.id);
    const doc = Number.isInteger(id) ? q.doc.get(id) : undefined;
    if (!doc) throw new HttpError(404, 'Document not found');
    const isOwner = doc.owner_id === req.user.id;
    if (!isOwner && !q.share.get(doc.id, req.user.id)) throw new HttpError(404, 'Document not found');
    return { doc, isOwner };
  }

  function docResponse(doc, isOwner) {
    return {
      id: doc.id,
      title: doc.title,
      content: doc.content,
      updatedAt: doc.updated_at,
      isOwner,
      owner: q.userById.get(doc.owner_id),
      collaborators: q.collaborators.all(doc.id),
    };
  }

  app.post('/api/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const user = q.userByEmail.get(email);
    if (!user) throw new HttpError(401, 'Unknown user. Use one of the demo accounts.');
    res.json(user);
  });

  app.get('/api/users', auth, (_req, res) => res.json(q.allUsers.all()));
  app.get('/api/me', auth, (req, res) => res.json(req.user));

  app.get('/api/documents', auth, (req, res) => {
    res.json({ owned: q.owned.all(req.user.id), shared: q.shared.all(req.user.id) });
  });

  app.post('/api/documents', auth, (req, res) => {
    const title = cleanTitle(req.body?.title ?? 'Untitled document');
    const content = cleanContent(req.body?.content ?? '') ?? '';
    const { lastInsertRowid } = q.insertDoc.run(req.user.id, title, content);
    res.status(201).json(docResponse(q.doc.get(lastInsertRowid), true));
  });

  app.get('/api/documents/:id', auth, (req, res) => {
    const { doc, isOwner } = loadDoc(req);
    res.json(docResponse(doc, isOwner));
  });

  // Owners and collaborators can edit title and content.
  app.patch('/api/documents/:id', auth, (req, res) => {
    const { doc, isOwner } = loadDoc(req);
    const title = cleanTitle(req.body?.title);
    const content = cleanContent(req.body?.content);
    if (title === undefined && content === undefined) throw new HttpError(400, 'Nothing to update');
    db.prepare(`UPDATE documents SET title = ?, content = ?, updated_at = datetime('now') WHERE id = ?`)
      .run(title ?? doc.title, content ?? doc.content, doc.id);
    res.json(docResponse(q.doc.get(doc.id), isOwner));
  });

  app.delete('/api/documents/:id', auth, (req, res) => {
    const { doc, isOwner } = loadDoc(req);
    if (!isOwner) throw new HttpError(403, 'Only the owner can delete this document');
    q.deleteDoc.run(doc.id);
    res.status(204).end();
  });

  // Only the owner can share or unshare.
  app.post('/api/documents/:id/shares', auth, (req, res) => {
    const { doc, isOwner } = loadDoc(req);
    if (!isOwner) throw new HttpError(403, 'Only the owner can share this document');
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) throw new HttpError(400, 'Enter an email address');
    const target = q.userByEmail.get(email);
    if (!target) throw new HttpError(404, `No user with email ${email}`);
    if (target.id === req.user.id) throw new HttpError(400, 'You already own this document');
    q.insertShare.run(doc.id, target.id);
    res.status(201).json(docResponse(doc, true));
  });

  app.delete('/api/documents/:id/shares/:userId', auth, (req, res) => {
    const { doc, isOwner } = loadDoc(req);
    if (!isOwner) throw new HttpError(403, 'Only the owner can change sharing');
    q.deleteShare.run(doc.id, Number(req.params.userId));
    res.json(docResponse(doc, true));
  });

  // File import: .txt or .md becomes a new editable document.
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 1_000_000 } });
  app.post('/api/documents/import', auth, upload.single('file'), (req, res) => {
    if (!req.file) throw new HttpError(400, 'Choose a file to upload');
    const ext = path.extname(req.file.originalname).toLowerCase();
    if (!IMPORT_TYPES.includes(ext)) throw new HttpError(415, 'Only .txt and .md files are supported');
    const text = req.file.buffer.toString('utf8');
    const html = ext === '.md' ? marked.parse(text, { async: false }) : textToHtml(text);
    const title = cleanTitle(path.basename(req.file.originalname, ext).slice(0, MAX_TITLE) || 'Imported document');
    const { lastInsertRowid } = q.insertDoc.run(req.user.id, title, cleanContent(html));
    res.status(201).json(docResponse(q.doc.get(lastInsertRowid), true));
  });

  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found')));

  // Serve the built React app in production.
  if (clientDir && fs.existsSync(clientDir)) {
    app.use(express.static(clientDir));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(clientDir, 'index.html')));
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 1 MB)' : err.message;
      return res.status(400).json({ error: msg });
    }
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large' });
    const status = err.status || 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Something went wrong' : err.message });
  });

  return app;
}
