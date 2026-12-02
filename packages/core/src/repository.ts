import type { Booking, Provider, Service } from "./model.js";

export interface Repository {
  provider(id: string): Promise<Provider | undefined>;
  providers(): Promise<Provider[]>;
  saveProvider(provider: Provider): Promise<void>;
  service(id: string): Promise<Service | undefined>;
  services(): Promise<Service[]>;
  saveService(service: Service): Promise<void>;
  booking(id: string): Promise<Booking | undefined>;
  bookings(filter?: BookingFilter): Promise<Booking[]>;
  saveBooking(booking: Booking): Promise<void>;
}

export interface BookingFilter {
  providerId?: string;
  customerId?: string;
  from?: Date;
  to?: Date;
}

export class MemoryRepository implements Repository {
  private readonly providerRows = new Map<string, Provider>();
  private readonly serviceRows = new Map<string, Service>();
  private readonly bookingRows = new Map<string, Booking>();

  async provider(id: string) {
    return this.providerRows.get(id);
  }

  async providers() {
    return [...this.providerRows.values()];
  }

  async saveProvider(provider: Provider) {
    this.providerRows.set(provider.id, structuredClone(provider));
  }

  async service(id: string) {
    return this.serviceRows.get(id);
  }

  async services() {
    return [...this.serviceRows.values()];
  }

  async saveService(service: Service) {
    this.serviceRows.set(service.id, structuredClone(service));
  }

  async booking(id: string) {
    const found = this.bookingRows.get(id);
    return found && structuredClone(found);
  }

  async bookings(filter: BookingFilter = {}) {
    return [...this.bookingRows.values()]
      .filter((b) => !filter.providerId || b.providerId === filter.providerId)
      .filter((b) => !filter.customerId || b.customerId === filter.customerId)
      .filter((b) => !filter.from || b.start >= filter.from)
      .filter((b) => !filter.to || b.start < filter.to)
      .sort((a, b) => a.start.getTime() - b.start.getTime())
      .map((b) => structuredClone(b));
  }

  async saveBooking(booking: Booking) {
    this.bookingRows.set(booking.id, structuredClone(booking));
  }
}
