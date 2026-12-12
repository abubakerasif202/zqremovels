import { Buffer } from 'node:buffer';
import type { NextApiRequest, NextApiResponse } from 'next';
import { legacyApisEnabled } from '../../lib/legacy-api-mode.mjs';

export const config = { api: { bodyParser: false } };
const maximumBodyBytes = 16 * 1024;

async function readLookupBody(req: NextApiRequest): Promise<string> {
  if (Number(req.headers['content-length']) > maximumBodyBytes) throw new Error('Lookup body too large');
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += bytes.length;
    if (total > maximumBodyBytes) throw new Error('Lookup body too large');
    chunks.push(bytes);
  }
  return Buffer.concat(chunks, total).toString('utf8');
}

export default async function route(req: NextApiRequest, res: NextApiResponse) {
  if (process.env.ZQ_BUNDLE_LEGACY_APIS !== '1' || !legacyApisEnabled(process.env)) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return res.status(404).end();
  }

  const { default: handle } = await import('../../../../api/clearance-lookup.js');
  return handle.handleWithBodyReader(req, res, () => readLookupBody(req));
}
