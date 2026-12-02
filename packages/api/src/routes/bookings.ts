import type { Actor, BookingService } from "@slotbook/core";
import { Router, type NextFunction, type Request, type Response } from "express";
import { requireRole } from "../auth.js";
import { availabilityQuery, closeBooking, newBooking } from "../schemas.js";

type Handler = (req: Request, res: Response, actor: Actor) => Promise<void>;

const wrap = (handler: Handler) => (req: Request, res: Response, next: NextFunction) => {
  handler(req, res, res.locals.actor as Actor).catch(next);
};

export function bookingRoutes(service: BookingService): Router {
  const router = Router();

  router.get(
    "/availability",
    wrap(async (req, res) => {
      const q = availabilityQuery.parse(req.query);
      res.json({ slots: await service.availability(q.providerId, q.serviceId, q.day) });
    }),
  );

  router.get(
    "/bookings",
    wrap(async (_req, res, actor) => {
      res.json(await service.mine(actor));
    }),
  );

  router.post(
    "/bookings",
    wrap(async (req, res, actor) => {
      const body = newBooking.parse(req.body);
      res.status(201).json(await service.book(actor, body.providerId, body.serviceId, new Date(body.start)));
    }),
  );

  router.get(
    "/bookings/:id",
    wrap(async (req, res, actor) => {
      res.json(await service.get(actor, req.params.id!));
    }),
  );

  router.post(
    "/bookings/:id/cancel",
    wrap(async (req, res, actor) => {
      res.json(await service.cancel(actor, req.params.id!));
    }),
  );

  router.post(
    "/bookings/:id/close",
    requireRole("provider", "admin"),
    wrap(async (req, res, actor) => {
      res.json(await service.close(actor, req.params.id!, closeBooking.parse(req.body).outcome));
    }),
  );

  return router;
}
