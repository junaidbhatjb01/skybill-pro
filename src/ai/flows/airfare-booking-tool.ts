'use server';

/**
 * @fileOverview An airfare booking AI agent.
 *
 * - airfareBookingTool - A function that handles the airfare booking process.
 * - AirfareBookingToolInput - The input type for the airfareBookingTool function.
 * - AirfareBookingToolOutput - The return type for the airfareBookingTool function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AirfareBookingToolInputSchema = z.object({
  departureCity: z.string().describe('The city of departure.'),
  arrivalCity: z.string().describe('The city of arrival.'),
  departureDate: z.string().describe('The date of departure (YYYY-MM-DD).'),
  returnDate: z.string().describe('The date of return (YYYY-MM-DD), or null for one-way flights.'),
  numberOfPassengers: z.number().describe('The number of passengers.'),
  cabinClass: z.enum(['economy', 'business', 'first']).describe('The desired cabin class.'),
});
export type AirfareBookingToolInput = z.infer<typeof AirfareBookingToolInputSchema>;

const AirfareBookingToolOutputSchema = z.object({
  flightDetails: z.array(
    z.object({
      airline: z.string().describe('The name of the airline.'),
      flightNumber: z.string().describe('The flight number.'),
      departureTime: z.string().describe('The departure time (HH:MM).'),
      arrivalTime: z.string().describe('The arrival time (HH:MM).'),
      price: z.number().describe('The price of the ticket in INR.'),
    })
  ).describe('An array of available flight options.'),
  ticketIssueConfirmation: z.string().describe('Confirmation message for ticket issuance.'),
});
export type AirfareBookingToolOutput = z.infer<typeof AirfareBookingToolOutputSchema>;

export async function airfareBookingTool(input: AirfareBookingToolInput): Promise<AirfareBookingToolOutput> {
  return airfareBookingToolFlow(input);
}

const prompt = ai.definePrompt({
  name: 'airfareBookingToolPrompt',
  input: {schema: AirfareBookingToolInputSchema},
  output: {schema: AirfareBookingToolOutputSchema},
  prompt: `You are an expert travel agent specializing in booking airfares.

You will use the provided booking details to find available flights and issue tickets.
All prices should be in Indian Rupees (INR).

Booking Details:
Departure City: {{{departureCity}}}
Arrival City: {{{arrivalCity}}}
Departure Date: {{{departureDate}}}
Return Date: {{#if returnDate}}{{{returnDate}}}{{else}}One-way{{/if}}
Number of Passengers: {{{numberOfPassengers}}}
Cabin Class: {{{cabinClass}}}

Based on these details, find available flights and provide the flight details.
Then, confirm the ticket issuance.

Ensure that the flight details are accurate and the ticket issuance confirmation is clear.
`,config: {
    safetySettings: [
      {
        category: 'HARM_CATEGORY_HATE_SPEECH',
        threshold: 'BLOCK_ONLY_HIGH',
      },
      {
        category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
        threshold: 'BLOCK_NONE',
      },
      {
        category: 'HARM_CATEGORY_HARASSMENT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE',
      },
      {
        category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
        threshold: 'BLOCK_LOW_AND_ABOVE',
      },
    ],
  },
});

const airfareBookingToolFlow = ai.defineFlow(
  {
    name: 'airfareBookingToolFlow',
    inputSchema: AirfareBookingToolInputSchema,
    outputSchema: AirfareBookingToolOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
