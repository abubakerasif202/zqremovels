const { isIP } = require("node:net");
const { forwardQuoteToOperations } = require("../lib/server/operations-booking.js");
const { isQuoteLimited } = require("../lib/server/quote-rate-limit.js");
const { UUID } = require("../lib/server/quote-receipts.js");
const { isReviewPreview } = require("../lib/server/review-preview.js");

const MAX_BYTES = 16 * 1024;
const limits = {
  submission_id: 36, source_page: 200, name: 160, email: 254, phone: 40,
  pickup_suburb: 300, dropoff_suburb: 300, move_date: 100, move_scope: 100,
  crew_package: 200, property_type: 100, move_size: 100, pickup_access: 300,
  dropoff_access: 300, packing_required: 100, access_notes: 1500,
  move_details: 2000, inventory_special_items: 2000, attached_inventory: 2000,
};

function valid(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return false;
  for (const [key, value] of Object.entries(body)) {
    if (!Object.hasOwn(limits, key) || typeof value !== "string" || value.length > limits[key]) return false;
  }
  return UUID.test(body.submission_id)
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email || "")
    && ["name", "pickup_suburb", "dropoff_suburb"].every(key => body[key]?.trim().length >= 2)
    && (!body.phone || body.phone.trim().length >= 6)
    && (!body.source_page || /^\/(?!\/)[a-z0-9/-]*$/i.test(body.source_page));
}

module.exports = async function operationsBooking(req, res) {
  const finish = status => {
    res.statusCode = status;
    res.end();
  };
  // The existing quote bridge already has a production URL. Public copies require separate opt-in.
  if (process.env.ZQ_WEBSITE_COPY_ENABLED !== "1") return finish(204);
  if (!process.env.ZQ_OPERATIONS_BOOKING_URL?.trim() || isReviewPreview(process.env)) return finish(204);
  if (req.method !== "POST") return finish(405);
  const headers = req.headers;
  if (headers.origin !== "https://zqremovalsadelaide.com.au" || headers.host !== "zqremovalsadelaide.com.au") return finish(403);
  if (!/^application\/json(?:\s*;|$)/i.test(headers["content-type"] || "")) return finish(415);
  if (Number(headers["content-length"]) > MAX_BYTES) return finish(413);

  const address = headers["x-vercel-forwarded-for"] || headers["x-forwarded-for"] || req.socket?.remoteAddress;
  if (await isQuoteLimited("operations:" + (isIP(address) ? address : "unknown"))) return finish(429);

  let body;
  try {
    let raw = req.body;
    if (raw === undefined) {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += Buffer.byteLength(chunk);
        if (size > MAX_BYTES) return finish(413);
        chunks.push(Buffer.from(chunk));
      }
      raw = Buffer.concat(chunks);
    }
    if (Buffer.isBuffer(raw)) raw = raw.toString("utf8");
    if (Buffer.byteLength(typeof raw === "string" ? raw : JSON.stringify(raw)) > MAX_BYTES) return finish(413);
    body = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return finish(400);
  }
  if (!valid(body)) return finish(400);
  await forwardQuoteToOperations(body, body.submission_id);
  return finish(204);
};
