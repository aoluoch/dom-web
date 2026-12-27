# DOM International website

Website and learning portal for **David Owusu Ministries International**: "Maximizing Potentials, Raising Leaders."

Live site: https://davidowusuministries.co.uk

## What it does

- **Public website:** ministry information, departments, events, blog, live services and DOM Institute courses. Content editors manage it in Contentful.
- **Forms:** contact and prayer requests, membership, school registration and course applications. They are saved in Supabase, shown in the administrator inbox and announced by email.
- **Institute portal (`/portal`):** students follow their courses and progress, teachers share resources and record progress, administrators handle messages, admissions, courses, accounts and graduation.

## Technology

React 19 and TypeScript, Vite, Tailwind CSS 4 and React Router 7. Supabase provides the database, sign-in, private files and Edge Functions. Contentful holds public content, Resend sends email and Vercel hosts the site.

## Project structure

```
src/
  Pages/        public pages, including Privacy and Terms
  components/   shared interface pieces and website forms
  portal/       student, teacher and administrator workspaces
  lib/          Supabase, Contentful, formatting and shared types
supabase/
  migrations/   database tables and access rules
  functions/    server code: content, apply, alert, admin
  templates/    emails to paste into Supabase Auth
```

## Getting started

Use Node.js 22 (at least 20.19).

```bash
npm install
npm run dev
```

`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are optional: the app defaults to the DOM project. Set both in `.env` to use a different Supabase project. A local copy using the defaults sends real forms to the live database.

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production |
| `npm run lint` | Run ESLint |
| `npm run test:ci` | Type-check, lint and build |

## Content (Contentful)

The `content` Edge Function reads these types, so the Contentful token never reaches the browser: `about`, `blog`, `department`, `domInstitute`, `events`, `joiningLinkHome`, `mission`, `testimonals` and `values`. Published changes appear within a few minutes.

## Institute portal and website messages (Supabase)

Public content stays in Contentful. Forms, applications, accounts and course progress live in Supabase.

- `supabase/migrations`: tables, row level security, private file storage
- `supabase/functions/admin`: the only code that uses the secret key (issues accounts, sends email)
  - Issuing access to an accepted student, or giving a student a new temporary password, emails them their sign-in details. The password is shown to the administrator only if that email could not be sent. Staff passwords are always shown, to pass on by hand.
- `supabase/functions/alert`: emails every active administrator when a form or application arrives (30 an hour at most)
- `src/portal`: student, teacher and administrator workspaces at `/portal`

Every access rule is enforced in the database. Staff see no records until they pass two-step verification.
Only the publishable key belongs in this app; never add the secret or `service_role` key.

### Create the first administrator

1. In Supabase, open Authentication > Users > Add user, and set your own email and password (tick "Auto confirm").
2. In the SQL editor run: `select private.make_admin('you@example.org', 'Your Name');`
3. Sign in at `/portal` and set up two-step verification. Create everyone else from People & access.

### Authentication settings to review in Supabase

- Turn off "Allow new users to sign up". (Self-made accounts have no access, but there is no reason to allow them.)
- Minimum password length 12, and turn on leaked password protection if your plan has it.
- Site URL: your live address. Redirect URLs: `https://your-site/portal`.
- Custom SMTP, so "Forgot password" emails reach everyone.

### Edge Function secrets

Set these in Supabase > Edge Functions > Secrets. They never reach the browser.

| Secret | Value |
|---|---|
| `CONTENTFUL_SPACE_ID` | Contentful space ID. **The website shows no content without it.** |
| `CONTENTFUL_ACCESS_TOKEN` | Contentful Delivery API token |
| `RESEND_API_KEY` | Resend key with sending access only |
| `EMAIL_FROM` | `DOM Institute <admissions@your-verified-domain>` |
| `EMAIL_REPLY_TO` | Optional address for replies |

Sign-in emails (password reset and security notices) are sent by Supabase Auth through Resend SMTP: see `supabase/templates/README.md`.

## Legal and privacy

The privacy notice (`src/Pages/Privacy.tsx`) and terms (`src/Pages/Terms.tsx`) describe what the site really does. Keep them true:

- When either page changes, update `LEGAL_DATE` in `src/lib/legal.ts`. That date is stored with each website form as a record of consent.
- Before adding analytics, advertising, payments, a new service provider or a new form field, update the privacy notice. Analytics or advertising also need a cookie choice.
- Fonts, flags and the sermon picture are served from this site so visitors are not exposed to other companies on page load. Keep it that way.
- Get written permission before publishing anyone's testimony, name or picture, especially about health or children.
- Answer privacy requests within one month. An administrator can find a person's records by email in the portal.

These pages lower risk but are not legal advice and cannot prevent every claim. A qualified lawyer should review them, especially the legal entity details, governing law, retention periods and country-specific duties.

## Live Services

### Grace Hour: Strictly Prophetic
- **Schedule**: Monday to Sunday
- **Times**:
  - 10:00pm EAT (East Africa Time)
  - 9:00pm SAST (South Africa Standard Time)
  - 8:00pm BST (British Summer Time)
  - 7:00pm GMT (Greenwich Mean Time)
  - 3:00pm EDT (Eastern Daylight Time)
  - 2:00pm CDT (Central Daylight Time)
- **Platform**: Zoom (Meeting ID: 3091650498, Password: DOMHOUR)

### Sunday Services
- **Morning Service**: 9:30am EAT (with timezone equivalents)
- **Evening Service**: 10:00pm EAT (with timezone equivalents)

## Global Presence

DOM International operates in:
- 🇧🇼 Botswana
- 🇨🇦 Canada
- 🇩🇪 Germany
- 🇬🇭 Ghana
- 🇮🇳 India
- 🇰🇪 Kenya
- 🇳🇬 Nigeria
- 🇸🇱 Sierra Leone
- 🇿🇦 South Africa
- 🇻🇨 St Vincent
- 🇦🇪 UAE
- 🇬🇧 United Kingdom
- 🇺🇸 United States
- 🇿🇲 Zambia
- 🇿🇼 Zimbabwe

## Deployment

Vercel publishes `main` automatically, and every pull request gets a preview. Security headers are in `vercel.json`; keep `netlify.toml` and `nginx.conf` in step if you use those hosts. The public sitemap and robots.txt are static files in `public/`; portal and application routes are omitted from the sitemap and carry a noindex response header on Vercel. Update the sitemap when adding or removing public routes.

### Safe Preview and local testing

Do not submit forms or test destructive operations against the live Supabase project. Before making a Preview available for end-to-end testing, create an isolated Supabase project with synthetic records and configure its own publishable key and URL in the Vercel Preview environment. Configure mail to a test sink instead of the production delivery service, and direct the Preview build's CSP `connect-src` to that staging project's exact HTTPS and WSS origins. Keep production's CSP and production configuration unchanged. Verify the browser sends requests to staging, not production, before testing any writes. Until this staging setup is complete, test only read-only paths.

GitHub Actions runs type-checking, linting, a build and a dependency audit on each pull request.

Database migrations and Edge Functions are not deployed by Vercel. Apply them to Supabase separately.

## Licence

Proprietary. Copyright David Owusu Ministries International. All rights reserved.

## Contact

info@davidowusuministries.co.uk
