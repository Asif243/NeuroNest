// Imports the local server configuration into the selected Vercel project's
// production environment. Secrets go through stdin, never command arguments or logs.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import dotenv from "dotenv";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const [originArgument, project, scope] = process.argv.slice(2);
if (!originArgument || !/^[a-z0-9_-]+$/i.test(project || "") || !/^[a-z0-9_-]+$/i.test(scope || "")) throw new Error("Usage: node server/scripts/configureVercelEnv.js https://your-app.vercel.app PROJECT TEAM_SLUG");
const url = new URL(originArgument);
if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error("Use a trusted HTTPS origin without a path.");
const origin = url.origin;
const local = dotenv.parse(readFileSync(resolve(root, "server/.env")));
const allow = ["MONGODB_URI", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET", "JWT_ACCESS_EXPIRES_IN", "JWT_REFRESH_EXPIRES_IN", "REFRESH_COOKIE_NAME", "TOKEN_ENCRYPTION_KEY", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "SMTP_HOST", "SMTP_PORT", "SMTP_SECURE", "SMTP_USER", "SMTP_PASS", "EMAIL_FROM", "GROQ_API_KEY", "GROQ_MODEL", "YOUTUBE_API_KEY", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];
const values = Object.fromEntries(allow.filter((key) => local[key] && !local[key].startsWith("replace_")).map((key) => [key, local[key]]));
Object.assign(values, { NODE_ENV: "production", CLIENT_URL: origin, SERVER_URL: origin, GOOGLE_LOGIN_CALLBACK_URL: `${origin}/api/auth/google/callback`, GOOGLE_CLASSROOM_CALLBACK_URL: `${origin}/api/classroom/callback`, DNS_OVER_HTTPS: "false", VITE_API_URL: "/api" });
for (const required of ["MONGODB_URI", "JWT_ACCESS_SECRET", "TOKEN_ENCRYPTION_KEY", "SMTP_HOST", "SMTP_USER", "SMTP_PASS"]) if (!values[required]) throw new Error(`Missing required setting: ${required}`);
const outputDir = resolve(root, ".deploy"); mkdirSync(outputDir, { recursive: true });
const cronPath = resolve(outputDir, "cron-secret.txt");
let cronSecret;
try { cronSecret = readFileSync(cronPath, "utf8").trim(); } catch { cronSecret = randomBytes(32).toString("hex"); writeFileSync(cronPath, cronSecret, { mode: 0o600 }); }
values.CRON_SECRET = cronSecret;
const configKeys = new Set(["NODE_ENV", "CLIENT_URL", "SERVER_URL", "GOOGLE_LOGIN_CALLBACK_URL", "GOOGLE_CLASSROOM_CALLBACK_URL", "DNS_OVER_HTTPS", "VITE_API_URL", "SMTP_HOST", "SMTP_PORT", "SMTP_SECURE", "EMAIL_FROM", "GROQ_MODEL", "JWT_ACCESS_EXPIRES_IN", "JWT_REFRESH_EXPIRES_IN", "REFRESH_COOKIE_NAME"]);
for (const [key, value] of Object.entries(values)) {
  const command = `vercel.cmd --scope ${scope} env add ${key} --environment production --project ${project} --force --yes ${configKeys.has(key) ? "--no-sensitive" : "--sensitive"}`;
  const result = spawnSync(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", command], { cwd: root, input: value, encoding: "utf8", windowsHide: true, timeout: 60000 });
  if (result.status !== 0) { console.error(`Could not configure ${key}. No credential values were printed. Verify Vercel CLI access and rerun.`); process.exitCode = 1; break; }
  console.log(`Configured production ${key} (${configKeys.has(key) ? "config" : "secret"}).`);
}
if (!process.exitCode) { writeFileSync(resolve(outputDir, "production-origin.txt"), origin); console.log("Production environment configured. Local development .env remains unchanged."); }
