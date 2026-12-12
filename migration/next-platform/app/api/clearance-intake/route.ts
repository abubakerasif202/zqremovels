import { createLocalClearanceDatabase } from '../../../lib/clearance-postgres-local.mjs';
import { createClearanceLocalPost } from '../../../lib/clearance-local-post.mjs';

export const runtime = 'nodejs';
export const POST = createClearanceLocalPost(createLocalClearanceDatabase);
