import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function encodeBase32(bytes) {
  let bits = 0, value = 0, output = "";
  for (const byte of bytes) { value = (value << 8) | byte; bits += 8; while (bits >= 5) { output += alphabet[(value >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits) output += alphabet[(value << (5 - bits)) & 31];
  return output;
}
function decodeBase32(secret) {
  let bits = 0, value = 0; const output = [];
  for (const character of secret.toUpperCase().replace(/=+$/, "")) { const index = alphabet.indexOf(character); if (index < 0) throw new Error("Invalid authenticator secret"); value = (value << 5) | index; bits += 5; if (bits >= 8) { output.push((value >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(output);
}
export const createTotpSecret = () => encodeBase32(randomBytes(20));
export function totpCode(secret, time = Date.now(), digits = 6) {
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(time / 30000)));
  const digest = createHmac("sha1", decodeBase32(secret)).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 10 ** digits).padStart(digits, "0");
}
export function matchingTotpStep(secret, code, now = Date.now()) {
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) return null;
  for (const step of [-1, 0, 1]) {
    if (timingSafeEqual(Buffer.from(totpCode(secret, now + step * 30000)), Buffer.from(code))) return Math.floor(now / 30000) + step;
  }
  return null;
}
export function verifyTotp(secret, code, now = Date.now()) { return matchingTotpStep(secret, code, now) !== null; }
