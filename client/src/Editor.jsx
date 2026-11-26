import { useCallback, useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { api } from './api.js';
import SharePanel from './SharePanel.jsx';

const AUTOSAVE_MS = 1200;

function Toolbar({ editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      h1: e.isActive('heading', { level: 1 }),
      h2: e.isActive('heading', { level: 2 }),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
    }),
  });
  const btn = (label, active, run, title) => (
    <button type="button" title={title} className={active ? 'on' : ''} onMouseDown={(e) => e.preventDefault()} onClick={run}>
      {label}
    </button>
  );
  const c = () => editor.chain().focus();
  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      {btn(<b>B</b>, s.bold, () => c().toggleBold().run(), 'Bold (Ctrl+B)')}
      {btn(<i>I</i>, s.italic, () => c().toggleItalic().run(), 'Italic (Ctrl+I)')}
      {btn(<u>U</u>, s.underline, () => c().toggleUnderline().run(), 'Underline (Ctrl+U)')}
      <span className="sep" />
      {btn('H1', s.h1, () => c().toggleHeading({ level: 1 }).run(), 'Heading 1')}
      {btn('H2', s.h2, () => c().toggleHeading({ level: 2 }).run(), 'Heading 2')}
      <span className="sep" />
      {btn('• List', s.bullet, () => c().toggleBulletList().run(), 'Bulleted list')}
      {btn('1. List', s.ordered, () => c().toggleOrderedList().run(), 'Numbered list')}
    </div>
  );
}

export default function Editor({ id }) {
  const [doc, setDoc] = useState(null);
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const timer = useRef(null);
  const pending = useRef(null);

  const save = useCallback(
    async (patch) => {
      setStatus('Saving…');
      try {
        const updated = await api(`/documents/${id}`, { method: 'PATCH', body: patch });
        setDoc(updated);
        setStatus('All changes saved');
      } catch (e) {
        setStatus('');
        setError(`Not saved: ${e.message}`);
      }
    },
    [id],
  );

  const editor = useEditor({
    extensions: [StarterKit],
    content: '',
    onUpdate: ({ editor: e }) => {
      setStatus('Unsaved changes');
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
    api(`/documents/${id}`)
      .then((d) => {
        setDoc(d);
        setTitle(d.title);
        editor?.commands.setContent(d.content || '', { emitUpdate: false });
      })
      .catch((e) => setError(e.message));
  }, [id, editor]);

  // Flush unsaved content when leaving the page or the document.
  useEffect(() => {
    const flush = () => {
      if (pending.current !== null) {
        clearTimeout(timer.current);
        save({ content: pending.current });
        pending.current = null;
      }
    };
    const warn = (e) => {
      if (pending.current !== null) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      flush();
    };
  }, [save]);

  async function renameIfChanged() {
    const t = title.trim();
    if (!doc || t === doc.title) return;
    if (!t) {
      setTitle(doc.title);
      return setError('Title cannot be empty.');
    }
    setError('');
    await save({ title: t });
  }

  if (error && !doc) return <p className="error">{error} <a href="#/">Back to documents</a></p>;
  if (!doc || !editor) return <p>Loading…</p>;

  return (
    <div className="editor-page">
      <div className="editor-main">
        <div className="title-row">
          <a href="#/" className="back">← Documents</a>
          <input
            className="title"
            value={title}
            maxLength={200}
            aria-label="Document title"
            onChange={(e) => setTitle(e.target.value)}
            onBlur={renameIfChanged}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
          <span className="status">{status}</span>
        </div>
        <div className="badge-row">
          {doc.isOwner ? <span className="badge own">Owned by you</span> : <span className="badge shared">Shared with you by {doc.owner.name}</span>}
        </div>
        {error && <p className="error">{error}</p>}
        <Toolbar editor={editor} />
        <EditorContent editor={editor} className="page" />
      </div>
      <SharePanel doc={doc} onChange={setDoc} />
    </div>
  );
}
