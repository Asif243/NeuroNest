# NeuroNest production deployment

Production URL: https://neuronest-student.vercel.app

## Hosting

Vercel Hobby hosts both the Vite frontend and Express API using Services in a single project. Requests under `/api` reach Express; application deep links reach the SPA. The existing MongoDB Atlas database is reused. The production project uses Node 24 and the basic build machine; no paid plan, paid domain or trial was enabled.

The free plan has usage limits. Classroom auto-sync/token cleanup/due reminders run through the protected daily cron endpoint; weekly reports run on Monday. Manual Classroom sync remains available. The local development server retains its 30-minute schedule.

`npm ci --include=dev` is required in each service so setting NODE_ENV=production does not omit TypeScript/Vite during the build. Runtime starts at `server/src/app.js`, not the local timer/bootstrap process.

## Configuration and secrets

Production environment variables were imported using `server/scripts/configureVercelEnv.js`. Secret values travel through stdin and are not printed or placed in Git. `.vercelignore` excludes environment files, temporary deployment tooling, screenshots, dependency caches, tests and local scripts. `client/.env.production` contains only the public same-origin API path `/api`.

Do not rotate `TOKEN_ENCRYPTION_KEY` without migrating encrypted Classroom/authenticator secrets. The local `.env` continues to use localhost and its own development URLs.

## Google OAuth account step

The configured Google OAuth client belongs to Google Cloud project number **847532821567**. Its owner email cannot be determined from the client ID alone. Open https://console.cloud.google.com/apis/credentials?project=847532821567 and switch Google accounts until you find the one with access. Existing authorized local callback URLs should remain.

Add the JavaScript origin `https://neuronest-student.vercel.app` and both redirect URIs:

- `https://neuronest-student.vercel.app/api/auth/google/callback`
- `https://neuronest-student.vercel.app/api/classroom/callback`

Only an account with access to that Cloud project can save these URLs. Without this step, Google login/Classroom consent will reject production redirects; local-password login and other configured features are independent. Existing expired Classroom grants may also require reconnecting in the app.

## Validation

See DESIGN_SYSTEM.md for UI token structure, modified frontend files, responsive checks and lint notes. Browser tests use temporary synthetic accounts removed after testing; existing user data and assignments are preserved. SMTP connection/authentication was verified locally. Automated deployment checks do not send emails or submit coursework to Google.

## Dependency advisories

Non-breaking npm security updates were applied. Remaining advisory families require separate compatibility work, including major versions of Mongoose/MongoDB, Nodemailer and Zod. These were not force-upgraded during the visual transformation; see the local ignored `.deploy/npm-audit.json` for the initial audit and rerun `npm audit` for current details. The deployment should not be described as having a clean security audit.

## Re-deploy

Run build/tests first, then deploy from the project root:

```powershell
npm.cmd run build:client
npm.cmd test --workspace=server
vercel.cmd --scope ada-developers deploy --project neuronest-student --prod --yes
```

Vercel references: https://vercel.com/docs/plans/hobby, https://vercel.com/docs/services, https://vercel.com/docs/cron-jobs/usage-and-pricing.
