# Working on Sonoran Pain and Wellness

This repository contains the public website for a physician-directed, private-pay practice in North Phoenix. The design should help a patient understand stem cell therapy and request a conversation with Dr. Ruchir Gupta.

## Start a design or content task

1. Find the route, its purpose, and its copy brief in the [sitemap](docs/sitemap.md). Each brief supplies the section order, words to display, and CTA destination.
2. Use the [brand guidelines](docs/brand-guidelines.md), [visual kit](docs/brand/style-kit.html), and [CSS tokens](docs/brand/tokens.css). The selected cactus-and-mountains identity appears in the brochure. Use the logo guidance when placing it.
3. Follow the [website rules](RULES.md) for medical language, practice facts, and use of assets. The [forms and video brief](docs/forms-and-video.md) owns shared field labels, states, and proposed scripts.

## Implementing a route

- Use pnpm, strict TypeScript, the Next.js App Router, and the `@/*` alias. Read the relevant guide shipped with this version in `node_modules/next/dist/docs/` before changing application code.
- Put routes and metadata in `src/app/`, reusable UI in `src/components/`, and site copy in `src/i18n/`. Use Server Components by default. Isolate client behavior to the parts that need it.
- Use vanilla CSS. Map the design tokens into `src/app/globals.css` once and import namespaced component styles through the root layout. Reuse the shared header, footer, and button.
- Keep client originals and internal references in `docs/`. Only reviewed web exports belong in `public/`. A documentation or design-brief task can be completed entirely outside the running application.
- Use the full practice name in metadata. The page briefs give the intended full title. Apply the root title template once.

## Checking changes

For site work, run `pnpm lint`, `pnpm typecheck`, and `pnpm build`. Check the changed route at 320px and a desktop width, with keyboard navigation. For a form, test validation, a failed request, a retry, and a confirmed receipt with synthetic contact details. For documentation, verify local links, source facts, swatches, and consistency with the other briefs.
