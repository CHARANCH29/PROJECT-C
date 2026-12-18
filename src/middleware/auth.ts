import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { getPool, isDatabaseConnected } from '../db/pool';

export interface ClientIdentity {
  clientId: string;
  companyName: string;
}

export interface AuthenticatedRequest extends Request {
  client?: ClientIdentity;
}

export function hashApiKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
}

export function generateClientApiKey(): { rawKey: string; prefix: string; hash: string } {
  const rawKey = `projc_${crypto.randomBytes(24).toString('hex')}`;
  return {
    rawKey,
    prefix: rawKey.slice(0, 14),
    hash: hashApiKey(rawKey),
  };
}

export function extractBearerOrHeaderKey(req: Request, headerName: string): string {
  const direct = req.header(headerName);
  if (direct) return direct.trim();

  const auth = req.header('authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function safeEqualSha256(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Protects admin endpoints (such as POST /v1/clients) using ADMIN_API_KEY.
 */
export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  if (!env.adminApiKey) {
    res.status(503).json({ error: 'ADMIN_API_KEY is not configured on the server' });
    return;
  }

  const provided = extractBearerOrHeaderKey(req, 'x-admin-key');
  if (!provided || !safeEqualSha256(provided, env.adminApiKey)) {
    res.status(401).json({ error: 'Invalid or missing admin API key' });
    return;
  }

  next();
}

/**
 * Resolves x-api-key / Authorization Bearer token against client_registry.
 */
export async function resolveClientFromRequest(req: Request): Promise<ClientIdentity | null> {
  const rawKey = extractBearerOrHeaderKey(req, 'x-api-key');
  if (!rawKey) return null;

  const pool = getPool();
  if (!pool || !isDatabaseConnected()) {
    throw new Error('Database not connected');
  }

  const keyHash = hashApiKey(rawKey);
  const result = await pool.query(
    'SELECT client_id, company_name FROM client_registry WHERE api_key_hash = $1 LIMIT 1',
    [keyHash]
  );

  const row = result.rows[0] as { client_id: string; company_name: string } | undefined;
  if (!row) return null;

  return { clientId: row.client_id, companyName: row.company_name };
}

/**
 * Express middleware enforcing valid client API key authentication.
 */
export async function requireClientAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!isDatabaseConnected()) {
    res.status(503).json({ error: 'Database not connected. Set DATABASE_URL first.' });
    return;
  }

  try {
    const client = await resolveClientFromRequest(req);
    if (!client) {
      res.status(401).json({ error: 'Invalid or missing client API key (use x-api-key or Authorization: Bearer)' });
      return;
    }
    req.client = client;
    next();
  } catch (err) {
    res.status(500).json({ error: 'Authentication lookup failed', detail: (err as Error).message });
  }
}
