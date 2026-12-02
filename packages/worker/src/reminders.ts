import { HOUR, type Booking, type Repository } from "@slotbook/core";
import type { Outbox } from "./outbox.js";

export const REMIND_HOURS_BEFORE = 24;

export class ReminderJob {
  private readonly sent = new Set<string>();

  constructor(
    private readonly repo: Repository,
    private readonly outbox: Outbox,
  ) {}

  /** Queues one reminder for each confirmed booking in the next day. Safe to run again. */
  async run(now: Date): Promise<number> {
    const due = await this.repo.bookings({ from: now, to: new Date(now.getTime() + REMIND_HOURS_BEFORE * HOUR) });
    let queued = 0;
    for (const booking of due) {
      if (booking.status !== "confirmed" || this.sent.has(booking.id)) continue;
      this.outbox.add(reminderFor(booking));
      this.sent.add(booking.id);
      queued += 1;
    }
    return queued;
  }
}

export function reminderFor(booking: Booking) {
  return {
    to: booking.customerId,
    subject: "Appointment reminder",
    body: `You have an appointment on ${booking.start.toISOString().slice(0, 16).replace("T", " ")} UTC.`,
  };
}
