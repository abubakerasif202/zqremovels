import { createMovingLocalPost } from '../../../lib/moving-local-post.mjs';
import { createLocalMovingDatabase } from '../../../lib/moving-postgres-local.mjs';

export const runtime = 'nodejs';
export const POST = createMovingLocalPost(createLocalMovingDatabase);
