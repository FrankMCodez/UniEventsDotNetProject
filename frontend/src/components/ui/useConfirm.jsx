import { useCallback, useState } from "react";
import Dialog from "./Dialog";

// Replaces window.confirm(). Usage:
//   const [confirmDialog, confirm] = useConfirm();
//   if (!(await confirm({ title: "Cancel event?", message: "Students will be told.", confirmLabel: "Cancel event", tone: "danger" }))) return;
//   ...and put {confirmDialog} somewhere in the JSX.
export default function useConfirm() {
  const [request, setRequest] = useState(null);

  const confirm = useCallback((options) => new Promise((resolve) => setRequest({ ...options, resolve })), []);

  function close(answer) {
    request?.resolve(answer);
    setRequest(null);
  }

  const dialog = (
    <Dialog
      open={Boolean(request)}
      title={request?.title ?? "Are you sure?"}
      tone={request?.tone}
      onClose={() => close(false)}
      actions={
        <>
          <button type="button" className="secondary" onClick={() => close(false)}>
            {request?.cancelLabel ?? "Go back"}
          </button>
          <button type="button" className={request?.tone === "danger" ? "danger" : undefined} onClick={() => close(true)}>
            {request?.confirmLabel ?? "Confirm"}
          </button>
        </>
      }
    >
      {request?.message && <p>{request.message}</p>}
    </Dialog>
  );

  return [dialog, confirm];
}
