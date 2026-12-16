/**
 * Server-to-server bridge forwarding validated quote/booking requests from
 * zqremovalsadelaide.com.au (api/quote.js) into ZQ Operations
 * (POST https://zqremovalsadelaide.site/api/public/booking-requests).
 *
 * Non-blocking and idempotent: never breaks Web3Forms delivery if Operations
 * is unconfigured or temporarily unreachable.
 */

const { UUID } = require("./quote-receipts.js");
const { isReviewPreview } = require("./review-preview.js");

function mapServiceType(payload) {
  const raw = String(payload.move_scope || payload.move_type || "").toLowerCase();
  if (raw.includes("office") || raw.includes("commercial")) return "office";
  if (raw.includes("interstate")) return "interstate";
  if (raw.includes("clearance") || raw.includes("estate")) return "clearance";
  if (raw.includes("furniture") || raw.includes("single") || raw.includes("piano")) return "furniture";
  return "residential";
}

function mapPackageCode(payload) {
  const raw = String(payload.crew_package || "").toLowerCase();
  if (raw.includes("3 men") || raw.includes("3 movers") || raw.includes("178") || raw.includes("89")) return "large3";
  if (raw.includes("2 men") || raw.includes("2 movers") || raw.includes("150") || raw.includes("75") || raw.includes("82.50")) return "large2";
  if (raw.includes("small") || raw.includes("130") || raw.includes("65") || raw.includes("71.50")) return "small";
  return "assessment";
}

function buildOperationsBookingPayload(payload, submissionId) {
  const serviceType = mapServiceType(payload);
  const pickupAddress = String(payload.pickup_suburb || "").trim();
  const deliveryAddress = String(payload.dropoff_suburb || payload.delivery_suburb || "").trim();
  const customerName = String(payload.full_name || payload.name || "").trim();
  const customerEmail = String(payload.email || "").trim().toLowerCase();
  const customerPhone = String(payload.phone || "").trim();

  if (!customerName || !customerEmail || !pickupAddress || (!deliveryAddress && serviceType !== "clearance")) {
    return null;
  }

  const rawDate = String(payload.preferred_move_date || payload.move_date || "").trim();
  const validDate = /^(?!0000)\d{4}-\d{2}-\d{2}$/.test(rawDate)
    && Number.isFinite(Date.parse(rawDate))
    && new Date(rawDate).toISOString().slice(0, 10) === rawDate;

  const accessParts = [
    "Unverified website request",
    validDate ? "" : `Preferred date: ${rawDate.slice(0, 80) || "not supplied"}`,
    payload.property_type ? `Property: ${payload.property_type}` : "",
    payload.move_size ? `Size: ${payload.move_size}` : "",
    payload.pickup_access ? `Pickup access: ${payload.pickup_access}` : "",
    payload.dropoff_access ? `Delivery access: ${payload.dropoff_access}` : "",
    payload.packing_required ? `Packing: ${payload.packing_required}` : "",
    payload.access_notes ? String(payload.access_notes) : "",
  ].filter(Boolean);

  const inventoryParts = [
    payload.move_details ? String(payload.move_details) : "",
    payload.inventory_special_items ? String(payload.inventory_special_items) : "",
    payload.attached_inventory ? String(payload.attached_inventory) : "",
  ].filter(Boolean);

  return {
    ...(submissionId ? { idempotencyKey: `web-${submissionId}` } : {}),
    serviceType,
    customerName,
    customerEmail,
    ...(customerPhone ? { customerPhone } : {}),
    pickupAddress,
    deliveryAddress: deliveryAddress || "Property clearance — on-site assessment",
    ...(validDate ? { preferredDate: rawDate } : {}),
    accessNotes: accessParts.join(" | ").slice(0, 1500),
    inventorySummary: inventoryParts.join(" | ").slice(0, 2000),
    packageCode: serviceType === "clearance" ? "assessment" : mapPackageCode(payload),
    sourcePage: String(payload.source_page || "/contact-us/").slice(0, 200),
  };
}

async function forwardQuoteToOperations(payload, submissionId, fetcher = globalThis.fetch) {
  const endpoint = process.env.ZQ_OPERATIONS_BOOKING_URL?.trim();
  if (!endpoint || isReviewPreview(process.env)) return null;

  function failure(reason) {
    console.warn(JSON.stringify({
      event: "operations_booking_failed",
      submission_id: UUID.test(submissionId) ? submissionId : null,
      reason,
    }));
    return null;
  }

  let target;
  try {
    target = new URL(endpoint);
    if (target.protocol !== "https:" && !(process.env.NODE_ENV === "development" && target.hostname === "localhost")) {
      return failure("ConfigurationError");
    }
  } catch {
    return failure("ConfigurationError");
  }

  const body = buildOperationsBookingPayload(payload, submissionId);
  if (!body) return failure("ValidationError");
  // Operations currently requires a date. Remove this guard when intake accepts omission.
  if (!body.preferredDate) return failure("DateRequired");

  const secret = process.env.ZQ_PUBLIC_BOOKING_SECRET?.trim();
  try {
    const response = await fetcher(target.href, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
      headers: {
        "Content-Type": "application/json",
        Origin: "https://zqremovalsadelaide.com.au",
        ...(secret ? { "X-ZQ-Intake-Key": secret } : {}),
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) return failure(response.status);
    const data = await response.json();
    return typeof data?.reference === "string" ? { reference: data.reference, status: data.status } : failure("InvalidResponse");
  } catch (error) {
    const known = ["TimeoutError", "AbortError", "TypeError", "SyntaxError"];
    return failure(known.includes(error?.name) ? error.name : "Error");
  }
}

module.exports = {
  buildOperationsBookingPayload,
  forwardQuoteToOperations,
  mapPackageCode,
  mapServiceType,
};
