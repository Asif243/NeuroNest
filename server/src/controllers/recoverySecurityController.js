import asyncHandler from "express-async-handler";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { encryptToken, decryptToken, generateRawToken, hashToken } from "../utils/encryption.js";
import { createTotpSecret, verifyTotp } from "../services/recoveryTotp.js";

export const recoverySecurityStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+recoveryTotpSecret");
  res.json({ success: true, data: { enabled: Boolean(user.recoveryTotpSecret) } });
});
async function verifiedUser(req) {
  const user = await User.findById(req.user._id).select("+passwordHash +recoveryTotpSecret +recoveryTotpPending +recoveryTotpPendingExpiresAt");
  if (!user || user.authProvider !== "local" || typeof req.body.password !== "string" || !(await user.comparePassword(req.body.password))) throw ApiError.unauthorized("Your current password is required.");
  return user;
}
export const setupRecoverySecurity = asyncHandler(async (req, res) => {
  const user = await verifiedUser(req);
  if (user.recoveryTotpSecret) throw ApiError.badRequest("Authenticator protection is already enabled.");
  const secret = createTotpSecret();
  user.recoveryTotpPending = encryptToken(secret);
  user.recoveryTotpPendingExpiresAt = new Date(Date.now() + 10 * 60000);
  await user.save();
  res.json({ success: true, data: { secret } });
});
export const enableRecoverySecurity = asyncHandler(async (req, res) => {
  const user = await verifiedUser(req);
  if (!user.recoveryTotpPending || user.recoveryTotpPendingExpiresAt < new Date() || !verifyTotp(decryptToken(user.recoveryTotpPending), req.body.code)) throw ApiError.badRequest("Setup expired or authenticator code is incorrect.");
  const backupCodes = Array.from({ length: 8 }, () => generateRawToken(16));
  user.recoveryBackupHashes = backupCodes.map(hashToken);
  user.recoveryTotpLastStep = -1;
  user.recoveryTotpSecret = user.recoveryTotpPending;
  user.recoveryTotpPending = undefined; user.recoveryTotpPendingExpiresAt = undefined;
  await user.save();
  res.json({ success: true, data: { enabled: true, backupCodes } });
});
export const disableRecoverySecurity = asyncHandler(async (req, res) => {
  const user = await verifiedUser(req);
  if (!user.recoveryTotpSecret || !verifyTotp(decryptToken(user.recoveryTotpSecret), req.body.code)) throw ApiError.badRequest("A valid authenticator code is required.");
  user.recoveryBackupHashes = []; user.recoveryTotpLastStep = -1;
  user.recoveryTotpSecret = undefined; user.recoveryTotpPending = undefined; user.recoveryTotpPendingExpiresAt = undefined;
  await user.save();
  res.json({ success: true, data: { enabled: false } });
});
