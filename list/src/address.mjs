// What counts as an address. Deliberately narrower than the standard allows: plain ASCII,
// no quoted or bracketed forms, nothing that could break a header line.

const LOCAL = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
const LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

// Returns the address in the form the list keeps it (trimmed, lower case), or null.
export function normalizeAddress(raw) {
  if (typeof raw !== 'string') return null;
  const value = raw.trim().toLowerCase();
  if (value.length < 6 || value.length > 254) return null;

  const at = value.indexOf('@');
  if (at < 1 || at !== value.lastIndexOf('@')) return null;

  const local = value.slice(0, at);
  const domain = value.slice(at + 1);
  if (local.length > 64 || !LOCAL.test(local)) return null;

  const labels = domain.split('.');
  if (labels.length < 2) return null;
  if (!labels.every((label) => LABEL.test(label))) return null;
  if (!/^[a-z]{2,}$/.test(labels[labels.length - 1])) return null;

  return value;
}

// For anything that is written to a log: no address, whole or in part, survives this.
const ADDRESS_LIKE = /[^\s<>"'(),;:]+@[^\s<>"'(),;:]+/g;

export function redact(text) {
  return String(text).replace(ADDRESS_LIKE, '[address]');
}
