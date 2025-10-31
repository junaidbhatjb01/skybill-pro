import { z } from 'zod';

export const flightBookingSchema = z.object({
  departureCity: z.string().min(1, 'Departure city is required.'),
  arrivalCity: z.string().min(1, 'Arrival city is required.'),
  departureDate: z.date({
    required_error: 'Departure date is required.',
  }),
  returnDate: z.date().optional().nullable(),
  numberOfPassengers: z.coerce.number().int().min(1, 'At least one passenger is required.'),
  cabinClass: z.enum(['economy', 'business', 'first']),
});

export type FlightBookingFormValues = z.infer<typeof flightBookingSchema>;
