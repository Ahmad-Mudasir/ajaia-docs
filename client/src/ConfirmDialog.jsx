import { useEffect, useRef } from 'react';
import { Icon } from './ui.jsx';

// Centered confirmation dialog. Esc or clicking the backdrop cancels; focus starts on Cancel.
export default function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', busy, onConfirm, onCancel }) {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  return (
    <div className={'modal-backdrop' + (open ? ' open' : '')} onMouseDown={() => !busy && onCancel()} aria-hidden={!open} inert={!open}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-msg" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-icon"><Icon name="trash" size={20} /></div>
        <h2 id="confirm-title">{title}</h2>
        <p id="confirm-msg" className="muted">{message}</p>
        <div className="modal-actions">
          <button ref={cancelRef} className="btn" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="btn danger" onClick={onConfirm} disabled={busy}>{busy ? 'Deleting…' : confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
