import { z } from 'zod';
import { Timestamp } from 'firebase/firestore';

export const flightBookingSchema = z.object({
  departureCity: z.string().min(1, 'Departure city is required.'),
  arrivalCity: z.string().min(1, 'Arrival city is required.'),
  departureDate: z.union([z.date(), z.custom<Timestamp>()]).refine(val => val !== null, { message: 'Departure date is required.' }),
  returnDate: z.union([z.date(), z.custom<Timestamp>()]).optional().nullable(),
  numberOfPassengers: z.coerce.number().int().min(1, 'At least one passenger is required.'),
  cabinClass: z.enum(['economy', 'business', 'first']),
});

export type FlightBookingFormValues = z.infer<typeof flightBookingSchema>;

export const passengerDetailsSchema = z.object({
  name: z.string().min(1, 'Name is required.'),
  email: z.string().email('Invalid email address.'),
  contact: z.string().min(1, 'Contact number is required.'),
});

export type PassengerDetailsFormValues = z.infer<typeof passengerDetailsSchema>;

export const passengersFormSchema = z.object({
  passengers: z.array(passengerDetailsSchema).min(1, 'At least one passenger is required.'),
});
export type PassengersFormValues = z.infer<typeof passengersFormSchema>;


export const customerSchema = z.object({
  name: z.string().min(1, 'Name is required.'),
  contact: z.string().min(1, 'Contact number is required.'),
  email: z.string().email('Invalid email address.'),
  passportNumber: z.string().optional(),
});

export type CustomerFormValues = z.infer<typeof customerSchema>;

export const seriesTicketSchema = z.object({
  airline: z.string().min(1, 'Airline is required.'),
  ticketNumber: z.string().min(1, 'Ticket number is required.'),
  purchaseDate: z.union([z.date(), z.custom<Timestamp>()]).refine(val => val !== null, { message: 'Purchase date is required.' }),
  costPrice: z.coerce.number().min(0, 'Cost price must be non-negative.'),
  markup: z.coerce.number().min(0, 'Markup must be non-negative.').optional().default(0),
  sellingPrice: z.coerce.number().min(0, 'Selling price must be non-negative.'),
  status: z.enum(['available', 'sold', 'refunded']),
  sector: z.string().min(1, "Sector is required.").transform(val => val.toUpperCase()),
  departureTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Invalid time format (HH:MM)"),
  arrivalTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Invalid time format (HH:MM)"),
  seats: z.coerce.number().int().min(0, "Seat count must be non-negative."),
});

export type SeriesTicketFormValues = z.infer<typeof seriesTicketSchema>;

export const invoiceItemSchema = z.object({
  inventoryItemId: z.string().optional(),
  description: z.string().min(1, 'Description is required.'),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').default(1),
  price: z.coerce.number().min(0, 'Price must be non-negative.'),
  amount: z.coerce.number().min(0, 'Amount must be non-negative.'),
});

export const invoiceSchema = z.object({
  customer: z.string().min(1, 'Customer is required.'),
  invoiceDate: z.union([z.date(), z.custom<Timestamp>()]).refine(val => val !== null, { message: 'Invoice date is required.' }),
  dueDate: z.union([z.date(), z.custom<Timestamp>()]).optional(),
  gstNumber: z.string().optional(),
  items: z.array(invoiceItemSchema).min(1, 'At least one item is required.'),
  status: z.enum(['draft', 'sent', 'paid', 'partially-paid', 'overdue']),
  paymentMethod: z.enum(['cash', 'upi', 'bank_transfer', 'other']).optional(),
  igst: z.coerce.number().min(0).optional(),
  cgst: z.coerce.number().min(0).optional(),
  sgst: z.coerce.number().min(0).optional(),
  amountPaid: z.coerce.number().min(0, 'Amount paid must be non-negative.').optional().default(0),
});

export type InvoiceFormValues = z.infer<typeof invoiceSchema>;
export type InvoiceItemFormValues = z.infer<typeof invoiceItemSchema>;


export const agencySettingsSchema = z.object({
  companyName: z.string().min(1, 'Company name is required.'),
  companyEmail: z.string().email('Invalid email address.').optional().or(z.literal('')),
  companyPhone: z.string().optional(),
  companyAddress: z.string().optional(),
  logo: z.string().optional(),
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  ifscCode: z.string().optional(),
  qrCodeImage: z.string().optional(),
  theme: z.enum(['forest', 'ocean', 'sunset', 'midnight']).default('forest').optional(),
  template: z.enum(['modern', 'classic', 'creative']).default('modern').optional(),
  role: z.string().optional(), // Added role for agency document
});

export type AgencySettingsFormValues = z.infer<typeof agencySettingsSchema>;

export const inventoryItemSchema = z.object({
  name: z.string().min(1, 'Item name is required.'),
  description: z.string().optional(),
  quantity: z.coerce.number().int().min(0, 'Quantity must be a non-negative integer.'),
  costPrice: z.coerce.number().min(0, 'Cost price must be non-negative.'),
  sellingPrice: z.coerce.number().min(0, 'Selling price must be non-negative.'),
});

export type InventoryItemFormValues = z.infer<typeof inventoryItemSchema>;

export const bookingSchema = z.object({
  ticketId: z.string(),
  passengers: z.array(passengerDetailsSchema),
  searchData: flightBookingSchema.pick({
    departureCity: true,
    arrivalCity: true,
    departureDate: true,
  }),
  bookingDate: z.custom<Timestamp>(),
});

export type BookingFormValues = z.infer<typeof bookingSchema>;

export const staffSchema = z.object({
    name: z.string().min(1, 'Name is required.'),
    email: z.string().email('Invalid email address.'),
    password: z.string().min(6, 'Password must be at least 6 characters.'),
    role: z.enum(['staff', 'admin']),
    salary: z.coerce.number().min(0, 'Salary must be a non-negative number.').optional(),
});

export type StaffFormValues = z.infer<typeof staffSchema>;
export type StoredUser = StaffFormValues & { id: string };

export const expenseSchema = z.object({
  description: z.string().min(1, 'Description is required.'),
  amount: z.coerce.number().min(0.01, 'Amount must be greater than zero.'),
  category: z.enum(['office', 'salary', 'utilities', 'travel', 'other']),
  expenseDate: z.union([z.date(), z.custom<Timestamp>()]).refine(val => val !== null, { message: 'Expense date is required.' }),
});

export type ExpenseFormValues = z.infer<typeof expenseSchema>;

// Stored types (with ID and Timestamps)
export type StoredCustomer = CustomerFormValues & { id: string };
export type StoredSeriesTicket = SeriesTicketFormValues & { id: string; createdAt: Timestamp; updatedAt: Timestamp; };
export type StoredInvoice = InvoiceFormValues & { id: string, invoiceDate: Timestamp; dueDate?: Timestamp; };
export type StoredInventoryItem = InventoryItemFormValues & { id: string };
export type StoredBooking = BookingFormValues & { id: string; };
export type StoredExpense = ExpenseFormValues & { id: string };
