'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { AirfareTicketFormValues } from '@/lib/schemas';

// The ID is now a string to match the ticket number for easier lookup
export type StoredAirfareTicket = AirfareTicketFormValues & { id: string };

interface AirfareContextType {
  tickets: StoredAirfareTicket[];
  addTicket: (ticket: AirfareTicketFormValues) => void;
  bookSeats: (ticketId: string, seatCount: number) => boolean;
}

const AirfareContext = createContext<AirfareContextType | undefined>(undefined);

export const AirfareProvider = ({ children }: { children: ReactNode }) => {
  const [tickets, setTickets] = useState<StoredAirfareTicket[]>([]);

  const addTicket = (ticket: AirfareTicketFormValues) => {
    // Using ticketNumber as the unique ID
    const newTicket = { ...ticket, id: ticket.ticketNumber };
    setTickets(prevTickets => [...prevTickets, newTicket]);
  };

  const bookSeats = (ticketId: string, seatCount: number): boolean => {
    let success = false;
    setTickets(prevTickets => {
      const newTickets = prevTickets.map(ticket => {
        if (ticket.id === ticketId && ticket.seats >= seatCount) {
          success = true;
          const updatedSeats = ticket.seats - seatCount;
          return {
            ...ticket,
            seats: updatedSeats,
            status: updatedSeats === 0 ? 'sold' : ticket.status,
          };
        }
        return ticket;
      });
      return newTickets;
    });
    return success;
  };

  return (
    <AirfareContext.Provider value={{ tickets, addTicket, bookSeats }}>
      {children}
    </AirfareContext.Provider>
  );
};

export const useAirfare = () => {
  const context = useContext(AirfareContext);
  if (context === undefined) {
    throw new Error('useAirfare must be used within an AirfareProvider');
  }
  return context;
};
