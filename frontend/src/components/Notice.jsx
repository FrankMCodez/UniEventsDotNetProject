// Small message box. message = { type: "ok" | "error", text: "..." } or null
// G1 (Frank): screen readers announce it - errors straight away (alert), success politely (status).
export default function Notice({ message }) {
  if (!message) return null;
  return (
    <p className={`notice ${message.type}`} role={message.type === "error" ? "alert" : "status"}>
      {message.text}
    </p>
  );
}
