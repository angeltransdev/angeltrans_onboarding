export const fileSafe = (name, fallback = "employee") => (name || fallback).replace(/[^a-zA-Z0-9]/g, "_");

export function saveBlob(data, filename) {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
