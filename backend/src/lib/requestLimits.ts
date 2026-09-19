import type { RequestHandler } from "express";

/** Bounded per-process burst limiter; daily paid-AI quota remains in Postgres. */
export function burstLimit(limit = 120, windowMs = 60000): RequestHandler {
  const entries = new Map<string, { count: number; until: number }>();
  return (req, res, next) => {
    const now = Date.now();
    for (const [key, value] of entries) if (value.until <= now) entries.delete(key);
    const key = req.ip || req.socket.remoteAddress || "unknown";
    let entry = entries.get(key);
    if (!entry) {
      if (entries.size >= 10000) { res.status(503).json({ error: "server_busy" }); return; }
      entry = { count: 0, until: now + windowMs }; entries.set(key, entry);
    }
    if (++entry.count > limit) {
      res.setHeader("Retry-After", Math.max(1, Math.ceil((entry.until - now) / 1000)));
      res.status(429).json({ error: "rate_limit", message: "กรุณารอสักครู่แล้วลองใหม่" }); return;
    }
    next();
  };
}

export function workLimit(max: number) {
  let active = 0;
  return async function run<T>(work: () => Promise<T>): Promise<T> {
    if (active >= max) throw new Error("server_busy");
    active++;
    try { return await work(); } finally { active--; }
  };
}
