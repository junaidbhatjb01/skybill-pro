'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { collection, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import type { AirfareTicketFormValues } from '@/lib/schemas';

export type StoredAirfareTicket = AirfareTicketFormValues & { 
  id: string;
  createdAt: any; 
  updatedAt: any;
  agencyId: string;
};

interface AirfareContextType {
  tickets: StoredAirfareTicket[] | null;
  isLoading: boolean;
  addTicket: (ticket: AirfareTicketFormValues) => Promise<void>;
  bookSeats: (ticketId: string, seatCount: number) => Promise<boolean>;
}

const AirfareContext = createContext<AirfareContextType | undefined>(undefined);

export const AirfareProvider = ({ children }: { children: ReactNode }) => {
  const firestore = useFirestore();
  const { user } = useUser();

  const ticketsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'agencies', user.uid, 'air_tickets');
  }, [firestore, user]);

  const { data: tickets, isLoading } = useCollection<StoredAirfareTicket>(ticketsQuery);

  const addTicket = async (ticket: AirfareTicketFormValues) => {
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
    <AirfareContext.Provider value={{ tickets, isLoading, addTicket, bookSeats }}>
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
