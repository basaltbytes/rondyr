# @basaltbytes/emdash-plugin-rondyr

## 0.2.0

### Minor Changes

- [#150](https://github.com/basaltbytes/rondyr/pull/150) [`c1a0738`](https://github.com/basaltbytes/rondyr/commit/c1a073817c06e80274b13e8bf1eb55ae7ee5d534) Thanks [@PhilDL](https://github.com/PhilDL)! - Add German (`de`), Spanish (`es`), Italian (`it`), Dutch (`nl`), Brazilian Portuguese (`pt-BR`), Polish (`pl`), and Japanese (`ja`) translations across the dashboard, emails, visitor confirmation page, and EmDash plugin, and move the dashboard account language selector into a submenu.

### Patch Changes

- [#143](https://github.com/basaltbytes/rondyr/pull/143) [`d1c8cd9`](https://github.com/basaltbytes/rondyr/commit/d1c8cd98f9bf2af8555306d5b058171d4cef0fa5) Thanks [@PhilDL](https://github.com/PhilDL)! - Add per-form respondent auto-replies with loop guards, RFC 3834 headers, and daily quotas, add custom plain-text subject and body templates for admin email destinations, and prevent duplicate auto-replies on EmDash sites via the webhook `autoReplyScheduled` signal.

## 0.1.0

### Minor Changes

Initial release of the MIT-licensed EmDash plugin for Rondyr.

- **Two form modes:** declared Astro forms via `rondyr({ url, forms })` with per-locale field labels, honeypot or Turnstile widgets (`getDeclaredForm`), and optional auto-replies; or `@emdash-cms/plugin-forms` integration via `formsWithoutSubmissions` and `formsWithRondyr`.
- **Submission route and outage retries:** `/api/form` route (`POST` and `submitForm`) for HTML and JSON posts, with local queueing and Cron Trigger retries using idempotency keys when Rondyr is unreachable.
- **EmDash admin inbox and settings:** live **Messages** views (**Inbox**, **To review**, **Archived**) with accept/archive actions, a review-count dashboard widget, and **Rondyr settings** for linking forms and configuring notification recipients.
- **Signed webhook intake:** verifies Rondyr webhook signatures (including 24-hour secret rotation windows) before sending site notification emails and auto-replies through the EmDash mailer.
