'use client';

import React, { createContext, useContext, useState, ReactNode, useMemo } from 'react';
import type { BookingFormValues, PassengerDetailsFormValues } from '@/lib/schemas';
import { useSeries, type StoredSeriesTicket } from './SeriesContext';

export type StoredBooking = BookingFormValues & {
  id: string;
  bookingDate: Date;
};

export type PopulatedBooking = {
  id: string;
  bookingDate: Date;
  ticket: StoredSeriesTicket;
  passengers: PassengerDetailsFormValues[];
  searchData: StoredBooking['searchData'];
}


interface BookingContextType {
  bookings: StoredBooking[];
  isLoading: boolean;
  addBooking: (booking: BookingFormValues) => Promise<string>;
  getBookingById: (id: string) => PopulatedBooking | undefined;
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export const BookingProvider = ({ children }: { children: ReactNode }) => {
  const [bookings, setBookings] = useState<StoredBooking[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { tickets } = useSeries();

  const addBooking = async (booking: BookingFormValues): Promise<string> => {
    const newBooking: StoredBooking = {
      ...booking,
      id: crypto.randomUUID(),
      bookingDate: new Date(),
    };
    setBookings(prev => [newBooking, ...prev]);
    return newBooking.id;
  };

  const getBookingById = (id: string): PopulatedBooking | undefined => {
    const booking = bookings.find(b => b.id === id);
    if (!booking) return undefined;

    const ticket = tickets.find(t => t.id === booking.ticketId);
    if (!ticket) return undefined;

    return {
      id: booking.id,
      bookingDate: booking.bookingDate,
      ticket,
      passengers: booking.passengers,
      searchData: booking.searchData,
    }
  }


  return (
    <BookingContext.Provider value={{ bookings, isLoading, addBooking, getBookingById }}>
      {children}
    </BookingContext.Provider>
  );
};

export const useBookings = () => {
  const context = useContext(BookingContext);
  if (context === undefined) {
    throw new Error('useBookings must be used within a BookingProvider');
  }
  return context;
};
