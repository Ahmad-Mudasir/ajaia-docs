import { useState } from 'react';
import { api } from './api.js';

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
      <h1>Ajaia Docs</h1>
      <p>A lightweight collaborative document editor. Pick a demo account (mocked sign-in, no password).</p>
      <div className="login-users">
        {DEMO.map((u) => (
          <button key={u.email} onClick={() => signIn(u.email)}>
            <strong>{u.name}</strong>
            <span>{u.email}</span>
          </button>
        ))}
      </div>
      <p className="hint">Tip: create a document as Alice, share it with bob@example.com, then switch to Bob.</p>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
