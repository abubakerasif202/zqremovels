import { createLocalBookingDatabase } from '../../../lib/booking-local-postgres';
import { createBookingLocalPost } from '../../../lib/booking-local-post';

export const runtime = 'nodejs';
export const POST = createBookingLocalPost(createLocalBookingDatabase);
