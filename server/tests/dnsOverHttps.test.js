import test from "node:test";
import assert from "node:assert/strict";
import https from "node:https";
import dns from "node:dns";
import "../src/config/dnsOverHttps.js";
test("local hostnames stay with the system resolver instead of public DNS", async (t) => {
  t.mock.method(https, "get", () => { throw new Error("Local lookups must not reach public DoH"); });
  const result = await dns.promises.lookup("localhost", { family: 4 });
  assert.equal(result.address, "127.0.0.1");
  const literal = await dns.promises.lookup("127.0.0.1"); assert.equal(literal.address, "127.0.0.1");
});
