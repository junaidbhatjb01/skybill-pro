'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { AirfareTicketFormValues } from '@/lib/schemas';

interface AirfareContextType {
  tickets: (AirfareTicketFormValues & { id: number })[];
  addTicket: (ticket: AirfareTicketFormValues) => void;
}

const AirfareContext = createContext<AirfareContextType | undefined>(undefined);

export const AirfareProvider = ({ children }: { children: ReactNode }) => {
  const [tickets, setTickets] = useState<(AirfareTicketFormValues & { id: number })[]>([]);
  const [nextId, setNextId] = useState(0);

  const addTicket = (ticket: AirfareTicketFormValues) => {
    setTickets(prevTickets => [...prevTickets, { ...ticket, id: nextId }]);
    setNextId(prevId => prevId + 1);
  };

  return (
    <AirfareContext.Provider value={{ tickets, addTicket }}>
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
