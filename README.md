<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/57340b82-e0fa-4d67-a71c-970ac4f860dc

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Copy [.env.example](.env.example) to `.env.local` and fill it in. `JWT_SECRET` is required
   (`openssl rand -hex 32`); set `ADMIN_EMAIL`/`ADMIN_PASSWORD` to seed the first admin account
   when the database has none. Telegram/SMTP/Resend credentials are optional.
3. Run the app:
   `npm run dev`

Secrets belong in `.env.local` (git-ignored) or the admin Settings page, never in source.
`prisma/dev.db` is git-ignored because it holds credentials and visitor messages.
# partfolio
