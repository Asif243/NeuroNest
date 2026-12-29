# OTP email setup (local development)

The application already generates and validates recovery codes. The remaining manual step is to provide credentials for an email account that can send them. Do not put your Gmail login password in the project or share passwords in chat.

## Gmail setup

1. Sign in to the Gmail account you want NeuroNest to send from.
2. Enable **2-Step Verification** at https://myaccount.google.com/security.
3. Open https://myaccount.google.com/apppasswords. Create an app password named **NeuroNest**. Copy the generated 16-character app password, removing display spaces.
4. If App passwords is unavailable, your account/organization may restrict it. Use an SMTP provider that allows application credentials, or ask the account administrator. Do not disable Google account security.
5. In `server/.env`, edit only the following values, keeping your existing database, Google and encryption settings:

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-sender@gmail.com
SMTP_PASS=your_16_character_app_password
EMAIL_FROM="NeuroNest <your-sender@gmail.com>"
CLIENT_URL=http://localhost:5174
```

Replace both email placeholders with the same sender address. `SMTP_PASS` is the generated app password, not your regular Gmail password. With port 587, `SMTP_SECURE=false` uses STARTTLS; the application requires the TLS upgrade. Gmail settings: https://support.google.com/mail/answer/7104828. App passwords: https://support.google.com/accounts/answer/185833.

## Verify and test

From the project directory (`FYP/Intelligent-Book-Assistant-RAG`):

```powershell
npm.cmd run check:email --workspace=server
```

This checks SMTP connection/authentication without sending any email. The development command now watches `server/.env` and automatically restarts the backend when you save it. If you started the API with `npm start` instead, restart it manually after editing environment values.

Open http://localhost:5174/forgot-password, enter **your own registered local-password account** email, and submit. Check the inbox/spam folder for the six-digit code. The email goes to the recovering student's address; it does not always go to `SMTP_USER`. Enter the code and a new password. Codes expire after 10 minutes and allow five attempts. Requesting a new code invalidates the previous challenge. Google-only accounts recover through Google, not a local password reset.

If SMTP is unconfigured, recovery intentionally refuses to reset a password. If SMTP authentication passes but an email does not arrive, check spam, sender restrictions, recipient address, and delivery limits. The public response does not reveal whether an account exists.

## Optional authenticator protection

Sign in to NeuroNest, open **Settings > Two-factor password recovery**, enter your current password, and choose **Set up authenticator**. In an authenticator app, add a time-based account using the setup key (6 digits, 30 seconds), then enter its current code in NeuroNest and verify. Download the eight backup codes and store them privately.

After activation, forgotten-password recovery requires both the email code and an authenticator code, or one unused backup code in place of the authenticator code. This setting protects recovery; it does not change normal login. Your existing `TOKEN_ENCRYPTION_KEY` encrypts the authenticator secret. Keep that key stable.

For hosting, set these same SMTP variables on the hosting platform and use the actual HTTPS website as `CLIENT_URL`, then redeploy/restart. Never commit real `.env` credentials.
