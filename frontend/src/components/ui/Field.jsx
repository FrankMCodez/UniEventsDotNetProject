import { Children, cloneElement, isValidElement, useId } from "react";
import "./ui.css";

// G1/G7 - a form field with a real label, an optional hint and an error message.
// Screen readers read all three because they are linked to the input (htmlFor, aria-describedby).
//
//   <Field label="Title" hint="Max 150 characters" error={errors.title} required>
//     <input value={form.title} onChange={...} />
//   </Field>
export default function Field({ label, hint, error, required = false, id, children }) {
  const autoId = useId();
  const inputId = id ?? `field${autoId.replace(/:/g, "")}`;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const child = Children.only(children);
  const control = isValidElement(child)
    ? cloneElement(child, {
        id: inputId,
        required: required || child.props.required,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
      })
    : child;

  return (
    <div className={`field${error ? " has-error" : ""}`}>
      <label htmlFor={inputId}>
        {label}
        {required && <span className="field-required" aria-hidden="true"> *</span>}
      </label>
      {control}
      {hint && <p id={hintId} className="field-hint">{hint}</p>}
      {error && <p id={errorId} className="field-error" role="alert">{error}</p>}
    </div>
  );
}
