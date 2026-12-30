import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ErrorAlert } from "./ErrorAlert";

type ConfirmProps = {
  title: string;
  message: string;
  onClose: () => void;
  onConfirm: () => void;
  pending: boolean;
  error: Error | null;
};

export function ConfirmDelete({ title, message, onClose, onConfirm, pending, error }: ConfirmProps) {
  // Keep the confirmation open if deletion fails so the user can retry.
  function handleOpenChange(open: boolean) {
    if (!open && !pending) onClose();
  }

  return (
    <AlertDialog open onOpenChange={handleOpenChange}>
      <AlertDialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl font-bold">{title}</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">{message}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && <ErrorAlert message={error.message} />}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm} disabled={pending}>
            {pending ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
