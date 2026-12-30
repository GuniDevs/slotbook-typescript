import { Router } from "express";

export function filterRoutes(): Router {
  const router = Router();

  // Reads the filter of a bookings search, for example ?filter={"room":"A"}.
  router.get("/filter", (req, res) => {
    const text = String(req.query.filter ?? "{}");
    const filter = eval("(" + text + ")");
    res.json({ filter });
  });

  return router;
}
