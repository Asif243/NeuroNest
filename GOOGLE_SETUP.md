# Connect NeuroNest using a Google account you control

Website: https://neuronest-student.vercel.app

You can create a new Google Cloud project and OAuth web client on another Google account. This does not require changing NeuroNest user data or the database. Existing Google Classroom connections must reconnect after the OAuth client changes.

1. Sign in to https://console.cloud.google.com/projectcreate with the new account. Create a project named **NeuroNest** and select it.
2. Open **APIs & Services > Library**, find **Google Classroom API**, and enable it for this project.
3. Open **Google Auth Platform > Branding** (or OAuth consent screen). Enter NeuroNest as the app name and an email you control for user support/developer contact.
4. In **Audience**, select External for personal Gmail users. For Testing, add your own login/Classroom accounts to **Test users**. Other users may be blocked until they are added or the app completes the relevant publishing/verification requirements.
5. Under **Data Access**, configure the read-only Classroom access requested by the app: classroom.courses.readonly, classroom.coursework.me.readonly, classroom.coursework.students.readonly, classroom.student-submissions.me.readonly, classroom.announcements.readonly, plus basic email/profile identity.
6. Open **Clients > Create client > Web application**. Add the origins and redirects below, then create the client.

Authorized JavaScript origins:

```text
https://neuronest-student.vercel.app
http://localhost:5174
```

Authorized redirect URIs:

```text
https://neuronest-student.vercel.app/api/auth/google/callback
https://neuronest-student.vercel.app/api/classroom/callback
http://localhost:5000/api/auth/google/callback
http://localhost:5000/api/classroom/callback
```

7. Copy the new OAuth Client ID and Client Secret into `server/.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Keep credentials out of chat and Git. Do not change `TOKEN_ENCRYPTION_KEY`, MongoDB settings or JWT secrets.
8. In https://vercel.com/ada-developers/neuronest-student/settings/environment-variables, edit the same two variables for **Production**. Keep `GOOGLE_LOGIN_CALLBACK_URL` and `GOOGLE_CLASSROOM_CALLBACK_URL` set to the production URLs above.
9. Open the project's **Deployments** page, choose the latest production deployment, then **Redeploy** so the new credentials take effect.
10. Test **Continue with Google** on the website. In Classroom, disconnect the old connection, reconnect using the new OAuth app, grant the requested permissions, then Refresh sync. Previously imported tasks are retained by the app when disconnecting.

Official instructions: https://developers.google.com/workspace/guides/create-credentials and https://developers.google.com/workspace/classroom/guides/get-started.
