import { StoreError } from '../../domain/errors.js';

export interface TurnstileConfig {
  readonly enabled: boolean;
  readonly secretKey: string | null;
  readonly verifyUrl?: string;
  readonly fetchImpl?: typeof fetch;
}

const DEFAULT_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** Verifies Cloudflare Turnstile challenge tokens when enabled, failing closed on misconfiguration or rejection. */
export async function verifyTurnstileToken(
  token: string | null,
  remoteIp: string,
  config: TurnstileConfig,
): Promise<void> {
  if (!config.enabled) return;

  if (!config.secretKey || config.secretKey.trim().length === 0) {
    throw new StoreError(503, 'Human verification is not properly configured');
  }
  if (!token || token.trim().length < 8) {
    throw new StoreError(400, 'Human verification token is required');
  }

  const fetchFn = config.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const body = new URLSearchParams({
      secret: config.secretKey,
      response: token.trim(),
      remoteip: remoteIp || '127.0.0.1',
    });
    const res = await fetchFn(config.verifyUrl ?? DEFAULT_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new StoreError(503, 'Human verification service unavailable');
    }
    const parsed = (await res.json().catch(() => ({}))) as { success?: boolean };
    if (parsed.success !== true) {
      throw new StoreError(403, 'Human verification failed');
    }
  } catch (err) {
    if (err instanceof StoreError) throw err;
    throw new StoreError(503, 'Human verification request failed');
  } finally {
    clearTimeout(timeout);
  }
}
