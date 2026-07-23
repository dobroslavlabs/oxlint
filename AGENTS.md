# AGENTS.md

Guidance for AI agents working in this repository.

## What this project is

**`@dobroslavlabs/oxlint`** — publishable Oxlint **JS plugin + Ultracite-style presets**.

|                    |                                                   |
| ------------------ | ------------------------------------------------- |
| Package            | `@dobroslavlabs/oxlint` (`0.1.3`)                 |
| Repo               | https://github.com/dobroslavlabs/oxlint           |
| Author             | Dobroslav Radosavljevic                           |
| Plugin `meta.name` | `dobroslavlabs` → rule IDs `dobroslavlabs/<rule>` |
| License            | MIT                                               |
| Changelog          | `CHANGELOG.md`                                    |

**Surfaces**

- **React / JSX** — design-system oriented rules (e.g. ban native HTML)
- **Core / JS+TS** — plain language rules (e.g. require JSDoc on complex functions)
- **Effect** — Effect v4 AST hygiene (opt-in `/effect`)
- **Elysia** — ElysiaJS best-practice hygiene (opt-in `/elysia`)
- **Bun** — prefer Bun-native APIs (opt-in `/bun`)
- **Zod** — Zod schema conventions (opt-in `/zod`)
- **TanStack Router** — super-strict typed navigation (opt-in `/tanstack-router`)

React-rule messages suggest existing UI components (`<Button>`, `<Table>`, …) but stay **import-path agnostic** (never `@/components/ui/…`).

## Stack

