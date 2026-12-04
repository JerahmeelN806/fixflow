import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Action, Dialog, Notice } from "../../components/workspace-ui";
import { api } from "../../lib/api";
import { queryClient } from "../../lib/query-client";
import { errorMessage } from "../workspace/data";

export function SignOutDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await api("/api/v1/auth/logout", { method: "POST" });
      await queryClient.cancelQueries();
      queryClient.clear();
      navigate("/login", { replace: true });
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }
  return (
    <Dialog
      title="Sign out of FixFlow?"
      description="You’ll need to sign in again to access your workspace."
      onClose={onClose}
      busy={busy}
    >
      {error && <Notice>{error}</Notice>}
      <footer className="ui-dialog-actions">
        <Action
          tone="secondary"
          autoFocus
          onClick={(event) =>
            event.currentTarget.closest("dialog")?.requestClose()
          }
          disabled={busy}
        >
          Cancel
        </Action>
        <Action tone="danger" onClick={signOut} busy={busy}>
          {busy ? "Signing out…" : "Sign out"}
        </Action>
      </footer>
    </Dialog>
  );
}
