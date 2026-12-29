import test from "node:test";
import assert from "node:assert/strict";
import { encodeBase32, totpCode, verifyTotp, createTotpSecret } from "../src/services/recoveryTotp.js";
const secret = encodeBase32(Buffer.from("12345678901234567890"));
test("matches all RFC 6238 SHA-1 test vectors including post-2038 timestamps", () => {
  for (const [seconds, expected] of [[59, "94287082"], [1111111109, "07081804"], [1111111111, "14050471"], [1234567890, "89005924"], [2000000000, "69279037"], [20000000000, "65353130"]]) assert.equal(totpCode(secret, seconds * 1000, 8), expected);
});
test("accepts current and adjacent steps; rejects stale and malformed codes", () => {
  const now = 1234567890000; const code = totpCode(secret, now);
  assert.equal(verifyTotp(secret, code, now), true); assert.equal(verifyTotp(secret, code, now + 30000), true); assert.equal(verifyTotp(secret, code, now + 90000), false);
  for (const bad of [null, 123456, "12345", "abcdef", "1234567"]) assert.equal(verifyTotp(secret, bad, now), false);
  assert.notEqual(createTotpSecret(), createTotpSecret());
});
