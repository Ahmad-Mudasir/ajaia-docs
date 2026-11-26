import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../db.js';
import { createApp } from '../app.js';

let server, base, ids;

before(async () => {
  const db = openDb(':memory:');
  ids = Object.fromEntries(db.prepare('SELECT email, id FROM users').all().map((u) => [u.email.split('@')[0], u.id]));
  server = createApp(db).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

const call = (user, method, url, body) =>
  fetch(base + url, {
    method,
    headers: { 'content-type': 'application/json', 'x-user-id': String(ids[user]) },
    body: body ? JSON.stringify(body) : undefined,
  });

test('sharing grants access only to the invited user, and only the owner can share', async () => {
  const created = await (await call('alice', 'POST', '/documents', { title: 'Plan', content: '<p><strong>Hi</strong></p>' })).json();

  // Bob cannot see Alice's private document.
  assert.equal((await call('bob', 'GET', `/documents/${created.id}`)).status, 404);

  // Bob cannot share a document he does not own.
  assert.equal((await call('bob', 'POST', `/documents/${created.id}/shares`, { email: 'carol@example.com' })).status, 404);

  // Alice shares with Bob.
  assert.equal((await call('alice', 'POST', `/documents/${created.id}/shares`, { email: 'bob@example.com' })).status, 201);

  // Bob can now open and edit it; formatting is preserved; it appears under "shared", not "owned".
  const opened = await (await call('bob', 'GET', `/documents/${created.id}`)).json();
  assert.equal(opened.isOwner, false);
  assert.equal(opened.content, '<p><strong>Hi</strong></p>');
  assert.equal((await call('bob', 'PATCH', `/documents/${created.id}`, { content: '<p>Edited</p>' })).status, 200);
  const lists = await (await call('bob', 'GET', '/documents')).json();
  assert.deepEqual(lists.shared.map((d) => d.id), [created.id]);
  assert.equal(lists.owned.length, 0);

  // A collaborator still cannot re-share or delete.
  assert.equal((await call('bob', 'POST', `/documents/${created.id}/shares`, { email: 'carol@example.com' })).status, 403);
  assert.equal((await call('bob', 'DELETE', `/documents/${created.id}`)).status, 403);

  // Carol still has no access.
  assert.equal((await call('carol', 'GET', `/documents/${created.id}`)).status, 404);
});

test('validation rejects empty titles and unknown share targets', async () => {
  assert.equal((await call('alice', 'POST', '/documents', { title: '   ' })).status, 400);
  const doc = await (await call('alice', 'POST', '/documents', {})).json();
  assert.equal(doc.title, 'Untitled document');
  assert.equal((await call('alice', 'POST', `/documents/${doc.id}/shares`, { email: 'nobody@example.com' })).status, 404);
  assert.equal((await fetch(base + '/documents')).status, 401);
});

test('importing a .md file creates a formatted document; other types are rejected', async () => {
  const form = new FormData();
  form.append('file', new Blob(['# Title\n\n- one\n- **two**']), 'notes.md');
  const res = await fetch(base + '/documents/import', { method: 'POST', headers: { 'x-user-id': String(ids.alice) }, body: form });
  assert.equal(res.status, 201);
  const doc = await res.json();
  assert.equal(doc.title, 'notes');
  assert.match(doc.content, /<h1>Title<\/h1>/);
  assert.match(doc.content, /<li><strong>two<\/strong><\/li>/);

  const bad = new FormData();
  bad.append('file', new Blob(['x']), 'image.png');
  const r2 = await fetch(base + '/documents/import', { method: 'POST', headers: { 'x-user-id': String(ids.alice) }, body: bad });
  assert.equal(r2.status, 415);
});
