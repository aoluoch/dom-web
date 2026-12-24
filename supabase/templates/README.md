# Email templates for Supabase Auth

Paste each file into Supabase > Authentication > Emails. Set up custom SMTP first: on the free plan the templates are locked until you do.
Turn each security notification on as well as pasting it. Turn off click tracking in Resend, because it breaks these links.

The emails say their links and codes last 1 hour. Supabase enforces this: set **Email OTP Expiration** to `3600` seconds in Authentication > Sign In / Providers > Email. If you change it, change the wording in these files too.

| Group | Template in Supabase | Subject | File |
|---|---|---|---|
| Authentication | Reset password | `Choose a new password for your DOM Institute portal` | [reset-password.html](reset-password.html) |
| Authentication | Reauthentication | `{{ .Token }} is your DOM Institute code` | [reauthentication.html](reauthentication.html) |
| Authentication | Invite user | `You’re invited to the DOM Institute portal` | [invite.html](invite.html) |
| Authentication | Confirm sign up | `Confirm your email address` | [confirm-sign-up.html](confirm-sign-up.html) |
| Authentication | Magic link | `Your DOM Institute sign-in link` | [magic-link.html](magic-link.html) |
| Authentication | Change email address | `Confirm your new email address` | [change-email.html](change-email.html) |
| Security | Password changed | `Your DOM Institute password was changed` | [password-changed.html](password-changed.html) |
| Security | Email address changed | `Your DOM Institute email address was changed` | [email-changed.html](email-changed.html) |
| Security | Verification method added | `Two-step verification was added to your account` | [verification-added.html](verification-added.html) |
| Security | Verification method removed | `Two-step verification was removed from your account` | [verification-removed.html](verification-removed.html) |

The logo and portal links use https://davidowusuministries.co.uk. If the address ever changes, update these files and `supabase/functions/_shared/email.ts`.

Application, offer and graduation emails are not here. They are sent by the Edge Functions using `supabase/functions/_shared/email.ts`.
