import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

type DialogProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

// The browser keeps focus inside a modal dialog and handles Escape for us.
export function Dialog({ title, onClose, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      aria-labelledby="dialog-title"
      className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg rounded-3xl bg-white p-6 shadow-xl"
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 id="dialog-title" className="text-2xl font-bold tracking-tight wrap-anywhere">
          {title}
        </h2>
        <button aria-label="Close" className="icon-button" onClick={onClose}>
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

type ConfirmProps = {
  title: string;
  message: string;
  onClose: () => void;
  onConfirm: () => void;
  pending: boolean;
  error: Error | null;
};

export function ConfirmDelete({ title, message, onClose, onConfirm, pending, error }: ConfirmProps) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="wrap-anywhere text-muted-foreground">{message}</p>
      {error && (
        <p className="feedback mt-3" role="alert">
          {error.message}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <button className="secondary" onClick={onClose}>
          Cancel
        </button>
        <button className="danger" onClick={onConfirm} disabled={pending}>
          {pending ? "Deleting…" : "Delete"}
        </button>
      </div>
    </Dialog>
  );
}
