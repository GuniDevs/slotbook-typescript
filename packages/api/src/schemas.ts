import { z } from "zod";

const id = z.string().regex(/^[A-Za-z0-9-]{1,40}$/);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const availabilityQuery = z.object({ providerId: id, serviceId: id, day });

export const newBooking = z.object({ providerId: id, serviceId: id, start: z.string().datetime() });

export const closeBooking = z.object({ outcome: z.enum(["completed", "no_show"]) });

export const newService = z.object({
  id,
  name: z.string().min(1).max(80),
  durationMinutes: z.number().int().min(5).max(480),
  bufferMinutes: z.number().int().min(0).max(120),
  priceCents: z.number().int().min(0),
});

export const newProvider = z.object({
  id,
  name: z.string().min(1).max(80),
  hours: z
    .array(
      z
        .object({
          weekday: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]),
          open: z.number().int().min(0).max(1440),
          close: z.number().int().min(0).max(1440),
        })
        .refine((h) => h.open < h.close, "Opening must be before closing."),
    )
    .max(21),
  daysOff: z.array(day).max(366).default([]),
});

export const reportQuery = z.object({ from: day, to: day });
