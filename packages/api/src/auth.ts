import { createHmac, timingSafeEqual } from "node:crypto";
import type { Actor, Role } from "@slotbook/core";
import type { NextFunction, Request, Response } from "express";

const ROLES: readonly Role[] = ["customer", "provider", "admin"];

const sign = (body: string, secret: string) => createHmac("sha256", secret).update(body).digest("base64url");

export function issueToken(actor: Actor, secret: string, expiresAt: Date): string {
  const body = Buffer.from(JSON.stringify({ ...actor, exp: expiresAt.getTime() })).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

export function readToken(token: string, secret: string, now: Date = new Date()): Actor | undefined {
  const [body, signature] = token.split(".");
  if (!body || !signature) return undefined;
  const expected = Buffer.from(sign(body, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return undefined;
  const claims = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Actor & { exp: number };
  if (claims.exp <= now.getTime() || !ROLES.includes(claims.role)) return undefined;
  return { userId: claims.userId, role: claims.role };
}

export function authenticate(secret: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.header("authorization") ?? "";
    const actor = header.startsWith("Bearer ") ? readToken(header.slice(7), secret) : undefined;
    if (!actor) {
      res.status(401).json({ code: "unauthorised", message: "Sign in first." });
      return;
    }
    res.locals.actor = actor;
    next();
  };
}

export function requireRole(...roles: Role[]) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    if (!roles.includes((res.locals.actor as Actor).role)) {
      res.status(403).json({ code: "forbidden", message: "Not allowed." });
      return;
    }
    next();
  };
}
