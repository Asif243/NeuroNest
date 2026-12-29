import User from "../models/User.js";
import { decryptToken } from "../utils/encryption.js";
import { matchingTotpStep } from "./recoveryTotp.js";
import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import EmailVerificationToken from "../models/EmailVerificationToken.js";
import PasswordResetToken from "../models/PasswordResetToken.js";
import Session from "../models/Session.js";
import { generateRawToken, hashToken } from "../utils/encryption.js";
import { refreshTokenExpiryDate } from "../utils/tokens.js";

const HOUR = 60 * 60 * 1000;

export async function createEmailVerificationToken(userId) {
  const raw = generateRawToken();
  await EmailVerificationToken.create({
    user: userId,
    tokenHash: hashToken(raw),
    expiresAt: new Date(Date.now() + 24 * HOUR),
  });
  return raw;
}

export async function consumeEmailVerificationToken(rawToken) {
  const record = await EmailVerificationToken.findOneAndDelete({
    tokenHash: hashToken(rawToken),
    expiresAt: { $gt: new Date() },
  });
  return record;
}

export async function createPasswordResetToken(userId) {
  const raw = generateRawToken();
  const code = String(randomInt(100000, 1000000));
  await PasswordResetToken.deleteMany({ user: userId });
  await PasswordResetToken.create({ user: userId, tokenHash: hashToken(raw), codeHash: await bcrypt.hash(code, 12), expiresAt: new Date(Date.now() + 10 * 60 * 1000) });
  return { raw, code };
}

export async function consumePasswordResetToken(rawToken, code, authenticatorCode) {
  if (typeof rawToken !== "string" || !/^\d{6}$/.test(String(code || ""))) return null;
  const record = await PasswordResetToken.findOneAndUpdate({ tokenHash: hashToken(rawToken), expiresAt: { $gt: new Date() }, usedAt: null, attempts: { $lt: 5 } }, { $inc: { attempts: 1 } }, { new: true });
  if (!record || !record.codeHash || !(await bcrypt.compare(String(code), record.codeHash))) return null;
  const user = await User.findById(record.user).select("+recoveryTotpSecret +recoveryBackupHashes +recoveryTotpLastStep");
  if (!user) return null;
  if (user.recoveryTotpSecret) {
    const step = matchingTotpStep(decryptToken(user.recoveryTotpSecret), authenticatorCode);
    if (step !== null) {
      const claimed = await User.findOneAndUpdate({ _id: user._id, $or: [{ recoveryTotpLastStep: { $lt: step } }, { recoveryTotpLastStep: { $exists: false } }] }, { $set: { recoveryTotpLastStep: step } });
      if (!claimed) return null;
    } else {
      if (typeof authenticatorCode !== "string" || !/^[a-f0-9]{32}$/.test(authenticatorCode)) return null;
      const backupHash = hashToken(authenticatorCode);
      const claimed = await User.findOneAndUpdate({ _id: user._id, recoveryBackupHashes: backupHash }, { $pull: { recoveryBackupHashes: backupHash } });
      if (!claimed) return null;
    }
  }
  return PasswordResetToken.findOneAndUpdate({ _id: record._id, usedAt: null, expiresAt: { $gt: new Date() } }, { $set: { usedAt: new Date() } }, { new: true });
}

export async function createSession(userId, { userAgent, ip } = {}) {
  const raw = generateRawToken();
  await Session.create({
    user: userId,
    refreshTokenHash: hashToken(raw),
    userAgent: userAgent || "",
    ip: ip || "",
    expiresAt: refreshTokenExpiryDate(),
  });
  return raw;
}

export async function rotateSession(rawRefreshToken, { userAgent, ip } = {}) {
  const session = await Session.findOne({
    refreshTokenHash: hashToken(rawRefreshToken),
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });
  if (!session) return null;

  session.revokedAt = new Date();
  await session.save();

  const raw = generateRawToken();
  const next = await Session.create({
    user: session.user,
    refreshTokenHash: hashToken(raw),
    userAgent: userAgent || session.userAgent,
    ip: ip || session.ip,
    expiresAt: refreshTokenExpiryDate(),
  });

  return { rawRefreshToken: raw, session: next, userId: session.user };
}

export async function revokeSession(rawRefreshToken) {
  await Session.updateOne(
    { refreshTokenHash: hashToken(rawRefreshToken), revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

export async function revokeAllSessions(userId) {
  await Session.updateMany({ user: userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
}
