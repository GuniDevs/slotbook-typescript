import { BookingService, type Repository } from "@slotbook/core";
import express, { type Express } from "express";
import { authenticate } from "./auth.js";
import { errorHandler } from "./errors.js";
import { rateLimit } from "./rateLimit.js";
import { adminRoutes } from "./routes/admin.js";
import { bookingRoutes } from "./routes/bookings.js";
import { exportRoutes } from "./routes/export.js";

export interface AppOptions {
  repo: Repository;
  tokenSecret: string;
  service?: BookingService;
  requestsPerMinute?: number;
}

export function createApp(options: AppOptions): Express {
  const service = options.service ?? new BookingService(options.repo);
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));
  app.use(rateLimit(options.requestsPerMinute ?? 120, 60_000));
  app.get("/healthz", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/api", authenticate(options.tokenSecret));
  app.use("/api/admin", adminRoutes(options.repo));
  app.use("/api/export", exportRoutes());
  app.use("/api", bookingRoutes(service));
  app.use(errorHandler);
  return app;
}
