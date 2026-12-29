import React, { useLayoutEffect, useRef } from 'react';
import { useEditor } from '../state/EditorContext';
import { Button } from './ui';

/** The sheet that slides over the page. A native modal dialog, so focus stays inside and Escape closes it. */
export function SidePanel({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  const { setPanel } = useEditor();
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  // The same sheet can move on to other content, like from "Add a car" to the new car.
  const shown = useRef(id);
  useLayoutEffect(() => {
    if (shown.current === id) return;
    shown.current = id;
    ref.current!.scrollTop = 0;
    ref.current!.focus();
  }, [id]);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label={label}
      className="panel"
      onCancel={(e) => {
        e.preventDefault();
        setPanel(null);
      }}
      onClose={(e) => {
        if (!e.currentTarget.open) setPanel(null);
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setPanel(null);
      }}
    >
      <div className="panel-sheet">{children}</div>
    </dialog>
  );
}

export function PanelHead({ title, over, children }: { title: string; over?: string; children?: React.ReactNode }) {
  const { setPanel } = useEditor();
  return (
    <div className="panel-head">
      <Button onClick={() => setPanel(null)}>Done</Button>
      <h2>{over && <small>{over} </small>}{title}</h2>
      {children && <div className="panel-sub">{children}</div>}
    </div>
  );
}
