const credentials = new Map<string, string>();
let sequence = 0;

/** Bounded, process-local opaque identities for legacy sessions without account IDs. */
export function languageServicePrincipal(accountId?: string | null, credential?: string | null) {
  if (accountId) return `account:${accountId}`;
  if (!credential) return undefined;
  const previous = credentials.get(credential);
  if (previous) return previous;
  const value = `editor-session:${++sequence}`;
  if (credentials.size >= 64) credentials.delete(credentials.keys().next().value!);
  credentials.set(credential, value);
  return value;
}
