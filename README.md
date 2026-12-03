# Gun Pay Tech website

A small Laravel app that serves the static Gun Pay Tech pages and handles the two
lead forms. It is meant to be deployed on **Laravel Cloud**.

- `public/`: the website itself: plain `.html` pages, `site.css`, images,
  `defender.js` (Defender POS calculator) and `forms.js` (the two forms).
- `routes/web.php`: the home page, clean URLs (`/payments`, `/contact`, …) and
  the form endpoints `POST /forms/statement-review` and `POST /forms/payroll-quote`.
- `config/forms.php`: every form field, its label and its allowed options.
  If you change a field or an option in the HTML, change it here too.
  `php artisan test` fails if the two don't match.
- `app/Http/Controllers/FormSubmissionController.php`: checks a submission and emails it.
- `resources/views/mail/`: the email templates.

## How the forms work

1. `forms.js` checks the fields in the browser and shows errors. Each error is
   linked to its field, and a summary at the top gets focus.
2. The form is posted to Laravel. The server checks everything again:
   - required fields and email/phone/ZIP formats
   - dropdown values
   - the statement file: PDF, JPG, PNG or HEIC only, max 10 MB, with the type
     detected from the file's contents, not just its name
   - the hidden honeypot field
   - Cloudflare Turnstile (invisible unless Cloudflare needs a click)
   - a rate limit of 5 a minute and 30 an hour per visitor
3. If there's a statement, it goes into a **private** storage bucket under
   `statements/YYYY-MM-DD/<random id>.<ext>`. The email gets a download link
   that **expires after 7 days**. A daily job (`statements:prune`) **deletes
   files after 30 days**.
4. The email goes to RFP@gunpaytech.com with Reply-To set to the submitter. If
   that send fails, the uploaded file is deleted, the visitor sees an error, and
   their entries stay on the page.
5. The submitter gets a short "we received your request" email. It contains no
   copy of what they entered. Turn it off with `FORMS_SEND_CONFIRMATION=false`.

Submissions are never written to logs or a database. Log lines only ever say
which form failed and the error type.

## Setup on Laravel Cloud

1. **Create the app.** In Laravel Cloud: New application → pick this GitHub
   repo (`gunpaytech/gun-pay-tech`) and the `main` branch. No database is needed.
   If a deploy step runs `php artisan migrate`, you can remove it.
2. **Add object storage.** Resources → Object storage → create a bucket with
   **private** visibility and attach it to the app. Set it as the default disk
   or name the disk `s3`. Laravel Cloud fills in the `AWS_*` variables
   (see below). If you name the disk something else, set `STATEMENTS_DISK` to that name.
3. **Turn on the scheduler** for the app's compute. This runs the daily job that
   deletes statements older than 30 days.
4. **Set the environment variables** below, then deploy.
5. **Custom domain.** Add `gunpaytech.com` and `www.gunpaytech.com` in Laravel
   Cloud, then add the DNS records it shows you in GoDaddy (DNS → Manage DNS).
   HTTPS certificates are issued automatically.

### Build and deploy commands

Laravel Cloud → your environment → Settings → Deployments:

- **Build commands:**
  `composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader`
  No npm step is needed. If one is listed, it's harmless: `npm run build` does nothing here.
- **Deploy commands:** none are required, because the app uses no database. If
  `php artisan migrate --force` is listed, it's harmless too (it creates an
  empty SQLite file).

After a deploy, `/up` should return 200 and `/` the Home page. If both return
a plain "404 Not Found / nginx" page, the server isn't serving this app's
`public/` folder at all. That's a Laravel Cloud setting, not something in the code.

### Environment variables

| Variable | Value / where to get it |
|---|---|
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` (**must** be false: debug pages can show submitted data) |
| `APP_KEY` | Laravel Cloud generates it |
| `APP_URL` | `https://gunpaytech.com` |
| `MAIL_MAILER` | `resend` |
| `RESEND_API_KEY` | resend.com → API Keys → Create (permission: "Sending access", domain: gunpaytech.com) |
| `MAIL_FROM_ADDRESS` | `forms@gunpaytech.com` (any address at the verified domain; it doesn't need a mailbox) |
| `MAIL_FROM_NAME` | `Gun Pay Tech Website` |
| `TURNSTILE_SITE_KEY` | Cloudflare dashboard → Turnstile → Add widget (hostnames `gunpaytech.com`, `www.gunpaytech.com`, plus your Laravel Cloud preview domain; mode **Managed**). A free Cloudflare account is enough; your DNS stays at GoDaddy. |
| `TURNSTILE_SECRET_KEY` | Same Turnstile widget page ("Secret key") |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`, `AWS_BUCKET`, `AWS_ENDPOINT`, `AWS_URL`, `AWS_USE_PATH_STYLE_ENDPOINT` | Filled in by Laravel Cloud when you attach the bucket |
| `STATEMENTS_DISK` | Only if your bucket's disk isn't named `s3` |
| `CACHE_STORE` | `file` (used by the rate limit) |
| `FORMS_RECIPIENT` | Optional, default `RFP@gunpaytech.com` |
| `FORMS_TIMEZONE` | Optional, default `America/Chicago` (used for the "Submitted" time) |
| `FORMS_SEND_CONFIRMATION` | Optional, default `true` |

Never put real keys in this repo. `.env` is git-ignored, and `.env.example`
only holds Cloudflare's public test keys.

If `TURNSTILE_SECRET_KEY` is missing in production, every submission is
refused. That's deliberate: the forms fail closed rather than going unprotected.

### Email DNS (Resend + GoDaddy)

In Resend: Domains → Add domain → `gunpaytech.com` (region **us-east-1**).
Resend then shows the exact records. They look like the table below, but the
DKIM value is unique to your account, so copy it from Resend. In GoDaddy:
Domain → DNS → Add new record. Type only the **Name** part shown here;
GoDaddy adds `.gunpaytech.com` itself.

| Type | Name | Value | Priority |
|---|---|---|---|
| TXT | `resend._domainkey` | `p=MIGfMA0G…` (DKIM key, copy from Resend) | |
| MX | `send` | `feedback-smtp.us-east-1.amazonses.com` | 10 |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` | |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:RFP@gunpaytech.com` | |

These records only cover the `send.` subdomain and the DKIM key, so they **do
not affect your existing mailboxes** (the MX/SPF records on `gunpaytech.com`
itself stay as they are). Skip the `_dmarc` record if one already exists.
Once Resend shows the domain as **Verified**, sending works.

## Running it locally

```bash
composer install
```

```bash
cp .env.example .env
```

```bash
php artisan key:generate
```

```bash
php artisan serve
```

Open http://localhost:8000/contact. Locally, emails are not sent
(`MAIL_MAILER=array`), uploads go to `storage/app/private`, and Turnstile uses
Cloudflare's always-pass test keys.

Run the tests (22 tests covering both forms, files, spam checks and pruning):

```bash
php artisan test
```

## Before launch

- **Fill in placeholder:** `[provider name]` (footer on the Payroll pages).
- The Defender POS demo/trial buttons play a short ricochet sound on first click.
  Remove the `js-ricochet` class from a button to turn it off.
