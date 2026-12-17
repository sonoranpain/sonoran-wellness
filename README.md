# Sonoran Pain and Wellness

A Next.js App Router website with React, strict TypeScript, and vanilla CSS.

## Local development

Use Node.js 24 and pnpm 10.33.2.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000).

## Checks and production

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm start
```

Import this repository into Vercel and use the detected Next.js preset. The package specifies Node.js 24.x, and the homepage requires no environment variables. [Vercel’s Next.js guide](https://vercel.com/docs/frameworks/full-stack/nextjs)

## Domain and search

Set `SITE_URL` to the practice’s canonical HTTPS origin in the build and runtime environments. The pages are prerendered. Rebuild after changing the domain, form availability, or notice. The local default uses localhost and marks pages `noindex`. Vercel preview builds also emit `noindex`. A production build with a configured origin advertises its sitemap in `/robots.txt`. The sitemap includes Privacy once the practice has published its notice.

After launch, submit `/sitemap.xml` in the domain’s Search Console property and inspect the service and consultation URLs. Record a physician review date in [clinical reviews](src/i18n/clinical-reviews.ts) after Dr. Gupta reviews the corresponding page. Add verified office details to the visible site and its organization markup together.

## Consultation requests

Home, both service pages, and Request a Consultation share the callback form. Name and phone number are required. Patients can optionally choose a preferred weekday and time in Phoenix local time. Set the server variables in [.env.example](.env.example) for both build and runtime. The form opens when an approved notice and the selected transport are configured.

- **Privacy.** Supply the approved notice as plain text in `CONSULTATION_PRIVACY_NOTICE`, its ISO date (`YYYY-MM-DD`) in `CONSULTATION_PRIVACY_EFFECTIVE_DATE`, and the practice’s contact for privacy questions in `CONSULTATION_PRIVACY_CONTACT`. Blank lines separate paragraphs. Alternatively, set `CONSULTATION_PRIVACY_URL` to the HTTPS location of the full approved notice. The local `/privacy` route links to it. Use a destination distinct from the local privacy page.
- **SMTP.com.** Set `CONSULTATION_TRANSPORT=smtpcom`, `SMTP_API`, `SMTP_CHANNEL`, a provider-authenticated `CONSULTATION_FROM_EMAIL`, and the approved staff mailbox in `CONSULTATION_TO_EMAIL`. The Node server sends one plain-text staff notification through the SMTP.com v4 HTTPS API. The receipt requires provider acceptance with a message ID. Confirm that a synthetic request reaches the intended inbox before using the production channel.
- **HTTPS receiver.** Set `CONSULTATION_TRANSPORT=webhook` and `CONSULTATION_INTAKE_URL`. The receiver accepts a JSON POST with `fullName` and `phone`, plus `callbackDay` (a lowercase weekday from `monday` through `friday`) and `callbackTime` (`morning` or `afternoon` in Phoenix local time) when selected. It must deduplicate the `Idempotency-Key` and return 2xx after accepting the callback. Existing deployments with a receiver URL default to this mode. Each request uses one transport.
- **Retries and limits.** A confirmed rejection permits an explicit retry with the same request ID. An uncertain SMTP delivery retains its reservation for 24 hours. Check the provider’s activity before sending again. The server allows three attempts per normalized phone number per 15 minutes and 30 attempts per minute in total.
- **Multiple instances.** Configure the Upstash REST URL and token on serverless or multi-worker deployments to share reservations and limits across instances and restarts. A single local server keeps them in memory. Shared state contains keyed fingerprints, counters, and delivery status. Give preview tests a separate store and mailbox. [Upstash REST API](https://upstash.com/docs/redis/features/restapi)

## Films and artwork

The written introductions and questions are available before filming. Add approved web media under `public/` and register the actual duration, native video dimensions, video file, poster, English WebVTT captions, and transcript in [recordings](src/i18n/films.ts). The shared player enables the corresponding placements. The fallback images for the three WebGL scenes are local renders at standard and high density. Keep the approved source portrait and logo proportions when replacing them with higher-resolution masters.

## Project structure

- `src/app` contains routes, the root layout, and global styles.
- `src/components` contains shared UI. The root layout loads the component styles from `src/styles`.
- `src/i18n` contains site copy. Use `src/lib` for shared utilities and `src/types` for shared types.
- `public/images` and `public/fonts` hold local assets.
- Imports that start with `@/` resolve from `src`.
