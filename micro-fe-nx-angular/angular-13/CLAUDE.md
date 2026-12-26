# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Nx 14.1.9 + Angular 13.3 micro frontend using Webpack Module Federation. `../angular-21` implements the same features on Angular 21; keep the two behaviourally equivalent so that `../SO-SANH.md` stays true. User-facing docs and UI text are in Vietnamese.

## Commands

Requires Node 16 (`nvm use 16.14.0`). The machine default may be Node 22, which Angular 13 does not support.

```bash
npm ci
npm start                                   # shell :4130, products :4131, cart :4132, orders :4133
npm run build                               # production build of all apps
npm test
npm run lint
npx nx build products                       # one project
npx nx test shared-cart-state --testFile=cart.store.spec.ts
npx nx test shared-cart-state --testNamePattern="cộng dồn"
npx nx affected --target=test --base=main
```

Project names differ from paths: `libs/shared/cart-state` is `shared-cart-state`, `libs/products/feature-reviews` is `products-feature-reviews`.

## Architecture

- `apps/shell` is the host. `src/main.ts` fetches `src/assets/module-federation.manifest.json`, calls `setRemoteDefinitions`, and only then imports `bootstrap.ts`. Angular code must stay behind that dynamic import so shared modules resolve first.
- `apps/products`, `apps/cart` and `apps/orders` are remotes. Each exposes `./Module` (`remote-entry/entry.module.ts`, always exporting `RemoteEntryModule`) through its `module-federation.config.js`. Their `AppModule` is only used when the remote runs standalone.
- Shell routes load remotes through the `remote(name)` helper in `apps/shell/src/app/app.module.ts`, which falls back to `RemoteUnavailableModule` when a remote is down.
- Apps never import each other. They communicate through `libs/shared/cart-state` (`CartStore`) and `libs/shared/order-state` (`OrderStore`, written by cart on checkout, read by orders), both BehaviorSubject based. Every app must get the same instance; `withModuleFederation` shares workspace libs as singletons automatically.
- Boundaries are enforced by lint: every project has a `scope:*` and a `type:*` tag in its `project.json`, and the rules are the `depConstraints` in `.eslintrc.json`. A new app needs its own `scope:*` tag and rule.

## Constraints

- Keep `remotes: []` in `apps/shell/module-federation.config.js`. Listing remotes there makes webpack emit static imports of their `remoteEntry.mjs` into `main.js`, so one unavailable remote stops the whole shell from starting.
- Because of that, `nx serve shell` does not start the remotes; use `npm start`. Its `--parallel` value must be at least the number of apps: `serve` never exits, so with a lower value the remaining apps never start.
- Keep `webpack` pinned to exactly `5.76.1`, the version Angular CLI 13.3 uses. A second webpack version breaks builds with `Cannot read properties of undefined (reading 'tap')`.
- Angular 13 has no standalone components, signals, typed forms, or `inject()` in components.
- `Cannot use 'import.meta' outside a module` in the dev console comes from `styles.js` and is harmless; production builds do not have it.
