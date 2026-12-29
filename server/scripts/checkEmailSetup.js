import "dotenv/config";
import nodemailer from "nodemailer";
const required = ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "EMAIL_FROM", "CLIENT_URL"];
const missing = required.filter((key) => !process.env[key]?.trim() || /^(replace_|your_|<)/i.test(process.env[key]));
if (missing.length) {
  console.error(`Email setup incomplete. Set these values in server/.env: ${missing.join(", ")}`);
  console.error("See OTP_SETUP.md. No email was sent."); process.exitCode = 1;
} else {
  const secure = process.env.SMTP_SECURE === "true";
  const transporter = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587, secure, requireTLS: !secure, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 });
  try { await transporter.verify(); console.log("SMTP connection and authentication succeeded. No email was sent. Restart the backend, then test Forgot Password with your own registered email."); }
  catch (error) { console.error(`SMTP verification failed (${error.code || "connection error"}). Check host/port, app password, and network access. No email was sent.`); process.exitCode = 1; }
  finally { transporter.close(); }
}
