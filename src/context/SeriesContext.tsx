
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { SeriesTicketFormValues } from '@/lib/schemas';

const TICKETS_STORAGE_KEY = 'skybill_tickets';

export type StoredSeriesTicket = SeriesTicketFormValues & { 
  id: string;
  createdAt: string; // Stored as ISO string
  updatedAt: string; // Stored as ISO string
  agencyId: string;
  creatorId: string; // ID of the user who created it
  initialSeats?: number;
  purchaseDate: string; // Stored as ISO string
};

interface SeriesContextType {
  tickets: StoredSeriesTicket[];
  isLoading: boolean;
  addTicket: (ticket: SeriesTicketFormValues) => void;
  deleteTicket: (ticketId: string) => void;
  bookSeats: (ticketId: string, seatCount: number) => boolean;
}

const SeriesContext = createContext<SeriesContextType | undefined>(undefined);

export const SeriesProvider = ({ children }: { children: ReactNode }) => {
  const [tickets, setTickets] = useState<StoredSeriesTicket[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const storedTickets = window.localStorage.getItem(TICKETS_STORAGE_KEY);
      if (storedTickets) {
        setTickets(JSON.parse(storedTickets));
      }
    } catch (error) {
      console.error("Failed to load tickets from localStorage", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if(!isLoading) {
        try {
            window.localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(tickets));
        } catch (error) {
            console.error("Failed to save tickets to localStorage", error);
        }
    }
  }, [tickets, isLoading]);


  const addTicket = (ticket: SeriesTicketFormValues) => {
    const newTicket: StoredSeriesTicket = {
      ...ticket,
      id: crypto.randomUUID(),
      agencyId: 'local-user', // This should be replaced with the actual agencyId
      creatorId: 'local-user', // Set the creator's ID
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      purchaseDate: ticket.purchaseDate.toISOString(),
      initialSeats: ticket.seats,
    };
    setTickets(prevTickets => [...prevTickets, newTicket]);
  };

  const deleteTicket = (ticketId: string) => {
    setTickets(prevTickets => prevTickets.filter(t => t.id !== ticketId));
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
          ? { ...t, seats: updatedSeats, status: newStatus, updatedAt: new Date().toISOString() } 
          : t
      )
    );
    
    return true;
  };

  return (
    <SeriesContext.Provider value={{ tickets, isLoading, addTicket, deleteTicket, bookSeats }}>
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
