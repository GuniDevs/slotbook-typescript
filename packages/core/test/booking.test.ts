import assert from "node:assert/strict";
import { test } from "node:test";
import { DomainError, revenueReport } from "../src/index.js";
import { setup } from "./fixtures.js";

const ann = { userId: "ann", role: "customer" as const };
const ben = { userId: "ben", role: "customer" as const };
const staff = { userId: "s1", role: "provider" as const };
const at = (time: string, day = "2026-03-03") => new Date(`${day}T${time}:00Z`);

test("a booked time and its buffer are no longer free", async () => {
  const { service } = await setup();
  await service.book(ann, "p1", "cut", at("09:00"));
  const free = await service.availability("p1", "cut", "2026-03-03");
  assert.equal(free[0]?.toISOString(), at("09:45").toISOString());
});

test("two requests for one slot give one booking", async () => {
  const { service } = await setup();
  const results = await Promise.allSettled([
    service.book(ann, "p1", "cut", at("10:00")),
    service.book(ben, "p1", "cut", at("10:00")),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), ["fulfilled", "rejected"]);
});

test("a day off has no slots", async () => {
  const { service } = await setup();
  assert.deepEqual(await service.availability("p1", "cut", "2026-03-06"), []);
});

test("a late cancellation costs half the price", async () => {
  const { service, clock } = await setup();
  const booking = await service.book(ann, "p1", "cut", at("11:00"));
  clock.now = at("09:00");
  assert.equal((await service.cancel(ann, booking.id)).feeCents, 2000);
});

test("a customer cannot see another customer's booking", async () => {
  const { service } = await setup();
  const booking = await service.book(ann, "p1", "cut", at("09:00"));
  await assert.rejects(service.get(ben, booking.id), (e: unknown) => e instanceof DomainError && e.code === "not_found");
});

test("a no-show earns the full price in the report", async () => {
  const { service, repo, clock } = await setup();
  const booking = await service.book(ann, "p1", "cut", at("09:00"));
  clock.now = at("12:00");
  await service.close(staff, booking.id, "no_show");
  const report = revenueReport(await repo.bookings());
  assert.equal(report.revenueCents, 4000);
  assert.equal(report.noShowRate, 1);
});
