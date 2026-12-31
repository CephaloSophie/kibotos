export const USERNAME_RX = /^[a-z0-9][a-z0-9._-]{2,31}$/;

export function normalizeUsername(raw) {
  return String(raw ?? '').trim().toLowerCase();
}
