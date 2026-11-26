import { useState } from 'react';
import { api } from './api.js';

export default function SharePanel({ doc, onChange }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function share(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      onChange(await api(`/documents/${doc.id}/shares`, { method: 'POST', body: { email } }));
      setEmail('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(userId) {
    setError('');
    try {
      onChange(await api(`/documents/${doc.id}/shares/${userId}`, { method: 'DELETE' }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <aside className="share-panel">
      <h3>Sharing</h3>
      <p className="meta">Owner: {doc.owner.name} ({doc.owner.email})</p>
      <h4>People with access</h4>
      {doc.collaborators.length ? (
        <ul>
          {doc.collaborators.map((u) => (
            <li key={u.id}>
              {u.name} <span className="meta">{u.email}</span>
              {doc.isOwner && (
                <button className="link" onClick={() => remove(u.id)}>Remove</button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="meta">Only the owner.</p>
      )}
      {doc.isOwner ? (
        <form onSubmit={share}>
          <label htmlFor="share-email">Share with (can edit)</label>
          <input id="share-email" type="email" required placeholder="bob@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="primary" disabled={busy}>Share</button>
        </form>
      ) : (
        <p className="meta">Only the owner can change sharing.</p>
      )}
      {error && <p className="error">{error}</p>}
      <p className="hint">Demo users: alice@, bob@, carol@example.com</p>
    </aside>
  );
}
