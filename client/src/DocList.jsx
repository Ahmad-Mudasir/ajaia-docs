import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';

function DocTable({ docs, emptyText, showOwner }) {
  if (!docs.length) return <p className="empty">{emptyText}</p>;
  return (
    <ul className="doc-list">
      {docs.map((d) => (
        <li key={d.id}>
          <a href={`#/doc/${d.id}`}>{d.title}</a>
          <span className="meta">
            {showOwner && <>Owner: {d.owner_name} · </>}
            Updated {new Date(d.updated_at + 'Z').toLocaleString()}
          </span>
        </li>
      ))}
    </ul>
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
    if (!/\.(txt|md)$/i.test(file.name)) return setError('Only .txt and .md files are supported.');
    if (file.size > 1_000_000) return setError('File is too large (max 1 MB).');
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
    <div className="list-page">
      <div className="actions">
        <button className="primary" onClick={createDoc} disabled={busy}>+ New document</button>
        <button onClick={() => fileRef.current?.click()} disabled={busy}>Upload .txt / .md</button>
        <input ref={fileRef} type="file" accept=".txt,.md" hidden onChange={importFile} />
        <span className="hint">Uploads become new editable documents (max 1 MB).</span>
      </div>
      {error && <p className="error">{error}</p>}
      {!lists ? (
        !error && <p>Loading…</p>
      ) : (
        <>
          <h2>My documents</h2>
          <DocTable docs={lists.owned} emptyText="You don't own any documents yet." />
          <h2>Shared with me</h2>
          <DocTable docs={lists.shared} emptyText="Nothing has been shared with you yet." showOwner />
        </>
      )}
    </div>
  );
}
