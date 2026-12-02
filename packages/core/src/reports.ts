import type { Booking, BookingStatus } from "./model.js";

export interface RevenueReport {
  total: number;
  revenueCents: number;
  noShowRate: number;
  byStatus: Record<BookingStatus, number>;
  byProvider: Array<{ providerId: string; revenueCents: number }>;
}

export function revenueReport(bookings: readonly Booking[]): RevenueReport {
  const byStatus: Record<BookingStatus, number> = { confirmed: 0, cancelled: 0, completed: 0, no_show: 0 };
  const providers = new Map<string, number>();
  let revenueCents = 0;

  for (const booking of bookings) {
    byStatus[booking.status] += 1;
    // A completed visit earns its price; a cancellation or no-show earns its fee.
    const earned = booking.status === "completed" ? booking.priceCents : booking.feeCents;
    revenueCents += earned;
    providers.set(booking.providerId, (providers.get(booking.providerId) ?? 0) + earned);
  }

  const finished = byStatus.completed + byStatus.no_show;
  return {
    total: bookings.length,
    revenueCents,
    noShowRate: finished === 0 ? 0 : byStatus.no_show / finished,
    byStatus,
    byProvider: [...providers]
      .map(([providerId, cents]) => ({ providerId, revenueCents: cents }))
      .sort((a, b) => b.revenueCents - a.revenueCents),
  };
}
