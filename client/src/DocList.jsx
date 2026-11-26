import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { Icon, timeAgo } from './ui.jsx';

function DocRows({ docs, empty, shared }) {
  if (!docs.length) return <div className="empty-state">{empty}</div>;
  return (
    <div className="table">
      <div className="table-head">
        <span>Name</span>
        <span>{shared ? 'Owner' : 'Access'}</span>
        <span>Last edited</span>
      </div>
      {docs.map((d) => (
        <a key={d.id} href={`#/doc/${d.id}`} className="table-row">
          <span className="name"><Icon name="doc" /> {d.title}</span>
          <span className="muted">
            {shared ? d.owner_name : d.share_count ? `Shared with ${d.share_count}` : 'Only you'}
          </span>
          <span className="muted">{timeAgo(d.updated_at)}</span>
        </a>
      ))}
    </div>
  );
}

export default function DocList() {
  const [lists, setLists] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    api('/documents').then(setLists).catch((e) => setError(e.message));
  }, []);

  async function createDoc() {
    setBusy(true);
    try {
      const doc = await api('/documents', { method: 'POST', body: { title: 'Untitled document' } });
      window.location.hash = `#/doc/${doc.id}`;
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  async function importFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    // Checked again on the server; this just gives faster feedback.
    if (!/\.(txt|md)$/i.test(file.name)) return setError('Only .txt and .md files can be imported.');
    if (file.size > 1_000_000) return setError('That file is larger than 1 MB.');
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const doc = await api('/documents/import', { method: 'POST', form });
      window.location.hash = `#/doc/${doc.id}`;
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="container">
      <div className="page-head">
        <div>
          <h1>Documents</h1>
          <p className="muted">Create a document or import a .txt / .md file (up to 1 MB).</p>
        </div>
        <div className="row">
          <button className="btn" onClick={() => fileRef.current?.click()} disabled={busy}>
            <Icon name="upload" /> Import file
          </button>
          <button className="btn primary" onClick={createDoc} disabled={busy}>
            <Icon name="plus" /> New document
          </button>
          <input ref={fileRef} type="file" accept=".txt,.md,text/plain,text/markdown" hidden onChange={importFile} />
        </div>
      </div>

      {error && <p className="alert">{error}</p>}

      {!lists ? (
        !error && <p className="muted">Loading…</p>
      ) : (
        <>
          <section>
            <h2>My documents <span className="count">{lists.owned.length}</span></h2>
            <DocRows docs={lists.owned} empty="No documents yet. Create one or import a file to get started." />
          </section>
          <section>
            <h2>Shared with me <span className="count">{lists.shared.length}</span></h2>
            <DocRows docs={lists.shared} shared empty="Documents other people share with you will appear here." />
          </section>
        </>
      )}
    </main>
  );
}
