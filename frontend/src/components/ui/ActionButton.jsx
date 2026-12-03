import { useEffect, useRef, useState } from "react";
import "./ActionButton.css";

const VARIANT_CLASSES = {
  primary: "",
  secondary: "secondary",
  danger: "danger",
  link: "link",
};

// Button for async or single-action requests: disables itself while running and blocks duplicate clicks.
export default function ActionButton({
  children,
  onClick,
  onError,
  workingLabel = "Working...",
  variant = "primary",
  type = "button",
  disabled = false,
  loading = false,
  className = "",
  ...rest
}) {
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const isBusy = Boolean(loading || busy);
  const isDisabled = Boolean(disabled || isBusy);

  async function handleClick(event) {
    if (isDisabled || busyRef.current || typeof onClick !== "function") {
      return;
    }

    busyRef.current = true;
    setBusy(true);
    try {
      await onClick(event);
    } catch (err) {
      if (typeof onError === "function") {
        onError(err);
      }
    } finally {
      busyRef.current = false;
      if (mountedRef.current) {
        setBusy(false);
      }
    }
  }

  const variantClass = VARIANT_CLASSES[variant] ?? "";
  const classes = ["action-btn", variantClass, className].filter(Boolean).join(" ");

  return (
    <button
      type={type}
      className={classes}
      disabled={isDisabled}
      aria-busy={isBusy}
      onClick={handleClick}
      {...rest}
    >
      {isBusy && <span className="action-btn__spinner" aria-hidden="true" />}
      <span>{isBusy ? workingLabel : children}</span>
    </button>
  );
}
