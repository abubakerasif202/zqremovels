import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createLocalBookingDatabase } from '../../lib/booking-local-postgres';
import { BookingRehearsal } from './rehearsal';

export const metadata: Metadata = {
  title: 'Local booking rehearsal',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default function BookingPage() {
  if (!createLocalBookingDatabase()) notFound();
  return <>
    <p className="eyebrow">Internal fixture • Australia/Adelaide</p>
    <h1>Moving booking rehearsal</h1>
    <p>This exercises synthetic resource holds only. It does not book a real crew, take payment or send notifications.</p>
    <BookingRehearsal />
  </>;
}
