import type { NextFunction, Request, Response } from 'express';
import { containsUnsafePayload } from '../../domain/contact-security.js';

const BLOCKED_SCANNER_PATTERN =
  /\b(sqlmap|nikto|wpscan|masscan|nuclei|nmap|dirbuster|gobuster|feroxbuster|acunetix|nessus|hydra|zgrab|havij|arachni)\b/i;

const BLOCKED_PROBE_SEGMENTS: readonly string[] = [
  '/.env',
  '/.git',
  '/wp-login',
  '/wp-admin',
  '/wp-content',
  '/xmlrpc.php',
  '/phpmyadmin',
  '/pma',
  '/admin.php',
  '/cgi-bin',
  '/etc/passwd',
  '/../',
  '%2e%2e',
];

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const SKIPPED_BODY_FIELDS = new Set([
  'password',
  'newPassword',
  'currentPassword',
  'confirmPassword',
  'turnstileToken',
]);

function matchesProbePath(rawUrl: string): boolean {
  const lower = rawUrl.toLowerCase();
  let decoded = lower;
  try {
    decoded = decodeURIComponent(lower);
  } catch {
    decoded = lower;
  }
  return BLOCKED_PROBE_SEGMENTS.some((seg) => lower.includes(seg) || decoded.includes(seg));
}

function inspectValue(value: unknown, depth: number, fieldKey?: string): boolean {
  if (depth > 6 || value === null || value === undefined) return false;
  if (fieldKey && SKIPPED_BODY_FIELDS.has(fieldKey)) return false;

  if (typeof value === 'string') {
    return containsUnsafePayload(value);
  }
  if (Array.isArray(value)) {
    return value.some((item) => inspectValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (containsUnsafePayload(key) || inspectValue(entry, depth + 1, key)) {
        return true;
      }
    }
  }
  return false;
}

/** Pre-parser perimeter WAF blocking scanners, probe/traversal paths, missing mutation UA, and unsafe query strings. */
export function wafPerimeterMiddleware(req: Request, res: Response, next: NextFunction): void {
  const userAgent = req.get('user-agent') ?? '';
  if (BLOCKED_SCANNER_PATTERN.test(userAgent)) {
    res.status(403).json({ error: 'Forbidden client signature', code: 'WAF_SCANNER_BLOCKED' });
    return;
  }

  if (matchesProbePath(req.originalUrl || req.url || '')) {
    res.status(403).json({ error: 'Blocked probe path', code: 'WAF_PROBE_BLOCKED' });
    return;
  }

  if (MUTATION_METHODS.has(req.method) && userAgent.trim().length === 0) {
    res.status(400).json({ error: 'User-Agent header is required on mutations', code: 'USER_AGENT_REQUIRED' });
    return;
  }

  if (inspectValue(req.query, 0)) {
    res.status(400).json({ error: 'Potentially unsafe query payload rejected', code: 'UNSAFE_PAYLOAD' });
    return;
  }

  next();
}

/** Post-parser WAF inspecting JSON bodies for SQLi/XSS vectors while skipping opaque credential fields. */
export function wafPayloadMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (inspectValue(req.body, 0)) {
    res.status(400).json({ error: 'Potentially unsafe payload rejected', code: 'UNSAFE_PAYLOAD' });
    return;
  }
  next();
}
