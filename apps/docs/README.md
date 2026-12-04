# @rondyr/docs

The documentation site of Rondyr: a landing page and one page per Markdown file of the repository, built with [Astro Starlight](https://starlight.astro.build) and the Lucode theme, and served as static assets by a Cloudflare Worker.

## Pages

The pages are the user-facing Markdown files under `docs/`, read where they are. Nothing is copied into this package. `docs/email.md` becomes `/email/`. Contributor-only files (`docs/evaluation.md`, `docs/local-development.md`, `docs/operations.md`) stay in the repository on GitHub and are linked from `docs/contributing.md` instead of becoming site pages.

The files keep no frontmatter. A page takes its title from the file's first `#` heading, and its meta description from the file's first paragraph. A file without a first-level heading fails the build.

To add a page, write the file under `docs/`, then add its line to a group in `src/sidebar.ts`:

```ts
{ slug: "email" },
```

The label is the page title unless the line sets `label`. The build fails while a file under `docs/` is missing from `src/sidebar.ts`, and names the line to add.

The landing page is `src/pages/index.astro`, with its first screen in `src/components/landing-hero.astro` and its text in `src/landing.ts`. Its list of pages comes from `src/sidebar.ts`.

## Message lifecycle

Under its first screen, the landing page follows one message through six steps, from the creation of a form to the To review folder, or to the studio's email for a message that Rondyr accepts. Each step is a window that plays when the reader scrolls to it, and again when the reader uses its controls: a text is typed, the checks of the reception answer one by one, the scores of the AI analysis move along their scales.

- `src/lifecycle.ts` has the story (the form, the messages, their scores) and the caption of each step. `/index.md` lists the same steps.
- The lifecycle follows one of the `messages` of `src/lifecycle.ts` at a time: a sales pitch that goes to review, and a customer's question that is accepted and delivered. The script chooses one at random when the page opens; **Send** sends the next one, and the `[data-follow]` switchers at the top and foot of the lifecycle let the reader switch directly between them. What depends on the message is in the markup once for each message, in an element with `data-message`; every one but the first has `hidden`, and the script shows those of the message it follows. A step whose caption depends on the message has one caption for each.
- `src/components/lifecycle/` has the markup. The windows of Rondyr are excerpts of the dashboard, written with the classes of the dashboard's components. Their texts come from the dashboard's English locale through `ui("verification.checks.origin.name")`, and their colors from the dashboard's stylesheet through `src/dashboard-theme.ts`, for the light and the dark theme. The build fails when the locale no longer has a key or the stylesheet a token.
- `src/components/lifecycle/director.ts` plays the steps. The markup is the end of every step, which is what a reader without JavaScript or with reduced motion sees; the script takes a step back to its start and plays it. With reduced motion nothing plays, and **Send** shows the end of every step for the next message. A step that the reader scrolls past goes straight to its end.
- The controls of a window play its step again: the name and the description of the form, which the form page edits in place, **Send**, **Test with current rules**, **Archive** and **Accept and send**; the copy button of the submission address pastes the address again in the code of the site, and **Refresh deliveries** plays only the deliveries. A control is a `<button data-control>`, disabled in the markup and enabled by the script. Used while its step plays, it takes the step to its end. `data-first` names what happens in the window before the step plays again, `data-only` the part of the step that plays, and `data-next` is on the control that sends the next message.
- The script sets attributes, and `src/styles/lifecycle.css` animates only `opacity` and `transform` in answer. The dot of a score moves with a Web Animation of a transform. Keep it that way: no animated `width`, `left` or SVG attribute.

An excerpt copies the markup of a dashboard component, so a change to that component (`features/messages/message-verification.tsx`, `features/messages/delivery-history.tsx`, `features/forms/form-page.tsx`) needs the same change here.

## Search, social, and AI agent metadata

`src/components/seo-head.astro` and `src/seo/metadata.ts` enrich Starlight's `<head>` on every route with OpenGraph and Twitter cards (`public/og-image.png`), search-focused `<title>` tags for documentation pages, JSON-LD structured data (`SoftwareApplication`, `SoftwareSourceCode`, and `FAQPage` on the landing page; `TechArticle` and `BreadcrumbList` on documentation pages), `theme-color` tags, per-page `<link rel="alternate" type="text/markdown">` tags, and `noindex, follow` on `404.html`.

Static endpoints generate `/robots.txt` (with `Content-Signal` and explicit allow rules for search and AI crawlers), `/llms.txt`, `/llms-full.txt`, `/index.md`, and `/<slug>.md` for every documentation page from the configured `RONDYR_DOCS_URL` origin and the repository Markdown files. `public/_headers` configures Cloudflare static asset caching, `Content-Signal` and `Link` discovery headers, `X-Robots-Tag: noindex` on `.md` mirrors and `404.html`, and baseline security headers.

## Links

Links in the Markdown files are written for GitHub, and the build rewrites them for the site:

- A link to another page, such as `./webhooks.md#rotate-a-signing-secret` or `./email.md`, goes to that page: `/webhooks/#rotate-a-signing-secret`. When the link text is the file name, such as `deployment.md`, the site shows the page title instead.
- A link to any other file or folder of the repository, such as `../CONTRIBUTING.md`, `./examples/verify-webhook.ts`, or `../LICENSE`, goes to that file on GitHub, on the `main` branch.
- An image with a relative path is copied into the site with the page.

The build fails on a link to a file that does not exist, to a path outside the repository, or to a heading that a Markdown file outside the site doesn't have. After the build, `src/integrations/built-links.ts` reads every built page and fails the build when a link, image, stylesheet or script inside the site has no target, or when an anchor has no matching heading. That covers the Markdown pages, the landing page and the navigation.

A test checks that the address of the maintainers' instance appears in no built file.

## Commands

Run them from the repository root after `pnpm install --frozen-lockfile`.

```sh
pnpm --filter @rondyr/docs dev        # development server, reloads when a file under docs/ changes
pnpm --filter @rondyr/docs build      # writes the site to apps/docs/dist/
pnpm --filter @rondyr/docs preview    # serves dist/ at http://localhost:4321
pnpm --filter @rondyr/docs test       # unit tests, build, then tests of the built site
pnpm --filter @rondyr/docs typecheck
```

The root `pnpm check` runs the tests, the build and the type check with the other packages, and lints and formats this package. CI uploads the built site of each run as the `documentation-site` artifact.

`RONDYR_DOCS_URL` sets the address of the site, for canonical links and the sitemap. It is an origin, such as `https://docs.example.com`, with no path. Without it, the build uses `http://localhost:4321`.

## Deploy

The `Deploy docs` workflow builds the site and uploads it to the `rondyr-docs` Worker after a push to `main` that changes `apps/docs/`, `docs/`, the dependencies or the workflow. It needs:

| Setting | Kind | Value |
| --- | --- | --- |
| `RONDYR_DOCS_URL` | Variable | The address of the site, such as `https://docs.example.com`, or `https://rondyr-docs.<subdomain>.workers.dev` |
| `CLOUDFLARE_API_TOKEN` | Secret | The token of the Worker's deployment. It needs `Workers Scripts Write` on the account and, for a custom domain, `Zone Read` and `Workers Routes Write` on the domain's zone |
| `CLOUDFLARE_ACCOUNT_ID` | Secret | The account of the Worker |

Without `RONDYR_DOCS_URL`, the workflow skips the deployment with a notice. With a custom domain, the zone must be active in the same Cloudflare account; Wrangler attaches the domain to the Worker, and Cloudflare creates its DNS record and certificate. A `workers.dev` address needs a `workers.dev` subdomain on the account.

To deploy by hand, build for the address first, then upload:

```sh
export RONDYR_DOCS_URL=https://docs.example.com
pnpm --filter @rondyr/docs build
pnpm --filter @rondyr/docs exec wrangler login
pnpm --filter @rondyr/docs run deploy
```

`scripts/deploy.ts` refuses to upload a build made for another address. A change to the site never deploys the Rondyr Worker: `scripts/deploy-scope.mjs` counts `apps/docs/` and `docs/` as changes outside the Worker.

## Theme

`src/styles/theme.css` takes the colors from `docs/brand/rondyr.svg`. The header shows the wordmark from `docs/brand/`. The build writes a light and a dark copy of it to `.astro/brand/` with fixed colors, because Safari draws an SVG image with the system's color scheme even when the reader picks the other theme in the header. The favicon uses the fixed colors in `docs/brand/rondyr-favicon.svg`.

`patches/lucode-starlight@1.0.0.patch` is the patch of usine.dev's documentation: pagination links wrap on narrow screens, and the mobile menu shows the sidebar's groups with links 44 pixels high. A fenced `mermaid` block renders to SVG at build time with [Pele](https://pele.run/).
