import type { Booking, Provider, Service, Weekday } from "./model.js";
import { addMinutes, dayStart, overlaps, type Interval } from "./time.js";

export const SLOT_STEP_MINUTES = 15;

/** The time a booking keeps the provider busy, its buffer included. */
export function busyTime(booking: Booking, services: ReadonlyMap<string, Service>): Interval {
  const buffer = services.get(booking.serviceId)?.bufferMinutes ?? 0;
  return { start: booking.start, end: addMinutes(booking.end, buffer) };
}

export function freeSlots(
  provider: Provider,
  service: Service,
  day: string,
  bookings: readonly Booking[],
  services: ReadonlyMap<string, Service>,
  now: Date,
): Date[] {
  const midnight = dayStart(day);
  if (provider.daysOff.includes(day)) return [];
  const weekday = midnight.getUTCDay() as Weekday;
  const busy = bookings.filter((b) => b.status === "confirmed").map((b) => busyTime(b, services));

  const slots: Date[] = [];
  for (const hours of provider.hours.filter((h) => h.weekday === weekday)) {
    const last = hours.close - service.durationMinutes;
    for (let minute = hours.open; minute <= last; minute += SLOT_STEP_MINUTES) {
      const start = addMinutes(midnight, minute);
      const wanted = { start, end: addMinutes(start, service.durationMinutes + service.bufferMinutes) };
      if (start > now && !busy.some((other) => overlaps(wanted, other))) slots.push(start);
    }
  }
  return slots.sort((a, b) => a.getTime() - b.getTime());
}
