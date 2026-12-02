import assert from "node:assert/strict";
import { test } from "node:test";
import { setup } from "./fixtures.js";

const ann = { userId: "ann", role: "customer" as const };
const at = (time: string) => new Date(`2026-03-03T${time}:00Z`);

test("a booking can move to a free time and gives up the old one", async () => {
  const { service } = await setup();
  const booking = await service.book(ann, "p1", "cut", at("09:00"));
  const moved = await service.reschedule(ann, booking.id, at("11:00"));
  assert.equal(moved.end.toISOString(), at("11:30").toISOString());
  const free = await service.availability("p1", "cut", "2026-03-03");
  assert.ok(free.some((slot) => slot.getTime() === at("09:00").getTime()));
});

test("a booking cannot move to a taken time", async () => {
  const { service } = await setup();
  const first = await service.book(ann, "p1", "cut", at("09:00"));
  await service.book(ann, "p1", "cut", at("10:00"));
  await assert.rejects(service.reschedule(ann, first.id, at("10:00")));
});
