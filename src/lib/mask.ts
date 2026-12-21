/**
 * Masked display of sensitive numbers: "•••• 1234". Only the masked text is sent to the
 * browser unless the viewer asks to see (and may see) the full value.
 */
export function lastFour(value: string): string {
  const chars = value.replace(/[^0-9a-zA-Z]/g, "");
  return chars.slice(-4);
}

export function maskSecret(value: string | null): string | null {
  if (!value) return null;
  const tail = lastFour(value);
  return tail.length < 4 || value.replace(/[^0-9a-zA-Z]/g, "").length <= 4 ? "••••" : `•••• ${tail}`;
}
