import { StoreError } from './errors.js';

const EMAIL_SYNTAX_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const DISPOSABLE_EMAIL_DOMAINS = new Set<string>([
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
  'mailinator.com',
  'guerrillamail.com',
  'guerrillamail.net',
  'guerrillamail.org',
  'sharklasers.com',
  'grr.la',
  'tempmail.com',
  'temp-mail.org',
  'temp-mail.io',
  '10minutemail.com',
  '10minutemail.net',
  'trashmail.com',
  'trashmail.net',
  'fakeinbox.com',
  'getnada.com',
  'dispostable.com',
  'maildrop.cc',
  'throwawaymail.com',
  'mohmal.com',
  'burnermail.io',
  'emailondeck.com',
  'mintemail.com',
  'mailnesia.com',
  'mytemp.email',
  'tempr.email',
  'inboxbear.com',
  'anonbox.net',
]);

const DOMAIN_TYPO_SUGGESTIONS: Readonly<Record<string, string>> = {
  'gmail.con': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'hotmail.con': 'hotmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'outlook.con': 'outlook.com',
  'outlok.com': 'outlook.com',
  'yahoo.con': 'yahoo.com',
  'yaho.com': 'yahoo.com',
  'icloud.con': 'icloud.com',
};

const XSS_PATTERN =
  /<\s*\/?\s*(?:script|iframe|object|embed|svg|math)\b|javascript\s*:|vbscript\s*:|\bon(?:error|load|click|mouseover|focus|input)\s*=|document\.cookie|window\.location/i;

const SQLI_PATTERN =
  /(?:\bunion\b\s+(?:all\s+)?\bselect\b|\bselect\b\s+[\w*,.\s]+\s+\bfrom\b|\b(?:drop|truncate|alter)\b\s+\btable\b|\bdelete\b\s+\bfrom\b|\binsert\b\s+\binto\b|\bwaitfor\b\s+\bdelay\b|\b(?:sleep|benchmark|load_file)\s*\(|\binformation_schema\b|\bxp_cmdshell\b|(?:'|")\s*(?:or|and)\s*(?:'?\d+'?\s*=\s*'?\d+'?|true)\b|;\s*--)/i;

/** Detects SQLi, XSS, and null-byte injection vectors without flagging ordinary text. */
export function containsUnsafePayload(value: string): boolean {
  if (!value) return false;
  if (value.includes('\u0000')) return true;
  return XSS_PATTERN.test(value) || SQLI_PATTERN.test(value);
}

/** Validates an optional client email, blocking disposable burner domains and common domain typos. */
export function validateCustomerEmail(raw: string | null | undefined): string | null {
  if (raw === undefined || raw === null) return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return null;
  if (trimmed.length > 160 || trimmed.includes('..') || !EMAIL_SYNTAX_RE.test(trimmed)) {
    throw new StoreError(400, 'Invalid email format');
  }
  const atIndex = trimmed.lastIndexOf('@');
  const domain = trimmed.slice(atIndex + 1);
  const suggestion = DOMAIN_TYPO_SUGGESTIONS[domain];
  if (suggestion) {
    throw new StoreError(400, `Invalid email domain (${domain}). Did you mean @${suggestion}?`);
  }
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    throw new StoreError(400, 'Disposable email domains are not allowed');
  }
  return trimmed;
}
