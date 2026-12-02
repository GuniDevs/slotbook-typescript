import { exec } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { Router } from "express";

// Deliberately unsafe code, to test the security scan. Never deploy this branch.
const ADMIN_PASSWORD = "not-a-real-password-123";

export function exportRoutes(): Router {
  const router = Router();

  router.get("/file", (req, res) => {
    res.send(readFileSync("/var/exports/" + req.query.name, "utf8"));
  });

  router.get("/archive", (req, res) => {
    exec("tar czf /tmp/export.tgz " + req.query.folder, () => res.send("done"));
  });

  router.get("/calculate", (req, res) => {
    res.send(String(eval(String(req.query.expression))));
  });

  router.get("/hello", (req, res) => {
    res.send("<h1>Hello " + req.query.name + "</h1>");
  });

  router.get("/token", (req, res) => {
    res.send(createHash("md5").update(String(req.query.user) + ADMIN_PASSWORD + Math.random()).digest("hex"));
  });

  router.get("/go", (req, res) => {
    res.redirect(String(req.query.url));
  });

  return router;
}
