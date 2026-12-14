import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const {
  buildOperationsBookingPayload,
  forwardQuoteToOperations,
  mapPackageCode,
  mapServiceType,
} = require("../lib/server/operations-booking.js");

test("maps website quote payload cleanly to ZQ Operations booking request contract", () => {
  const body = buildOperationsBookingPayload(
    {
      pickup_suburb: "Norwood SA",
      dropoff_suburb: "Glenelg SA",
      crew_package: "2 Men + Truck — $82.50 / 30 min inc GST ($75 ex GST)",
      move_scope: "house-removal",
      property_type: "house",
      move_date: "2026-12-28",
      move_size: "3-bedroom",
      pickup_access: "ground-level",
      dropoff_access: "stairs",
      full_name: "Alex Rivera",
      phone: "0412 345 678",
      email: "Alex@Example.Test",
      move_details: "Two sofas and a fridge",
      source_page: "/contact-us/",
    },
    "sub-12345678",
  );
  assert.equal(body.serviceType, "residential");
  assert.equal(body.packageCode, "large2");
  assert.equal(body.customerEmail, "alex@example.test");
  assert.equal(body.idempotencyKey, "web-sub-12345678");
  assert.equal(body.preferredDate, "2026-12-28");
  assert.match(body.accessNotes, /Pickup access: ground-level/);
  assert.match(body.inventorySummary, /Two sofas/);
});

test("maps clearance and office scopes accurately", () => {
  assert.equal(mapServiceType({ move_scope: "office-relocation" }), "office");
  assert.equal(mapServiceType({ move_scope: "property-clearance" }), "clearance");
  assert.equal(mapPackageCode({ crew_package: "3 Men + Large Truck ($178/hr)" }), "large3");
  assert.equal(mapPackageCode({ crew_package: "Small Truck ($130/hr)" }), "small");
});

test("forwards to Operations API when configured and degrades gracefully on failure", async () => {
  const prevUrl = process.env.ZQ_OPERATIONS_BOOKING_URL;
  process.env.ZQ_OPERATIONS_BOOKING_URL = "https://zqremovalsadelaide.site/api/public/booking-requests";
  try {
    const okResult = await forwardQuoteToOperations(
      {
        pickup_suburb: "Adelaide",
        dropoff_suburb: "Unley",
        full_name: "Jordan Lee",
        email: "jordan@example.test",
        move_date: "2026-12-29",
        crew_package: "Small Truck ($130/hr)",
      },
      "sub-99999999",
      async () =>
        new Response(JSON.stringify({ ok: true, reference: "ZQ-REQ-20261215-ABCDEF", status: "new" }), {
          status: 201,
        }),
    );
    assert.deepEqual(okResult, { reference: "ZQ-REQ-20261215-ABCDEF", status: "new" });

    const failResult = await forwardQuoteToOperations(
      {
        pickup_suburb: "Adelaide",
        dropoff_suburb: "Unley",
        full_name: "Jordan Lee",
        email: "jordan@example.test",
      },
      "sub-88888888",
      async () => {
        throw new Error("Network down");
      },
    );
    assert.equal(failResult, null);
  } finally {
    if (prevUrl === undefined) delete process.env.ZQ_OPERATIONS_BOOKING_URL;
    else process.env.ZQ_OPERATIONS_BOOKING_URL = prevUrl;
  }
});
