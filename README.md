# Sonoran Wellness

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
pnpm build
pnpm start
```

Import this repository into Vercel and use the detected Next.js preset. The package specifies Node.js 24.x, and the homepage requires no environment variables. [Vercel’s Next.js guide](https://vercel.com/docs/frameworks/full-stack/nextjs)

## Project structure

- `src/app` contains routes, the root layout, and global styles.
- `src/components` contains shared UI. The root layout loads the component styles from `src/styles`.
- `src/i18n` contains site copy. Use `src/lib` for shared utilities and `src/types` for shared types.
- `public/images` and `public/fonts` hold local assets.
- Imports that start with `@/` resolve from `src`.
