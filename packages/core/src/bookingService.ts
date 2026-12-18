import { randomUUID } from "node:crypto";
import { conflict, forbidden, invalid, notFound } from "./errors.js";
import type { Actor, Booking, Provider, Service } from "./model.js";
import { cancellationFee } from "./policy.js";
import type { Repository } from "./repository.js";
import { freeSlots } from "./slots.js";
import { addMinutes, dayKey, dayStart, DAY } from "./time.js";

export const MAX_UPCOMING_PER_CUSTOMER = 5;

export type BookingEvent = { type: "booked" | "cancelled"; booking: Booking };

export class BookingService {
  private readonly listeners: Array<(event: BookingEvent) => void> = [];
  /** One queue per provider, so two requests cannot take the same slot. */
  private readonly locks = new Map<string, Promise<unknown>>();

  constructor(
    private readonly repo: Repository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  onEvent(listener: (event: BookingEvent) => void): void {
    this.listeners.push(listener);
  }

  async availability(providerId: string, serviceId: string, day: string): Promise<Date[]> {
    const { provider, service, services } = await this.load(providerId, serviceId);
    const from = dayStart(day);
    const bookings = await this.repo.bookings({ providerId, from, to: new Date(from.getTime() + DAY) });
    return freeSlots(provider, service, day, bookings, services, this.now());
  }

  book(actor: Actor, providerId: string, serviceId: string, start: Date): Promise<Booking> {
    return this.locked(providerId, async () => {
      if (Number.isNaN(start.getTime())) throw invalid("The start time is not valid.");
      const { service } = await this.load(providerId, serviceId);
      const now = this.now();
      const upcoming = (await this.repo.bookings({ customerId: actor.userId, from: now })).filter(
        (b) => b.status === "confirmed",
      );
      if (upcoming.length >= MAX_UPCOMING_PER_CUSTOMER) throw conflict("Too many upcoming bookings.");

      const free = await this.availability(providerId, serviceId, dayKey(start));
      if (!free.some((slot) => slot.getTime() === start.getTime())) throw conflict("That time is not free.");

      const booking: Booking = {
        id: randomUUID(),
        providerId,
        serviceId,
        customerId: actor.userId,
        start,
        end: addMinutes(start, service.durationMinutes),
        status: "confirmed",
        createdAt: now,
        priceCents: service.priceCents,
        feeCents: 0,
      };
      await this.repo.saveBooking(booking);
      this.emit({ type: "booked", booking });
      return booking;
    });
  }

  /** A customer sees only their own booking; anyone else's looks the same as a missing one. */
  async get(actor: Actor, id: string): Promise<Booking> {
    const booking = await this.repo.booking(id);
    if (!booking || (actor.role === "customer" && booking.customerId !== actor.userId)) throw notFound("Booking", id);
    return booking;
  }

  mine(actor: Actor): Promise<Booking[]> {
    return this.repo.bookings({ customerId: actor.userId });
  }

  async cancel(actor: Actor, id: string): Promise<Booking> {
    const booking = await this.get(actor, id);
    booking.feeCents = cancellationFee(booking, actor.role, this.now());
    booking.status = "cancelled";
    await this.repo.saveBooking(booking);
    this.emit({ type: "cancelled", booking });
    return booking;
  }

  /** Moves a booking to another free time. The old time is given up only if the new one can be taken. */
  async reschedule(actor: Actor, id: string, start: Date): Promise<Booking> {
    const booking = await this.get(actor, id);
    return this.locked(booking.providerId, async () => {
      if (booking.status !== "confirmed") throw conflict(`A ${booking.status} booking cannot be moved.`);
      if (Number.isNaN(start.getTime())) throw invalid("The start time is not valid.");
      const free = await this.availability(booking.providerId, booking.serviceId, dayKey(start));
      if (!free.some((slot) => slot.getTime() === start.getTime())) throw conflict("That time is not free.");
      const length = booking.end.getTime() - booking.start.getTime();
      const moved = { ...booking, start, end: new Date(start.getTime() + length) };
      await this.repo.saveBooking(moved);
      return moved;
    });
  }

  async close(actor: Actor, id: string, outcome: "completed" | "no_show"): Promise<Booking> {
    if (actor.role === "customer") throw forbidden("Only staff can close a booking.");
    const booking = await this.get(actor, id);
    if (booking.status !== "confirmed") throw conflict(`A ${booking.status} booking cannot be closed.`);
    if (booking.start > this.now()) throw conflict("The appointment has not started yet.");
    booking.status = outcome;
    booking.feeCents = outcome === "no_show" ? booking.priceCents : 0;
    await this.repo.saveBooking(booking);
    return booking;
  }

  private async load(providerId: string, serviceId: string) {
    const provider: Provider | undefined = await this.repo.provider(providerId);
    if (!provider) throw notFound("Provider", providerId);
    const services = new Map<string, Service>((await this.repo.services()).map((s) => [s.id, s]));
    const service = services.get(serviceId);
    if (!service) throw notFound("Service", serviceId);
    return { provider, service, services };
  }

  private locked<T>(key: string, work: () => Promise<T>): Promise<T> {
    const next = (this.locks.get(key) ?? Promise.resolve()).then(work, work);
    this.locks.set(
      key,
      next.catch(() => undefined),
    );
    return next;
  }

  private emit(event: BookingEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}
