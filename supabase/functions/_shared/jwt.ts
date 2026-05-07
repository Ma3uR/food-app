// =====================================================================
// jwt.ts
// Decodes and minimally validates the user-id (sub) claim from a Supabase
// JWT. Supabase invokes Edge Functions with the caller's JWT in the
// Authorization header; for our needs we only need the user_id, not the
// full session, so we trust the signature already validated by the gateway
// and only decode the payload here.
// =====================================================================

export interface AuthContext {
  userId: string;
}

export class UnauthorizedError extends Error {
  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export function authContextFromRequest(req: Request): AuthContext {
  const header = req.headers.get('Authorization');
  if (!header || !header.toLowerCase().startsWith('bearer ')) {
    throw new UnauthorizedError('Missing bearer token');
  }
  const token = header.slice(7).trim();
  const parts = token.split('.');
  if (parts.length < 2) {
    throw new UnauthorizedError('Malformed token');
  }
  let payload: Record<string, unknown>;
  try {
    const padded = parts[1].padEnd(parts[1].length + ((4 - (parts[1].length % 4)) % 4), '=');
    const json = atob(padded.replaceAll('-', '+').replaceAll('_', '/'));
    payload = JSON.parse(json);
  } catch {
    throw new UnauthorizedError('Could not decode token');
  }
  const sub = typeof payload['sub'] === 'string' ? (payload['sub'] as string) : '';
  if (!sub) throw new UnauthorizedError('No subject claim');
  return { userId: sub };
}
