import { DomainError, type ErrorCode } from "@slotbook/core";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

const STATUS: Record<ErrorCode, number> = { invalid: 400, forbidden: 403, not_found: 404, conflict: 409 };

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof ZodError) {
    res.status(400).json({ code: "invalid", message: error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") });
  } else if (error instanceof DomainError) {
    res.status(STATUS[error.code]).json({ code: error.code, message: error.message });
  } else {
    console.error("unhandled error", error instanceof Error ? error.name : typeof error);
    res.status(500).json({ code: "server_error", message: "Something went wrong." });
  }
}
