
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect, useCallback } from 'react';
import type { BookingFormValues, PassengerDetailsFormValues } from '@/lib/schemas';
import { useSeries, type StoredSeriesTicket } from './SeriesContext';

const BOOKINGS_STORAGE_KEY = 'skybill_bookings';

export type StoredBooking = BookingFormValues & {
  id: string;
  bookingDate: string; // Stored as ISO string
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
  const [isLoading, setIsLoading] = useState(true);
  const { tickets } = useSeries();

  useEffect(() => {
    try {
      const storedBookings = window.localStorage.getItem(BOOKINGS_STORAGE_KEY);
      if (storedBookings) {
        setBookings(JSON.parse(storedBookings));
      }
    } catch (error) {
      console.error("Failed to load bookings from localStorage", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if(!isLoading) {
        try {
            window.localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
        } catch (error) {
            console.error("Failed to save bookings to localStorage", error);
        }
    }
  }, [bookings, isLoading]);


  const addBooking = async (booking: BookingFormValues): Promise<string> => {
    const newBooking: StoredBooking = {
      ...booking,
      id: crypto.randomUUID(),
      bookingDate: new Date().toISOString(),
    };
    setBookings(prev => [newBooking, ...prev]);
    return newBooking.id;
  };

  const getBookingById = useCallback((id: string): PopulatedBooking | undefined => {
    const booking = bookings.find(b => b.id === id);
    if (!booking) return undefined;

    const ticket = tickets.find(t => t.id === booking.ticketId);
    if (!ticket) return undefined;

    return {
      id: booking.id,
      bookingDate: new Date(booking.bookingDate),
      ticket,
      passengers: booking.passengers,
      searchData: booking.searchData,
    }
  }, [bookings, tickets]);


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
