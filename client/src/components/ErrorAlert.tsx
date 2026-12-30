import { CircleAlert } from "lucide-react";
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type Props = {
  message: string;
  onRetry?: () => void;
};

// Failed requests can be retried. Form errors only need a message.
export function ErrorAlert({ message, onRetry }: Props) {
  return (
    <Alert variant="destructive" className="border-red-200 bg-red-50 text-red-800">
      <CircleAlert />
      <AlertDescription className="wrap-anywhere">{message}</AlertDescription>
      {onRetry && (
        <AlertAction>
          <Button type="button" variant="link" size="xs" onClick={onRetry}>
            Retry
          </Button>
        </AlertAction>
      )}
    </Alert>
  );
}
