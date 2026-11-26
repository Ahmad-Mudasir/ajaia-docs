import { useState } from 'react';
import { api } from './api.js';
import { Avatar, Icon } from './ui.jsx';

export default function SharePanel({ doc, onChange, onClose }) {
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
    <aside className="share-panel" aria-label="Sharing">
      <div className="panel-head">
        <h3>Share “{doc.title}”</h3>
        <button className="icon-btn" onClick={onClose} aria-label="Close sharing"><Icon name="close" /></button>
      </div>

      {doc.isOwner ? (
        <form onSubmit={share} className="share-form">
          <input type="email" required placeholder="Add people by email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email to share with" />
          <button className="btn primary" disabled={busy}>Share</button>
        </form>
      ) : (
        <p className="muted small">Only the owner can change who has access.</p>
      )}
      {error && <p className="error small">{error}</p>}

      <h4>People with access</h4>
      <ul className="people">
        <li>
          <Avatar name={doc.owner.name} />
          <span className="account-text"><strong>{doc.owner.name}</strong><span>{doc.owner.email}</span></span>
          <span className="role">Owner</span>
        </li>
        {doc.collaborators.map((u) => (
          <li key={u.id}>
            <Avatar name={u.name} />
            <span className="account-text"><strong>{u.name}</strong><span>{u.email}</span></span>
            {doc.isOwner ? (
              <button className="btn ghost sm" onClick={() => remove(u.id)}>Remove</button>
            ) : (
              <span className="role">Editor</span>
            )}
          </li>
        ))}
      </ul>
      <p className="muted small">Demo accounts: alice@, bob@ and carol@example.com</p>
    </aside>
  );
}
