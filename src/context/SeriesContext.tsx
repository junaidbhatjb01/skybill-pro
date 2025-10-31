'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { SeriesTicketFormValues } from '@/lib/schemas';

export type StoredSeriesTicket = SeriesTicketFormValues & { 
  id: string;
  createdAt: Date; 
  updatedAt: Date;
  agencyId: string;
  initialSeats?: number;
};

interface SeriesContextType {
  tickets: StoredSeriesTicket[];
  isLoading: boolean;
  addTicket: (ticket: SeriesTicketFormValues) => void;
  bookSeats: (ticketId: string, seatCount: number) => boolean;
}

const SeriesContext = createContext<SeriesContextType | undefined>(undefined);

export const SeriesProvider = ({ children }: { children: ReactNode }) => {
  const [tickets, setTickets] = useState<StoredSeriesTicket[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const addTicket = (ticket: SeriesTicketFormValues) => {
    const newTicket: StoredSeriesTicket = {
      ...ticket,
      id: crypto.randomUUID(),
      agencyId: 'local-user', // Placeholder
      createdAt: new Date(),
      updatedAt: new Date(),
      initialSeats: ticket.seats,
    };
    setTickets(prevTickets => [...prevTickets, newTicket]);
  };

  const bookSeats = (ticketId: string, seatCount: number): boolean => {
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket || ticket.seats < seatCount) {
      console.error('Ticket not found or insufficient seats.');
      return false;
    }
    
    const updatedSeats = ticket.seats - seatCount;
    const newStatus = updatedSeats === 0 ? 'sold' : ticket.status;

    setTickets(prevTickets => 
      prevTickets.map(t => 
        t.id === ticketId 
          ? { ...t, seats: updatedSeats, status: newStatus, updatedAt: new Date() } 
          : t
      )
    );
    
    return true;
  };

  return (
    <SeriesContext.Provider value={{ tickets, isLoading, addTicket, bookSeats }}>
      {children}
    </SeriesContext.Provider>
  );
};

export const useSeries = () => {
  const context = useContext(SeriesContext);
  if (context === undefined) {
    throw new Error('useSeries must be used within a SeriesProvider');
  }
  return context;
};
