import { test } from "node:test";
import assert from "node:assert/strict";
import { maskText, maskObject, findPii, verhoeff, luhn } from "../src/index.js";

// 2345 6789 0124 is made up but passes Verhoeff, 4111... is the usual test Visa
const AADHAAR = "2345 6789 0124";
const CARD = "4111 1111 1111 1111";

test("checksums", () => {
  assert.equal(verhoeff("234567890124"), true);
  assert.equal(verhoeff("234567890123"), false);
  assert.equal(luhn("4111111111111111"), true);
  assert.equal(luhn("4111111111111112"), false);
});

test("emails keep their domain", () => {
  assert.equal(maskText("mail rahul.k@example.com now"), "mail r***@example.com now");
});

test("upi ids", () => {
  assert.equal(maskText("pay to shop99@okaxis"), "pay to s***@okaxis");
});

test("phone numbers keep the last two digits", () => {
  assert.equal(maskText("call 9876543210"), "call ********10");
  assert.equal(maskText("call +91 98765 43210"), "call +** ***** ***10");
});

test("aadhaar only when the checksum passes", () => {
  assert.equal(maskText(`id ${AADHAAR}`), "id **** **** 0124");
  assert.equal(maskText("order 2345 6789 0123"), "order 2345 6789 0123");
});

test("cards only when luhn passes", () => {
  assert.equal(maskText(`card ${CARD}`), "card **** **** **** 1111");
  assert.equal(maskText("ref 1234 5678 9012 3456"), "ref 1234 5678 9012 3456");
});

test("pan", () => {
  assert.equal(maskText("PAN ABCPE1234F"), "PAN ******234F");
});

test("leaves ordinary text and numbers alone", () => {
  const s = "Invoice 10023 for 5 items, total 4500, dated 2026-04-01";
  assert.equal(maskText(s), s);
});

test("only option", () => {
  assert.equal(maskText("a@b.com 9876543210", { only: ["phone"] }), "a@b.com ********10");
});

test("findPii reports types and positions", () => {
  const hits = findPii(`x a@b.com ${CARD}`);
  assert.deepEqual(hits.map((h) => h.type), ["email", "card"]);
  assert.equal(hits[0].start, 2);
});

test("objects: secrets redacted, strings masked, cycles survive", () => {
  const input = {
    user: { email: "neha@example.org", password: "hunter2", phone: "9123456789" },
    headers: { Authorization: "Bearer abc" },
    tags: ["ok", "9876543210"],
    when: new Date(0),
  };
  input.self = input;

  const out = maskObject(input);
  assert.equal(out.user.email, "n***@example.org");
  assert.equal(out.user.password, "[REDACTED]");
  assert.equal(out.headers.Authorization, "[REDACTED]");
  assert.equal(out.tags[1], "********10");
  assert.equal(out.self, out);
  assert.equal(input.user.password, "hunter2");
});
