import { dayStart, revenueReport, type Repository } from "@slotbook/core";
import { Router } from "express";
import { requireRole } from "../auth.js";
import { newProvider, newService, reportQuery } from "../schemas.js";

export function adminRoutes(repo: Repository): Router {
  const router = Router();
  router.use(requireRole("admin"));

  router.put("/providers", (req, res, next) => {
    Promise.resolve()
      .then(async () => {
        const provider = newProvider.parse(req.body);
        await repo.saveProvider({ ...provider, daysOff: provider.daysOff ?? [] });
        res.status(204).end();
      })
      .catch(next);
  });

  router.put("/services", (req, res, next) => {
    Promise.resolve()
      .then(async () => {
        await repo.saveService(newService.parse(req.body));
        res.status(204).end();
      })
      .catch(next);
  });

  router.get("/reports/revenue", (req, res, next) => {
    Promise.resolve()
      .then(async () => {
        const q = reportQuery.parse(req.query);
        res.json(revenueReport(await repo.bookings({ from: dayStart(q.from), to: dayStart(q.to) })));
      })
      .catch(next);
  });

  return router;
}
