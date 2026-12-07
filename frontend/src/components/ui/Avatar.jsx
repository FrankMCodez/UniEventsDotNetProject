// Frank - round avatar with the person's initials, in a colour that is always the same for the same name.
const COLOURS = ["#2563eb", "#15803d", "#b45309", "#7e22ce", "#b91c1c", "#0f766e", "#be185d", "#4338ca"]; // all pass 4.5:1 with white text

export function initials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : parts[0][1] ?? "";
  return (first + last).toUpperCase();
}

export function colourFor(name = "") {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return COLOURS[Math.abs(hash) % COLOURS.length];
}

export default function Avatar({ name, size = 36, ring, className = "" }) {
  return (
    <span className={`avatar ${ring ? `avatar-ring-${ring}` : ""} ${className}`.trim()} aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38), "--avatar-bg": colourFor(name) }}>
      {initials(name)}
    </span>
  );
}
