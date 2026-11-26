import { useState } from 'react';
import { api } from './api.js';
import { Avatar } from './ui.jsx';

const DEMO = [
  { email: 'alice@example.com', name: 'Alice' },
  { email: 'bob@example.com', name: 'Bob' },
  { email: 'carol@example.com', name: 'Carol' },
];

export default function Login({ onSignIn }) {
  const [error, setError] = useState('');

  async function signIn(email) {
    setError('');
    try {
      onSignIn(await api('/login', { method: 'POST', body: { email } }));
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="login">
      <div className="login-card">
        <div className="brand"><span className="brand-mark">D</span> Docs</div>
        <h1>Sign in</h1>
        <p className="muted">Demo environment — choose an account. No password needed.</p>
        <ul className="account-list">
          {DEMO.map((u) => (
            <li key={u.email}>
              <button onClick={() => signIn(u.email)}>
                <Avatar name={u.name} size={32} />
                <span className="account-text">
                  <strong>{u.name}</strong>
                  <span>{u.email}</span>
                </span>
                <span className="chev">→</span>
              </button>
            </li>
          ))}
        </ul>
        {error && <p className="error">{error}</p>}
        <p className="muted small">To try sharing: create a document as Alice, share it with bob@example.com, then switch to Bob.</p>
      </div>
    </div>
  );
}
