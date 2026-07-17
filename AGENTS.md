# AGENTS.md

Guidance for AI agents working in this repository.

## What this project is

**`@dobroslavlabs/oxlint`** — publishable Oxlint **JS plugin + Ultracite-style presets**.

|                    |                                                   |
| ------------------ | ------------------------------------------------- |
| Package            | `@dobroslavlabs/oxlint`                           |
| Repo               | https://github.com/dobroslavlabs/oxlint           |
| Author             | Dobroslav Radosavljevic                           |
| Plugin `meta.name` | `dobroslavlabs` → rule IDs `dobroslavlabs/<rule>` |
| License            | MIT                                               |

**Surfaces**

- **React / JSX** — design-system oriented rules (e.g. ban native HTML)
- **Core / JS+TS** — plain language rules (e.g. require JSDoc on complex functions)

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
    react/no-native-html.ts     # JSX/TSX rules
    core/                       # JS/TS rules (e.g. require-jsdoc)
  presets/
    core.ts                     # → @dobroslavlabs/oxlint/core
    react.ts                    # → @dobroslavlabs/oxlint/react (* .{jsx,tsx})
    recommended.ts              # extends core + react
tests/rules/<surface>/*.test.ts
dist/                           # generated (published)
oxlint.config.ts                # Ultracite + @dobroslavlabs/oxlint/recommended (needs dist/)
oxfmt.config.ts
tsconfig.json
tsdown.config.ts
vitest.config.ts
.vscode/                        # Oxc extension + on-save actions
.github/workflows/ci.yml
```

### Package exports

| Export                              | Kind                      |
| ----------------------------------- | ------------------------- |
| `@dobroslavlabs/oxlint`             | Plugin                    |
| `@dobroslavlabs/oxlint/recommended` | Preset                    |
| `@dobroslavlabs/oxlint/react`       | Preset (JSX/TSX override) |
| `@dobroslavlabs/oxlint/core`        | Preset (JS/TS)            |

Presets include `jsPlugins: ["@dobroslavlabs/oxlint"]`.

## Current rules

### `dobroslavlabs/require-jsdoc` (core)

- File: `src/rules/core/require-jsdoc.ts`
- Enabled by **core** / **recommended** presets
- Requires descriptive JSDoc on complex function declarations, named bindings, and class methods/fields
- Defaults: `minStatements: 4`, `minParams: 3`, `minComplexity: 3`
- Skips inline callbacks and object-literal methods
- Options: `{ minStatements?: number; minParams?: number; minComplexity?: number }`

### `dobroslavlabs/no-native-html` (react)

- File: `src/rules/react/no-native-html.ts`
- Enabled by **react** / **recommended** presets (override: `**/*.{jsx,tsx}`)
- Default tags: `HIGH_CONFIDENCE_TAGS` (no `div` / `span` by default)
- Allows PascalCase and `Foo.Bar`
- Messages use `SUGGESTED_COMPONENTS` / `suggestComponent`
- Options: `{ tags?: string[] }`

## How to add a new rule

1. Folder: `src/rules/react/<name>.ts` or `src/rules/core/<name>.ts`
2. `defineRule` with `createOnce` + `before`/`after` when useful
3. Register in `src/index.ts` → `rules`
4. Enable in the matching preset (React rules stay inside the `**/*.{jsx,tsx}` override)
5. Add `tests/rules/<surface>/<name>.test.ts`
6. Export public helpers from `src/index.ts` only if needed
7. Update `README.md`
8. `bun run check`

### Conventions

- Extensionless relative imports only — oxlint `import/extensions: "never"` (not enforceable in tsconfig)
- React messages: point at existing UI components by name (`<Button>`), never import paths
- Sensible defaults; options for overrides
- Don’t put JSX-only rules in the **core** preset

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
