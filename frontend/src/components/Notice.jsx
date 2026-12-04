// Small message box. message = { type: "ok" | "error", text: "..." } or null
export default function Notice({ message }) {
  if (!message) return null;
  return <p className={`notice ${message.type}`}>{message.text}</p>;
}
