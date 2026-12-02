import type { NextFunction, Request, Response } from "express";

/** A fixed window per client address, kept in memory. */
export function rateLimit(limit: number, windowMs: number, now: () => number = Date.now) {
  const windows = new Map<string, { start: number; count: number }>();
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip ?? "unknown";
    const time = now();
    let window = windows.get(key);
    if (!window || time - window.start >= windowMs) {
      window = { start: time, count: 0 };
      windows.set(key, window);
    }
    window.count += 1;
    if (window.count > limit) {
      res.status(429).json({ code: "rate_limited", message: "Too many requests." });
      return;
    }
    next();
  };
}
