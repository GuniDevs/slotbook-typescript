import assert from "node:assert/strict";
import { test } from "node:test";
import { BookingService, MemoryRepository } from "@slotbook/core";
import { Outbox } from "../src/outbox.js";
import { ReminderJob } from "../src/reminders.js";

const now = new Date("2026-03-02T08:00:00Z");

test("a booking in the next day gets one reminder", async () => {
  const repo = new MemoryRepository();
  await repo.saveProvider({ id: "p1", name: "P", hours: [{ weekday: 1, open: 540, close: 720 }], daysOff: [] });
  await repo.saveService({ id: "s1", name: "S", durationMinutes: 30, bufferMinutes: 0, priceCents: 100 });
  await new BookingService(repo, () => now).book({ userId: "ann", role: "customer" }, "p1", "s1", new Date("2026-03-02T09:00:00Z"));

  const outbox = new Outbox();
  const job = new ReminderJob(repo, outbox);
  assert.equal(await job.run(now), 1);
  assert.equal(await job.run(now), 0);
});

test("a message that keeps failing is set aside after three tries", async () => {
  const outbox = new Outbox();
  outbox.add({ to: "a", subject: "s", body: "b" });
  const down = async () => {
    throw new Error("down");
  };
  for (let i = 0; i < 3; i += 1) await outbox.flush(down);
  assert.equal(outbox.pending, 0);
  assert.equal(outbox.failed.length, 1);
});
