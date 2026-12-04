import { useCallback, useState } from "react";
import Dialog from "./Dialog";
import Field from "./Field";

// Replaces window.prompt() with an accessible dialog that has a real label (G1/G7). Usage:
//   const [promptDialog, prompt] = usePrompt();
//   const reason = await prompt({ title: "Reject event", label: "Reason", confirmLabel: "Reject", tone: "danger" });
//   if (reason === null) return;   // the user pressed Go back / Escape
//   ...and put {promptDialog} somewhere in the JSX.
export default function usePrompt() {
  const [request, setRequest] = useState(null);
  const [value, setValue] = useState("");

  const prompt = useCallback((options) => {
    setValue(options.initialValue ?? "");
    return new Promise((resolve) => setRequest({ ...options, resolve }));
  }, []);

  function close(answer) {
    request?.resolve(answer);
    setRequest(null);
  }

  function submit(e) {
    e.preventDefault();
    if (value.trim()) close(value.trim());
  }

  const dialog = (
    <Dialog open={Boolean(request)} title={request?.title ?? ""} tone={request?.tone} onClose={() => close(null)}>
      <form onSubmit={submit}>
        {request?.message && <p>{request.message}</p>}
        <Field label={request?.label ?? "Value"} hint={request?.hint} required>
          <input value={value} onChange={(e) => setValue(e.target.value)} maxLength={request?.maxLength ?? 500} />
        </Field>
        <div className="dialog-actions">
          <button type="button" className="secondary" onClick={() => close(null)}>Go back</button>
          <button type="submit" className={request?.tone === "danger" ? "danger" : undefined} disabled={!value.trim()}>
            {request?.confirmLabel ?? "Save"}
          </button>
        </div>
      </form>
    </Dialog>
  );

  return [dialog, prompt];
}
