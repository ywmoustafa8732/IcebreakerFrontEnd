const WINDOW_MINUTES = Number(process.env.NEXT_PUBLIC_RATE_LIMIT_WINDOW_MINUTES ?? 60);
const MAX_REQUESTS = Number(process.env.NEXT_PUBLIC_RATE_LIMIT_MAX_REQUESTS ?? 50);

type Entry = {
  count: number;
  expiresAt: number;
};

const store = new Map<string, Entry>();

export function consumeRateLimit(key: string) {
  const now = Date.now();
  const entry = store.get(key);

  if (entry && entry.expiresAt > now) {
    if (entry.count >= MAX_REQUESTS) {
      const retryAfter = Math.ceil((entry.expiresAt - now) / 1000);
      return { allowed: false, retryAfter };
    }

    entry.count += 1;
    store.set(key, entry);
    return { allowed: true, remaining: MAX_REQUESTS - entry.count, resetIn: entry.expiresAt - now };
  }

  const expiresAt = now + WINDOW_MINUTES * 60 * 1000;
  store.set(key, { count: 1, expiresAt });

  return { allowed: true, remaining: MAX_REQUESTS - 1, resetIn: WINDOW_MINUTES * 60 * 1000 };
}
