import { BookingService, MemoryRepository } from "../src/index.js";

export const NOW = new Date("2026-03-02T08:00:00Z"); // a Monday

export async function setup(now: Date = NOW) {
  const repo = new MemoryRepository();
  await repo.saveProvider({
    id: "p1",
    name: "Test Provider",
    hours: [1, 2, 3, 4, 5].map((weekday) => ({ weekday: weekday as 1, open: 9 * 60, close: 12 * 60 })),
    daysOff: ["2026-03-06"],
  });
  await repo.saveService({ id: "cut", name: "Haircut", durationMinutes: 30, bufferMinutes: 15, priceCents: 4000 });
  const clock = { now };
  const service = new BookingService(repo, () => clock.now);
  return { repo, service, clock };
}
