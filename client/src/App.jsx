import { useEffect, useState } from 'react';
import { api, getUser, setUser } from './api.js';
import Login from './Login.jsx';
import DocList from './DocList.jsx';
import Editor from './Editor.jsx';

// Minimal hash routing: #/ = list, #/doc/:id = editor.
function useRoute() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const m = hash.match(/^#\/doc\/(\d+)/);
  return m ? { page: 'doc', id: Number(m[1]) } : { page: 'list' };
}

export default function App() {
  const [user, setUserState] = useState(getUser());
  const route = useRoute();

  // Drop a stale session if the stored user no longer exists (e.g. after a server reset).
  useEffect(() => {
    if (user) api('/me').catch(() => signOut());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function signIn(u) {
    setUser(u);
    setUserState(u);
    window.location.hash = '#/';
  }
  function signOut() {
    setUser(null);
    setUserState(null);
    window.location.hash = '#/';
  }

  if (!user) return <Login onSignIn={signIn} />;

  return (
    <div className="app">
      <header className="topbar">
        <a href="#/" className="brand">Ajaia Docs</a>
        <div className="who">
          Signed in as <strong>{user.name}</strong> ({user.email})
          <button className="link" onClick={signOut}>Switch user</button>
        </div>
      </header>
      <main>
        {route.page === 'doc' ? <Editor key={route.id} id={route.id} user={user} /> : <DocList user={user} />}
      </main>
    </div>
  );
}
