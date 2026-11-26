import { useCallback, useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { api } from './api.js';
import SharePanel from './SharePanel.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import { Avatar, Icon } from './ui.jsx';

const AUTOSAVE_MS = 1000;

function Toolbar({ editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      block: e.isActive('heading', { level: 1 }) ? 'h1' : e.isActive('heading', { level: 2 }) ? 'h2' : 'p',
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
    }),
  });
  const c = () => editor.chain().focus();
  const btn = (label, active, run, title) => (
    <button type="button" title={title} aria-label={title} aria-pressed={active} className={'tool' + (active ? ' on' : '')}
      onMouseDown={(e) => e.preventDefault()} onClick={run}>
      {label}
    </button>
  );

  function setBlock(v) {
    if (v === 'p') c().setParagraph().run();
    else c().setHeading({ level: v === 'h1' ? 1 : 2 }).run();
  }

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      <select className="block-select" value={s.block} onChange={(e) => setBlock(e.target.value)} aria-label="Text style">
        <option value="p">Normal text</option>
        <option value="h1">Heading 1</option>
        <option value="h2">Heading 2</option>
      </select>
      <span className="divider" />
      {btn(<b>B</b>, s.bold, () => c().toggleBold().run(), 'Bold (Ctrl+B)')}
      {btn(<i>I</i>, s.italic, () => c().toggleItalic().run(), 'Italic (Ctrl+I)')}
      {btn(<u>U</u>, s.underline, () => c().toggleUnderline().run(), 'Underline (Ctrl+U)')}
      <span className="divider" />
      {btn(<Icon name="list" />, s.bullet, () => c().toggleBulletList().run(), 'Bulleted list')}
      {btn(<Icon name="olist" />, s.ordered, () => c().toggleOrderedList().run(), 'Numbered list')}
    </div>
  );
}

export default function Editor({ id }) {
  const [doc, setDoc] = useState(null);
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('saved');
  const [error, setError] = useState('');
  const [showShare, setShowShare] = useState(false);
  const [words, setWords] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const timer = useRef(null);
  const pending = useRef(null);

  const save = useCallback(
    async (patch) => {
      setStatus('saving');
      try {
        const updated = await api(`/documents/${id}`, { method: 'PATCH', body: patch });
        setDoc(updated);
        setStatus('saved');
        setError('');
      } catch (e) {
        setStatus('error');
        setError(`Couldn't save: ${e.message}`);
      }
    },
    [id],
  );

  const countWords = (e) => setWords(e.getText().trim().split(/\s+/).filter(Boolean).length);

  const editor = useEditor({
    extensions: [StarterKit],
    content: '',
    editorProps: { attributes: { 'aria-label': 'Document body' } },
    onUpdate: ({ editor: e }) => {
      countWords(e);
      setStatus('unsaved');
      pending.current = e.getHTML();
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        const content = pending.current;
        pending.current = null;
        save({ content });
      }, AUTOSAVE_MS);
    },
  });

  useEffect(() => {
    if (!editor) return;
    api(`/documents/${id}`)
      .then((d) => {
        setDoc(d);
        setTitle(d.title);
        editor.commands.setContent(d.content || '', { emitUpdate: false });
        countWords(editor);
      })
      .catch((e) => setError(e.message));
  }, [id, editor]);

  // Save anything still pending when leaving the document; warn before closing the tab.
  useEffect(() => {
    const warn = (e) => {
      if (pending.current !== null) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      if (pending.current !== null) {
        clearTimeout(timer.current);
        save({ content: pending.current });
        pending.current = null;
      }
    };
  }, [save]);

  async function renameIfChanged() {
    const t = title.trim();
    if (!doc || t === doc.title) return;
    if (!t) {
      setTitle(doc.title);
      return setError('A document needs a title.');
    }
    await save({ title: t });
  }

  async function remove() {
    setDeleting(true);
    try {
      pending.current = null; // nothing left to save for a deleted document
      clearTimeout(timer.current);
      await api(`/documents/${doc.id}`, { method: 'DELETE' });
      window.location.hash = '#/';
    } catch (e) {
      setDeleting(false);
      setConfirmDelete(false);
      setError(e.message);
    }
  }

  if (error && !doc) {
    return (
      <main className="container">
        <p className="alert">{error}</p>
        <a href="#/" className="btn">Back to documents</a>
      </main>
    );
  }
  if (!doc || !editor) return <main className="container"><p className="muted">Loading…</p></main>;

  const statusText = { saved: 'Saved', saving: 'Saving…', unsaved: 'Editing…', error: 'Not saved' }[status];

  return (
    <div className={'editor-layout' + (showShare ? ' with-panel' : '')}>
      <div className="editor-col">
        <div className="doc-bar">
          <a href="#/" className="icon-btn" aria-label="Back to documents"><Icon name="back" size={18} /></a>
          <div className="doc-bar-title">
            <input
              className="title-input"
              value={title}
              maxLength={200}
              aria-label="Document title"
              onChange={(e) => setTitle(e.target.value)}
              onBlur={renameIfChanged}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
            <div className="doc-meta">
              <span className={'status ' + status}>{statusText}</span>
              <span>·</span>
              <span>{doc.isOwner ? 'Owned by you' : `Shared by ${doc.owner.name}`}</span>
            </div>
          </div>
          <div className="row">
            <div className="avatars">
              {[doc.owner, ...doc.collaborators].slice(0, 4).map((u) => <Avatar key={u.id} name={u.name} size={26} />)}
            </div>
            {doc.isOwner && (
              <button className="icon-btn" onClick={() => setConfirmDelete(true)} aria-label="Delete document" title="Delete document"><Icon name="trash" /></button>
            )}
            <button className={'btn primary' + (showShare ? ' active' : '')} aria-expanded={showShare} onClick={() => setShowShare((v) => !v)}>
              <Icon name="users" /> Share
            </button>
          </div>
        </div>

        <Toolbar editor={editor} />
        {error && <p className="alert slim">{error}</p>}

        <div className="canvas">
          <EditorContent editor={editor} className="paper" />
        </div>
        <div className="footer-meta">{words} {words === 1 ? 'word' : 'words'}</div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this document?"
        message={<>“{doc.title}” will be permanently deleted{doc.collaborators.length ? ' and removed for everyone it’s shared with' : ''}. This can’t be undone.</>}
        busy={deleting}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
      {/* Kept mounted so the panel can animate both open and closed; the grid column pushes the page aside. */}
      <div className="panel-wrap" aria-hidden={!showShare} inert={!showShare}>
        <SharePanel doc={doc} onChange={setDoc} onClose={() => setShowShare(false)} />
      </div>
    </div>
  );
}
