import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { test } from "vitest";
import { MemoryRepository } from "@slotbook/core";
import { createApp } from "../src/app.js";
import { issueToken, readToken } from "../src/auth.js";

const SECRET = "test-only-secret-that-is-long-enough-123";
const later = () => new Date(Date.now() + 60_000);
//jzckbvkbkxzjb
async function serve() {
  const app = createApp({ repo: new MemoryRepository(), tokenSecret: SECRET });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  return { url: `http://127.0.0.1:${port}`, close: () => server.close() };
}

test("an api call without a token is refused", async () => {
  const { url, close } = await serve();
  try {
    assert.equal((await fetch(`${url}/api/bookings`)).status, 401);
  } finally {
    close();
  }
});

test("a customer cannot use admin routes", async () => {
  const { url, close } = await serve();
  try {
    const token = issueToken({ userId: "ann", role: "customer" }, SECRET, later());
    const res = await fetch(`${url}/api/admin/reports/revenue?from=2026-01-01&to=2026-02-01`, {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 403);
  } finally {
    close();
  }
});

test("a changed or expired token is rejected", () => {
  const token = issueToken({ userId: "ann", role: "customer" }, SECRET, later());
  assert.equal(readToken(`${token}x`, SECRET), undefined);
  assert.equal(readToken(token, SECRET, new Date(Date.now() + 3_600_000)), undefined);
  assert.equal(readToken(token, SECRET)?.userId, "ann");
});
