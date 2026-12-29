import { Booking, PRICES } from '../types';

export function totalPrice({ trip, passengers }: Booking): number {
  const oneWay = passengers.reduce(
    (sum, { ticket }) => sum + PRICES[ticket],
    0,
  );
  return trip.roundTrip ? oneWay * 2 : oneWay;
}
