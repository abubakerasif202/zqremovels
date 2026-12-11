import type { NextApiRequest, NextApiResponse } from 'next';
import { legacyApisEnabled } from '../../lib/legacy-api-mode.mjs';

export const config = { api: { bodyParser: { sizeLimit: '16kb' } } };

export default async function route(req: NextApiRequest, res: NextApiResponse) {
  if (process.env.ZQ_BUNDLE_LEGACY_APIS !== '1' || !legacyApisEnabled(process.env)) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return res.status(404).end();
  }

  const { default: handle } = await import('../../../../api/clearance-lookup.js');
  return handle(req, res);
}
