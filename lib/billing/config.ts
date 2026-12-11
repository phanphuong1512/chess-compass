/**
 * Payment settings, read only from the environment (.dev.vars locally, Cloudflare secrets in
 * production). There are no defaults for the bank account or the webhook key: when one is
 * missing, payments are reported as not configured and the payment endpoints answer 503.
 */

export interface PaymentConfig {
  bankName: string;
  accountNo: string;
  accountName: string;
  webhookApiKey: string;
  orderPrefix: string;
  orderTtlMinutes: number;
}

export const PAYMENT_ENV_KEYS = [
  'SEPAY_BANK_NAME',
  'SEPAY_ACCOUNT_NO',
  'SEPAY_ACCOUNT_NAME',
  'SEPAY_WEBHOOK_API_KEY',
  'PAYMENT_ORDER_PREFIX',
  'PAYMENT_ORDER_TTL_MINUTES',
] as const;

type Env = Partial<Record<(typeof PAYMENT_ENV_KEYS)[number], string | undefined>>;

/** Prefixes of other projects that share the bank account; ours must never overlap them. */
export const FOREIGN_PREFIXES = ['ITV'] as const;

export type ConfigResult = { ok: true; config: PaymentConfig } | { ok: false; problems: string[] };

/** Prefix rule: A–Z only, and neither a prefix of another project's prefix nor the other way round. */
export function prefixProblem(prefix: string): string | null {
  if (!/^[A-Z]{2,6}$/.test(prefix)) return 'PAYMENT_ORDER_PREFIX must be 2–6 letters A–Z';
  for (const other of FOREIGN_PREFIXES) {
    if (prefix.startsWith(other) || other.startsWith(prefix)) {
      return `PAYMENT_ORDER_PREFIX must not overlap ${other}`;
    }
  }
  return null;
}

export function parsePaymentConfig(env: Env): ConfigResult {
  const problems: string[] = [];
  const get = (k: keyof Env) => (env[k] ?? '').trim();
  for (const k of ['SEPAY_BANK_NAME', 'SEPAY_ACCOUNT_NO', 'SEPAY_ACCOUNT_NAME', 'SEPAY_WEBHOOK_API_KEY', 'PAYMENT_ORDER_PREFIX'] as const) {
    if (!get(k)) problems.push(`${k} is not set`);
  }
  const prefix = get('PAYMENT_ORDER_PREFIX');
  if (prefix) {
    const p = prefixProblem(prefix);
    if (p) problems.push(p);
  }
  const ttlRaw = get('PAYMENT_ORDER_TTL_MINUTES') || '30';
  const ttl = Number(ttlRaw);
  if (!Number.isInteger(ttl) || ttl < 5 || ttl > 24 * 60) problems.push('PAYMENT_ORDER_TTL_MINUTES must be a whole number from 5 to 1440');
  if (problems.length) return { ok: false, problems };
  return {
    ok: true,
    config: {
      bankName: get('SEPAY_BANK_NAME'),
      accountNo: get('SEPAY_ACCOUNT_NO'),
      accountName: get('SEPAY_ACCOUNT_NAME'),
      webhookApiKey: get('SEPAY_WEBHOOK_API_KEY'),
      orderPrefix: prefix,
      orderTtlMinutes: ttl,
    },
  };
}

let warned = false;

/** Reads the config from process.env, falling back to the Cloudflare env. Logs once what is missing. */
export async function getPaymentConfig(): Promise<ConfigResult> {
  const env: Env = {};
  for (const k of PAYMENT_ENV_KEYS) env[k] = process.env[k];
  if (PAYMENT_ENV_KEYS.some((k) => !env[k])) {
    try {
      const { getCloudflareContext } = await import('@opennextjs/cloudflare');
      const { env: cf } = await getCloudflareContext({ async: true });
      const cfEnv = cf as unknown as Record<string, string | undefined>;
      for (const k of PAYMENT_ENV_KEYS) env[k] = env[k] || cfEnv[k];
    } catch {
      // Not running in a Cloudflare context
    }
  }
  const result = parsePaymentConfig(env);
  if (!result.ok && !warned) {
    warned = true;
    console.error(`[payments] not configured: ${result.problems.join('; ')}`);
  }
  return result;
}
