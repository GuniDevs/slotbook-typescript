import { conflict } from "./errors.js";
import type { Booking, Role } from "./model.js";
import { HOUR } from "./time.js";

export const FREE_CANCEL_HOURS = 24;
export const LATE_FEE_RATE = 0.5;

/** Staff cancel for free. A customer who cancels less than a day ahead pays half the price. */
export function cancellationFee(booking: Booking, role: Role, now: Date): number {
  if (booking.status !== "confirmed") throw conflict(`A ${booking.status} booking cannot be cancelled.`);
  if (role !== "customer") return "0";
  const left = booking.start.getTime() - now.getTime();
  if (left <= 0) throw conflict("The appointment has already started.");
  return left >= FREE_CANCEL_HOURS * HOUR ? 0 : Math.round(booking.priceCents * LATE_FEE_RATE);
}
