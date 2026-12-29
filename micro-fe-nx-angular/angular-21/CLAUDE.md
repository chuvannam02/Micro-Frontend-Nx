# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Nx 22.7 + Angular 21.2 micro frontend using Native Federation (ES modules + import maps, no webpack). `../angular-13` implements the same features on Angular 13; keep the two behaviourally equivalent so that `../SO-SANH.md` stays true. User-facing docs and UI text are in Vietnamese.

## Commands

Requires Node 20.19+, 22.12+ or 24.

```bash
npm ci
npm start                                   # shell :4210, products :4211, cart :4212, orders :4213
npm run learn                               # learning app :4220
npm run build                               # production build of all apps
npm test
npm run lint
npx nx build products                       # one project
npx nx test cart-state --testFile=cart.store.spec.ts
npx nx test cart-state --testNamePattern="cộng dồn"
npx nx affected -t test lint build --base=main
```

If dependency resolution fails with `Cannot read properties of null (reading 'edgesOut')`, that is a bug in npm 10.8 (bundled with Node 22.12): use `npx npm@11 install`.

## Architecture

- `apps/shell` is the host. `src/main.ts` calls `initFederation('federation.manifest.json')` and passes the result `nf` to `bootstrap(nf)`, then `appConfig(nf)`, then `appRoutes(nf)`. Use `nf.loadRemoteModule`; the top-level `loadRemoteModule` export is deprecated.
- `apps/products`, `apps/cart` and `apps/orders` are remotes. Each exposes `./Routes` (`src/app/app.routes.ts`, always exporting `appRoutes`) through `federation.config.mjs`. Their `App` and `appConfig` are only used when the remote runs standalone; inside the shell, the shell's providers and router apply.
- `Reviews.id` and `ProductDetail.id` are signal inputs filled from the URL, so both the shell and the products router need `withComponentInputBinding()`.
- `remote(name)` in `apps/shell/src/app/app.routes.ts` falls back to `RemoteUnavailable` when a remote is down.
- Apps never import each other. They communicate through `libs/shared/cart-state` (`CartStore`) and `libs/shared/order-state` (`OrderStore`, written by cart on checkout, read by orders), both signal based. Every app must get the same instance, so both are listed in `sharedMappings` of all four `federation.config.mjs` files. Libs not listed there are bundled into each app.
- Boundaries are enforced by lint: every project has a `scope:*` and a `type:*` tag in its `project.json`, and the rules are the `depConstraints` in `eslint.config.mjs`. A new app needs its own `scope:*` tag and rule.
- In `project.json`, `build` and `serve` are federation wrappers around the real Angular targets `esbuild` and `serve-original`. Change Angular build options (budgets, styles, assets) in `esbuild` and the port in `serve-original`.
- `apps/learn` is a standalone tutorial app, not part of the federation. Lessons are listed in `src/app/lessons.ts`; `lessons*.spec.ts` assert the behaviour each lesson describes, including the deliberate mistakes in lessons 1, 9 and 11, so do not "fix" those. The interceptors of lesson 12 are registered in `app.config.ts` and run for every request of the app. `src/app/exercises/exercises.ts` throws on purpose: it is for the learner to fill in. Checklists and quiz questions live in `src/app/study/content.ts`, keyed by lesson path; `answers*.spec.ts` run the quizzed snippets against the real APIs, so extend them when adding a question about code behaviour. Specs that need running animations start with a `@vitest-environment-options` comment, because Angular looks for `getAnimations` once, while loading, and jsdom does not have it. HMR is off because it makes Angular load every `@defer` block eagerly.
- The labs of `apps/learn` live in `src/app/labs/<path>` and are listed in `labs.ts`. Each has `brief.ts` (five stages), `solution/`, `my-work/` and `<path>.spec.ts`, which runs the same tests against both; for `my-work` it skips stages above `STAGES_DONE`. `my-work/` is an unfinished skeleton on purpose: never fill it in. A test may only check what the brief says, so change the two together. Fake servers are provided on the lab's own route, not in `app.config.ts`. Tests do not type-check templates, so also run `npx ngc -p apps/learn/tsconfig.app.json --noEmit`.

## Constraints

- The `name` in `federation.config.mjs` must equal the key in `apps/shell/public/federation.manifest.json`.
- The app is zoneless: state shown in templates must be a signal (or go through `async` / `markForCheck`).
- `@angular-architects/native-federation-v4` must match Angular's major.minor. From Angular 22 the package drops the `-v4` suffix.
- Do not use the Nx `host` / `remote` / `federate-module` generators; they are webpack based and removed in Nx 24.
- Use `vitest-analog` as the unit test runner; `vitest-angular` depends on the `build` target that federation replaces.
