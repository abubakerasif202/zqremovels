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

const handler = require("../api/operations-booking.js");
const id = "ab446ffe-8a89-47b5-9782-b622a63b5589";
const quote = {
  submission_id: id, name: "Private Name", phone: "0400000000", email: "private@example.test",
  pickup_suburb: "Private Street", dropoff_suburb: "Another Street", move_date: "2028-02-29",
};
const endpoint = "https://example.test/booking";

test("only real ISO dates reach preferredDate, with bounded fallback notes", () => {
  for (const move_date of [undefined, "", "  ", "28/12/2026", "2026-02-31", "2027-02-29", "x".repeat(200)]) {
    const body = buildOperationsBookingPayload({ ...quote, move_date }, id);
    assert.ok(!Object.hasOwn(body, "preferredDate"));
    assert.equal(body.accessNotes, "Unverified website request | Preferred date: " + (move_date?.trim().slice(0, 80) || "not supplied"));
  }
  assert.equal(buildOperationsBookingPayload(quote, id).preferredDate, quote.move_date);
});

function mockConfig(t) {
  t.mock.property(process, "env", { ZQ_OPERATIONS_BOOKING_URL: endpoint, ZQ_PUBLIC_BOOKING_SECRET: "private-secret" });
}

test("forward failures log only status or safe class and UUID once", async t => {
  mockConfig(t);
  const warn = t.mock.method(console, "warn", () => {});
  for (const reason of [503, "TimeoutError", "Error", "DateRequired"]) {
    const payload = reason === "DateRequired" ? { ...quote, move_date: "" } : quote;
    const send = t.mock.fn(async () => {
      if (reason === 503) return new Response("private", { status: 503 });
      throw new DOMException(JSON.stringify(quote), reason === "TimeoutError" ? reason : "private-secret");
    });
    assert.equal(await forwardQuoteToOperations(payload, id, send), null);
    assert.equal(send.mock.callCount(), reason === "DateRequired" ? 0 : 1);
    assert.equal(warn.mock.callCount(), 1);
    assert.deepEqual(warn.mock.calls[0].arguments, [JSON.stringify({ event: "operations_booking_failed", submission_id: id, reason })]);
    warn.mock.resetCalls();
  }
});

test("public copy gates, validates, limits and forwards a stable unverified request", async t => {
  mockConfig(t);
  const send = t.mock.method(globalThis, "fetch", async () => Response.json({ reference: "test" }));
  const host = "zqremovalsadelaide.com.au";
  async function request(body = quote, headers = {}, method = "POST", ip = "192.0.2.1") {
    const res = { end() {} };
    await handler({ method, body, headers: {
      host, origin: "https://" + host, "content-type": "application/json", "x-forwarded-for": ip, ...headers,
    } }, res);
    return res.statusCode;
  }
  assert.equal(await request(), 204);
  assert.equal(send.mock.callCount(), 0);
  process.env.ZQ_WEBSITE_COPY_ENABLED = "1";
  delete process.env.ZQ_OPERATIONS_BOOKING_URL;
  assert.equal(await request(), 204);
  Object.assign(process.env, { ZQ_OPERATIONS_BOOKING_URL: endpoint, VERCEL: "1", VERCEL_ENV: "preview", ZQ_CLEARANCE_MODE: "preview" });
  assert.equal(await request(), 204);
  delete process.env.VERCEL;
  assert.equal(await request(quote, {}, "GET"), 405);
  assert.equal(await request(quote, { origin: "https://example.test" }), 403);
  assert.equal(await request(quote, { "content-type": "text/plain" }), 415);
  assert.equal(await request("x".repeat(16385)), 413);
  for (const bad of [{ email: "invalid" }, { submission_id: "bad" }, { access_key: "bad" }, { name: "a".repeat(161) }]) {
    assert.equal(await request({ ...quote, ...bad }), 400);
  }
  assert.equal(await request(), 429);
  assert.equal(send.mock.callCount(), 0);
  for (let i = 0; i < 2; i++) {
    assert.equal(await request(JSON.stringify(quote), {}, "POST", "192.0.2.2"), 204);
    const sent = JSON.parse(send.mock.calls[i].arguments[1].body);
    assert.equal(sent.idempotencyKey, "web-" + id);
    assert.match(sent.accessNotes, /^Unverified website request/);
  }
});
