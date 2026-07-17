# @dobroslavlabs/oxlint

Custom [Oxlint](https://oxc.rs/docs/guide/usage/linter) **JS plugin + Ultracite-style presets** for JS/TS and React/JSX.

- **Package:** [`@dobroslavlabs/oxlint`](https://www.npmjs.com/package/@dobroslavlabs/oxlint)
- **Repo:** [github.com/dobroslavlabs/oxlint](https://github.com/dobroslavlabs/oxlint)
- **Author:** [Dobroslav Radosavljevic](https://github.com/dobroslavlabs)
- **Rule IDs:** `dobroslavlabs/<rule>`

## Quick start

```bash
bun add -d oxlint @dobroslavlabs/oxlint
```

```ts
// oxlint.config.ts
import { defineConfig } from "oxlint";
import recommended from "@dobroslavlabs/oxlint/recommended";

export default defineConfig({
  extends: [recommended],
});
```

Or pick surfaces:

```ts
import { defineConfig } from "oxlint";
import core from "@dobroslavlabs/oxlint/core"; // JS/TS (growing)
import react from "@dobroslavlabs/oxlint/react"; // JSX/TSX

export default defineConfig({
  extends: [core, react],
});
```

## Presets

| Import | Scope | Enables |
| --- | --- | --- |
| `@dobroslavlabs/oxlint/recommended` | core + react | Full set (default) |
| `@dobroslavlabs/oxlint/react` | `**/*.{jsx,tsx}` | React/JSX rules |
| `@dobroslavlabs/oxlint/core` | all files | Plain JS/TS rules |
| `@dobroslavlabs/oxlint` | — | Plugin only; enable `dobroslavlabs/*` yourself |

Each preset sets `jsPlugins: ["@dobroslavlabs/oxlint"]` and turns on the matching rules.

## Rules

### Core — `dobroslavlabs/require-jsdoc`

Requires a **descriptive** JSDoc comment on complex functions: declarations, named `const`/`let`/`var` bindings, and class methods / fields. Inline callbacks and object-literal methods are skipped.

A function is complex when any default threshold is met:

| Option          | Default | Triggers when                 |
| --------------- | ------- | ----------------------------- |
| `minStatements` | `4`     | Top-level body statements ≥ N |
| `minParams`     | `3`     | Parameters ≥ N                |
| `minComplexity` | `3`     | Cyclomatic complexity ≥ N     |

JSDoc that is missing, or tags-only (`@param` / `@returns` with no description text), is reported.

```ts
"dobroslavlabs/require-jsdoc": ["error", { minStatements: 5, minParams: 4 }]
```

### React — `dobroslavlabs/no-native-html`

Bans high-confidence native HTML in JSX/TSX and points to existing UI components (e.g. `<button>` → `<Button>`, `<hr>` → `<Separator>`, `<table>` → `<Table>`). No import paths are baked in.

| Allowed                          | Banned by default                       |
| -------------------------------- | --------------------------------------- |
| PascalCase components, `Foo.Bar` | Forms, media, lists, tables, dialogs, … |
| Layout: `div`, `span`, landmarks | See ban list below                      |

**Default ban list:**  
`button` · `a` · `input` · `textarea` · `select` · `option` · `optgroup` · `label` · `img` · `video` · `audio` · `picture` · `source` · `iframe` · `dialog` · `details` · `summary` · `progress` · `ul` · `ol` · `li` · `table` · `thead` · `tbody` · `tfoot` · `tr` · `th` · `td` · `caption` · `hr`

```ts
"dobroslavlabs/no-native-html": ["error", { tags: ["button", "a"] }]
```

## Develop

```bash
bun install
bun run test        # Vitest + Oxlint RuleTester (Node 22+)
bun run typecheck   # strict TypeScript 7
bun run fmt         # oxfmt
bun run lint        # build + ultracite check (dogfoods this package)
bun run build       # tsdown → dist (publint + attw + unused)
bun run check       # build → typecheck → test → fmt:check → lint
```

Stack: [Bun](https://bun.sh) · TypeScript 7 · [Ultracite](https://www.ultracite.ai/) (oxlint + oxfmt) · [tsdown](https://tsdown.dev/) · [Vitest](https://vitest.dev) · `@oxlint/plugins`

CI (`.github/workflows/ci.yml`) runs `check` on **`main`** push/PR. It does **not** publish.

Editor: Oxc VS Code extension (format + fix on save — import sort via oxfmt, unused-import removal via oxlint).

## Publish (local only)

```bash
bun run login      # npm login --auth-type=web (browser / 2FA)
bun run pack:dry   # check + npm pack --dry-run
bun run release    # npm publish --access public
```

`prepublishOnly` runs `check`; `prepack` runs `build`.
