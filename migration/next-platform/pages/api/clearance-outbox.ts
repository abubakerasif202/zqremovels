import type { NextApiRequest, NextApiResponse } from 'next';
import { legacyApisEnabled } from '../../lib/legacy-api-mode.mjs';

export const config = { maxDuration: 60, api: { bodyParser: false } };

export default async function route(req: NextApiRequest, res: NextApiResponse) {
  if (process.env.ZQ_BUNDLE_LEGACY_APIS !== '1' || !legacyApisEnabled(process.env)) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return res.status(404).end();
  }

  const { default: handle } = await import('../../../../api/clearance-outbox.js');
  return handle(req, res);
}