| Piece | Choice |
| --- | --- |
| Package manager | Bun (`@dobroslavlabs/oxlint: "."` self-link for dogfood) |
| Language | TypeScript 7 — see `tsconfig.json` (strict + `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `noPropertyAccessFromIndexSignature`, `noImplicitOverride`, `erasableSyntaxOnly`, unused locals/params, etc.) |
| Module resolution | `Bundler` + **extensionless** relative imports |
| Plugin API | `@oxlint/plugins` (`definePlugin`, `defineRule`, prefer `createOnce`) |
| Build | [tsdown](https://tsdown.dev/) → `dist/` (plugin + presets); publint + attw (esm-only) + unused |
| Tests | Vitest + `RuleTester` from `oxlint/plugins-dev` on **Node 22+** (not Bun’s test runtime) |
| Lint / format | [Ultracite](https://www.ultracite.ai/) oxlint (`core` + `vitest`) + oxfmt; dogfoods `@dobroslavlabs/oxlint/recommended` (requires `dist/` — build before typecheck/lint) |
| Local oxlint extras | `import/extensions: "never"`; `no-unused-vars` with `fix.imports: "safe-fix"` |
| Editor | `.vscode` — Oxc format (`source.format.oxc`) then fix-all (`source.fixAll.oxc`) on save |
| CI | `.github/workflows/ci.yml` on **`main`** only — no publish job |
| Publish | Local: `bun run login` → `bun run release` (npm web auth / 2FA) |

## Layout

```
src/
  index.ts                      # default: plugin (meta.name: "dobroslavlabs")
  rules/
    react/                      # JSX/TSX + React convention rules
    core/                       # JS/TS rules
    effect/                     # Effect / tagged-error rules
    elysia/                     # ElysiaJS best-practice rules
    bun/                        # Bun-native API preference rules
    zod/                        # Zod schema rules
    tanstack-router/            # TanStack Router typed-nav rules
  utils/                        # shared path / AST / JSX / effect / elysia / bun / tanstack-router helpers
  presets/
    core.ts                     # → @dobroslavlabs/oxlint/core
    react.ts                    # → @dobroslavlabs/oxlint/react
    effect.ts                   # → @dobroslavlabs/oxlint/effect (opt-in)
    elysia.ts                   # → @dobroslavlabs/oxlint/elysia (opt-in)
    bun.ts                      # → @dobroslavlabs/oxlint/bun (opt-in)
    zod.ts                      # → @dobroslavlabs/oxlint/zod (opt-in)
    tanstack-router.ts          # → @dobroslavlabs/oxlint/tanstack-router (opt-in)
    recommended.ts              # extends core + react
tests/rules/<surface>/*.test.ts
dist/                           # generated (published)
oxlint.config.ts                # Ultracite + @dobroslavlabs/oxlint/recommended (needs dist/)
oxfmt.config.ts
tsconfig.json
tsdown.config.ts
vitest.config.ts
.vscode/                        # Oxc format + on-save actions
.github/workflows/ci.yml
```

### Package exports

| Export                                  | Kind                             |
| --------------------------------------- | -------------------------------- |
| `@dobroslavlabs/oxlint`                 | Plugin                           |
| `@dobroslavlabs/oxlint/recommended`     | Preset (core + react)            |
| `@dobroslavlabs/oxlint/react`           | Preset (JSX/TSX override)        |
| `@dobroslavlabs/oxlint/core`            | Preset (JS/TS)                   |
| `@dobroslavlabs/oxlint/effect`          | Preset (Effect; opt-in)          |
| `@dobroslavlabs/oxlint/elysia`          | Preset (Elysia; opt-in)          |
| `@dobroslavlabs/oxlint/bun`             | Preset (Bun; opt-in)             |
| `@dobroslavlabs/oxlint/zod`             | Preset (Zod; opt-in)             |
| `@dobroslavlabs/oxlint/tanstack-router` | Preset (TanStack Router; opt-in) |

Presets include `jsPlugins: ["@dobroslavlabs/oxlint"]`.

## Current rules

### Core (enabled by **core** / **recommended**)

| Rule | File | Notes |
| --- | --- | --- |
| `require-jsdoc` | `rules/core/require-jsdoc.ts` | Defaults: `minStatements: 4`, `minParams: 3`, `minComplexity: 3` |
| `no-double-type-assertion` | `rules/core/no-double-type-assertion.ts` | Options: `{ allow?: string[] }` |
| `no-response-json-type-assertion` | `rules/core/no-response-json-type-assertion.ts` | Options: `{ allow?: string[] }` |
| `no-dom-target-type-assertion` | `rules/core/no-dom-target-type-assertion.ts` | Options: `{ allow?: string[] }` |
| `no-direct-process-env` | `rules/core/no-direct-process-env.ts` | Options: `{ allowKeys?, allow? }` |
| `no-index-barrels` | `rules/core/no-index-barrels.ts` | Options: `{ allow?: string[] }` (package entrypoints) |
| `no-index-imports` | `rules/core/no-index-imports.ts` | Options: `{ allow?: string[] }` |
| `no-pure-re-export-files` | `rules/core/no-pure-re-export-files.ts` | Options: `{ allow?: string[] }` |
| `no-forbidden-imports` | `rules/core/no-forbidden-imports.ts` | Options: `{ paths?, patterns?, allow? }` (no-op until configured) |

### React (enabled by **react** / **recommended**)

| Rule | File | Scope |
| --- | --- | --- |
| `no-native-html` | `rules/react/no-native-html.ts` | `**/*.{jsx,tsx}`; options `{ tags? }` |
| `no-react-namespace` | `rules/react/no-react-namespace.ts` | all files |
| `component-file-name-match` | `rules/react/component-file-name-match.ts` | `**/*.{jsx,tsx}` |
| `no-multi-component-files` | `rules/react/no-multi-component-files.ts` | `**/*.{jsx,tsx}` |
| `no-jsx-*` / `no-render-helper-*` | `rules/react/no-jsx-*.ts` etc. | `**/*.{jsx,tsx}`; JSX hygiene family |
| `hook-file-name-match` | `rules/react/hook-file-name-match.ts` | all files (targets `use-*.ts(x)`) |
| `no-multi-hook-files` | `rules/react/no-multi-hook-files.ts` | all files (targets `use-*.ts(x)`) |

### Effect (enabled by **effect** only — not in recommended)

| Rule | File | Notes |
| --- | --- | --- |
| `no-run-promise-in-domain` | `rules/effect/no-run-promise-in-domain.ts` | Boundary `allow` defaults (`/routes/`, `/runtime/`, …) |
| `no-run-promise-in-effect-tests` | `rules/effect/no-run-promise-in-effect-tests.ts` | Prefer `@effect/vitest` `it.effect` |
| `no-run-effect-inside-effect` | `rules/effect/no-run-effect-inside-effect.ts` | No runners inside `Effect.gen` / `Effect.fn` |
| `no-try-catch-in-effect-gen` | `rules/effect/no-try-catch-in-effect-gen.ts` | Use `Effect.try` / `catchTag` |
| `prefer-return-yield-star` | `rules/effect/prefer-return-yield-star.ts` | Terminal `yield*` → `return yield*` |
| `no-outdated-effect-api` | `rules/effect/no-outdated-effect-api.ts` | Curated v3 denylist (`apis` option) |
| `no-effect-run-sync-at-module-scope` | `rules/effect/no-effect-run-sync-at-module-scope.ts` | No top-level `runSync` |
| `no-singleton-service-export` | `rules/effect/no-singleton-service-export.ts` | No `export const xService = new …` |
| `require-tagged-error-class` | `rules/effect/require-tagged-error-class.ts` | Prefer `Schema.TaggedErrorClass` |
| `require-tagged-error-message` | `rules/effect/require-tagged-error-message.ts` | Require `message` on TaggedErrorClass schema |
| `no-effect-wrapper-helpers` | `rules/effect/no-effect-wrapper-helpers.ts` | Ban unwrap / fromResult bridges |
| `no-multiple-effect-provide` | `rules/effect/no-multiple-effect-provide.ts` | Prefer composed Layers |
| `prefer-effect-fn` | `rules/effect/prefer-effect-fn.ts` | Prefer `Effect.fn("Name")` over bare gen |
| `no-tagged-error-instanceof` | `rules/effect/no-tagged-error-instanceof.ts` | Options: `{ suffix?, allow? }` |
| `no-generic-error-in-fail` | `rules/effect/no-generic-error-in-fail.ts` | Options: `{ methods?, allow? }` |

### Zod (enabled by **zod** only — not in recommended)

| Rule | File | Notes |
| --- | --- | --- |
| `zod-modern-format-validators` | `rules/zod/zod-modern-format-validators.ts` | `z.string().email()` → `z.email()` |
| `zod-schema-naming` | `rules/zod/zod-schema-naming.ts` | Exported `*Schema` PascalCase |

### Elysia (enabled by **elysia** only — not in recommended)

Gated to files that import `elysia` / `elysia/*`.

| Rule | File | Notes |
| --- | --- | --- |
| `no-context-param` | `rules/elysia/no-context-param.ts` | Destructure handler fields |
| `prefer-status-helper` | `rules/elysia/prefer-status-helper.ts` | Prefer `status()` over `set.status` |
| `require-route-schema` | `rules/elysia/require-route-schema.ts` | Default methods: post/put/patch; honors guard/group |
| `require-plugin-name` | `rules/elysia/require-plugin-name.ts` | Exported plugins only; skip `.listen` / entry allowlist |
| `no-functional-plugin-callback` | `rules/elysia/no-functional-plugin-callback.ts` | Prefer instance plugins |
| `no-controller-context-class` | `rules/elysia/no-controller-context-class.ts` | No `Context` on class methods |
| `prefer-throw-status` | `rules/elysia/prefer-throw-status.ts` | Prefer `status()` throws |
| `no-cookie-undefined-check` | `rules/elysia/no-cookie-undefined-check.ts` | Check `.value` (`?.` / `&&` covered) |
| `require-response-schema` | `rules/elysia/require-response-schema.ts` | Bare `status()` only (not `res.status`) |

### Bun (enabled by **bun** only — not in recommended)

Opt-in for Bun apps (no import gate). Does not ban `node:fs` directory APIs.

| Rule | File | Notes |
| --- | --- | --- |
| `prefer-bun-file-read` | `rules/bun/prefer-bun-file-read.ts` | `readFile*` → `Bun.file` |
| `prefer-bun-write` | `rules/bun/prefer-bun-write.ts` | `writeFile*` → `Bun.write` |
| `prefer-bun-spawn` | `rules/bun/prefer-bun-spawn.ts` | spawn/fork/execFile → `Bun.spawn*` |
| `prefer-import-meta-paths` | `rules/bun/prefer-import-meta-paths.ts` | `__dirname` / `__filename` |
| `no-node-http-server` | `rules/bun/no-node-http-server.ts` | Ban `createServer` |
| `prefer-bun-sqlite` | `rules/bun/prefer-bun-sqlite.ts` | Defaults: better-sqlite3, sqlite3, node:sqlite |
| `prefer-bun-sqlite-strict` | `rules/bun/prefer-bun-sqlite-strict.ts` | `{ strict: true }` |
| `prefer-bun-shell` | `rules/bun/prefer-bun-shell.ts` | execa / `exec*` shell strings |
| `prefer-response-json` | `rules/bun/prefer-response-json.ts` | Prefer `Response.json` |
| `no-bun-sleep-sync-in-async` | `rules/bun/no-bun-sleep-sync-in-async.ts` | Prefer `await Bun.sleep` |

### TanStack Router (enabled by **tanstack-router** only — not in recommended)

Gated to files that import `@tanstack/react-router`, `@tanstack/solid-router`, or Start re-exports. Super-strict: `to` must be a static string literal.

| Rule | File | Notes |
| --- | --- | --- |
| `no-dynamic-router-to` | `rules/tanstack-router/no-dynamic-router-to.ts` | Ban non-literal `to` (templates/concat/vars) |
| `no-router-href` | `rules/tanstack-router/no-router-href.ts` | Ban `href` except external URL literals |
| `no-relative-router-to-without-from` | `rules/tanstack-router/no-relative-router-to-without-from.ts` | Relative `to` requires `from` |
| `no-router-type-assertion` | `rules/tanstack-router/no-router-type-assertion.ts` | Ban casts that bypass router inference |
| `require-router-hook-from` | `rules/tanstack-router/require-router-hook-from.ts` | Bare hooks need `from` / `strict: false` |
| `no-imperative-location-navigation` | `rules/tanstack-router/no-imperative-location-navigation.ts` | Ban `location` / `history` navigation |

Shared helpers live in `src/utils/{path,ast,jsx,effect,elysia,bun,tanstack-router}.ts`. Most convention rules accept `{ allow?: string[] }` path substrings. Pair `/effect` with `@effect/language-service` for type-aware checks.

## How to add a new rule

1. Folder: `src/rules/react/<name>.ts`, `src/rules/core/<name>.ts`, `src/rules/effect/<name>.ts`, `src/rules/elysia/<name>.ts`, `src/rules/bun/<name>.ts`, `src/rules/zod/<name>.ts`, or `src/rules/tanstack-router/<name>.ts`
2. `defineRule` with `createOnce` + `before`/`after` when useful
3. Register in `src/index.ts` → `rules`
4. Enable in the matching preset (JSX-only rules stay inside the `**/*.{jsx,tsx}` override; hook file-shape rules may sit at the react preset root; Effect/Elysia/Bun/Zod/TanStack Router rules go in `/effect`, `/elysia`, `/bun`, `/zod`, or `/tanstack-router`, not `/recommended`)
5. Add `tests/rules/<surface>/<name>.test.ts`
6. Export public helpers from `src/index.ts` only if needed
7. Update `README.md`
8. `bun run check`

### Conventions

- Extensionless relative imports only — oxlint `import/extensions: "never"` (not enforceable in tsconfig)
- React messages: point at existing UI components by name (`<Button>`), never import paths
- Sensible defaults; options for overrides
- Don’t put JSX-only rules in the **core** preset
- Don’t put Zod, Effect, Elysia, Bun, or TanStack Router rules in **core** / **recommended** — use `/zod`, `/effect`, `/elysia`, `/bun`, and `/tanstack-router`

## How to add tests

Use Oxlint **`RuleTester`** from [`oxlint/plugins-dev`](https://oxc.rs/docs/guide/usage/linter/writing-js-plugins.html) (ESLint-compatible; [ESLint RuleTester](https://eslint.org/docs/latest/integrate/nodejs-api#ruletester)). Run via Vitest on **Node 22+**.

Also: [Writing JS Plugins](https://oxc.rs/docs/guide/usage/linter/writing-js-plugins.html) · [JS Plugins](https://oxc.rs/docs/guide/usage/linter/js-plugins.html). Types: `oxlint/dist/plugins-dev.d.ts`.

### Layout

- `tests/rules/<surface>/<rule-name>.test.ts` mirrors `src/rules/<surface>/`
- Import the rule from **source** (extensionless), not `dist/`

### Boilerplate

```ts
import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { myRule } from "../../../src/rules/react/my-rule";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("my-rule", myRule, {
  valid: [/* ... */],
  invalid: [/* ... */],
});
```

### `valid` / `invalid`

| Bucket    | Purpose                                     |
| --------- | ------------------------------------------- |
| `valid`   | Must not report (`string` or `{ code, … }`) |
| `invalid` | Must report (`code` + `errors`)             |

Cover both sides when behavior changes.

### Common case fields

| Field             | Notes                                              |
| ----------------- | -------------------------------------------------- |
| `code`            | Required                                           |
| `filename`        | **Required for JSX** — `"file.tsx"` / `"file.jsx"` |
| `options`         | Rule options array                                 |
| `name` / `only`   | Labels / isolation                                 |
| `output`          | Autofix expectation (`null` = no fix)              |
| `languageOptions` | `sourceType`, `globals`, `parserOptions`, …        |

### Errors

Prefer `messageId` + `data` over raw `message` strings:

```ts
errors: [
  { messageId: "forbidden", data: { tag: "button", component: "Button" } },
];
```

One error object per diagnostic, source order. Local helpers (e.g. `err(tag, component)`) are fine.

### Checklist

1. Defaults + allowed escapes
2. Custom `options`
3. Correct `filename` for JSX vs plain TS
4. Fixes: matching `output` / `output: null`
5. Assert `data` when messages use placeholders
6. Enable in the correct **preset**
7. `bun run test` or `bun run check`

### Don’t

- Bun test runner for RuleTester
- Design-system import paths in messages/expectations
- Missing `filename` on JSX snippets
- JSX-only rules in **core**

## Commands

```bash
bun install
bun run test / test:watch
bun run typecheck
bun run build          # tsdown + publint + attw + unused
bun run fmt / fmt:check
bun run lint / lint:fix
bun run check          # build → typecheck → test → fmt:check → ultracite check
bun run pack:dry       # check + npm pack --dry-run
bun run login          # npm login --auth-type=web
bun run release        # npm publish --access public (local only)
```

`prepublishOnly` → `check`; `prepack` → `build`. Never publish from CI.

## Do / don’t

**Do:** rules + tests + preset registration together; keep `@oxlint/plugins` as a runtime dep; treat `dist/` as generated.

**Don’t:** RuleTester under Bun; hardcode UI import paths; blanket-ban `div`/`span` without an opt-in; commit `*.tgz`.

## Oxlint plugin limits

JS plugins are alpha. Supported: AST visitors, fixes, options, selectors, scopes, …  
Not yet: type-aware rules, custom parsers (Vue/Svelte/…).
