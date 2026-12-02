export type Role = "customer" | "provider" | "admin";

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Opening hours in minutes after midnight, UTC. */
export interface OpeningHours {
  weekday: Weekday;
  open: number;
  close: number;
}

export interface Provider {
  id: string;
  name: string;
  hours: OpeningHours[];
  /** Whole days (YYYY-MM-DD) the provider does not work. */
  daysOff: string[];
}

export interface Service {
  id: string;
  name: string;
  durationMinutes: number;
  /** Free time kept after an appointment. */
  bufferMinutes: number;
  priceCents: number;
}

export type BookingStatus = "confirmed" | "cancelled" | "completed" | "no_show";

export interface Booking {
  id: string;
  providerId: string;
  serviceId: string;
  customerId: string;
  start: Date;
  end: Date;
  status: BookingStatus;
  createdAt: Date;
  priceCents: number;
  feeCents: number;
}

export interface Actor {
  userId: string;
  role: Role;
}
