'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { collection, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import type { SeriesTicketFormValues } from '@/lib/schemas';

export type StoredSeriesTicket = SeriesTicketFormValues & { 
  id: string;
  createdAt: any; 
  updatedAt: any;
  agencyId: string;
};

interface SeriesContextType {
  tickets: StoredSeriesTicket[] | null;
  isLoading: boolean;
  addTicket: (ticket: SeriesTicketFormValues) => Promise<void>;
  bookSeats: (ticketId: string, seatCount: number) => Promise<boolean>;
}

const SeriesContext = createContext<SeriesContextType | undefined>(undefined);

export const SeriesProvider = ({ children }: { children: ReactNode }) => {
  const firestore = useFirestore();
  const { user } = useUser();

  const ticketsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'agencies', user.uid, 'air_tickets');
  }, [firestore, user]);

  const { data: tickets, isLoading } = useCollection<StoredSeriesTicket>(ticketsQuery);

  const addTicket = async (ticket: SeriesTicketFormValues) => {
    if (!firestore || !user) {
      throw new Error('User or Firestore is not available.');
    }
    const collectionRef = collection(firestore, 'agencies', user.uid, 'air_tickets');
    await addDoc(collectionRef, {
      ...ticket,
      agencyId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  };

  const bookSeats = async (ticketId: string, seatCount: number): Promise<boolean> => {
     if (!firestore || !user || !tickets) {
      console.error('Firestore, user, or tickets not available for booking.');
      return false;
    }

    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket || ticket.seats < seatCount) {
      console.error('Ticket not found or insufficient seats.');
      return false;
    }
    
    try {
      const docRef = doc(firestore, 'agencies', user.uid, 'air_tickets', ticketId);
      const updatedSeats = ticket.seats - seatCount;
      const newStatus = updatedSeats === 0 ? 'sold' : ticket.status;

      await updateDoc(docRef, {
        seats: updatedSeats,
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
      
      return true;
    } catch (error) {
      console.error("Error booking seats: ", error);
      return false;
    }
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
