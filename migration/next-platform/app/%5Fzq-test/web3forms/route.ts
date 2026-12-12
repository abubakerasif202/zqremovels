import { publicQuoteConfig } from '../../../lib/public-quote-config.mjs';
import { mockQuoteEndpoint } from '../../../lib/public-quote-provider.mjs';

const origin = 'http://127.0.0.1:4616';
const options = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };

export async function POST(request: Request): Promise<Response> {
  const moving = publicQuoteConfig('moving');
  const clearance = publicQuoteConfig('clearance');
  if (process.env.VERCEL_TARGET_ENV || moving?.action !== mockQuoteEndpoint || clearance?.action !== mockQuoteEndpoint ||
      request.headers.get('Host') !== '127.0.0.1:4616' || request.headers.get('Origin') !== origin) {
    return new Response(null, { status: 404, headers: options });
  }
  if (!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) {
    return new Response(null, { status: 415, headers: options });
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return new Response(null, { status: 400, headers: options });
  }
  const email = form.get('email');
  const category = form.get('enquiry_type');
  const expected = category === 'moving' ? moving.fields : category === 'clearance' ? clearance.fields : null;
  if (!expected || form.get('access_key') !== expected.access_key || form.get('redirect') !== '/thank-you/' ||
      form.get('subject') !== expected.subject ||
      form.get('consent') !== 'yes' || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.test$/i.test(email)) {
    return new Response(null, { status: 400, headers: options });
  }
  return new Response(null, { status: 303, headers: { ...options, Location: '/thank-you/' } });
}
