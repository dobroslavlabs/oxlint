import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { requirePluginName } from "../../../src/rules/elysia/require-plugin-name";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "src/plugins/auth.ts" as const };
const elysiaImport = `import { Elysia } from 'elysia'\n`;

tester.run("require-plugin-name", requirePluginName, {
  valid: [
    {
      ...ts,
      code: `${elysiaImport}export const auth = new Elysia({ name: 'auth' }).get('/', () => 'ok')`,
    },
    {
      ...ts,
      code: `${elysiaImport}new Elysia().get('/', () => 'ok').listen(3000)`,
    },
    // Local (non-exported) feature instance — name optional
    {
      ...ts,
      code: `${elysiaImport}const auth = new Elysia({ prefix: '/auth' })`,
    },
    // Entrypoint path allowlist
    {
      filename: "src/main.ts",
      code: `${elysiaImport}export const app = new Elysia().get('/', () => 'ok')`,
    },
    // Feature module path — name optional per Elysia best-practice layout
    {
      filename: "src/modules/auth/index.ts",
      code: `${elysiaImport}export const auth = new Elysia({ prefix: '/auth' })`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `${elysiaImport}export const auth = new Elysia().get('/', () => 'ok')`,
      errors: [{ messageId: "missingName" }],
    },
    {
      ...ts,
      code: `${elysiaImport}export default new Elysia({ prefix: '/auth' })`,
      errors: [{ messageId: "missingName" }],
    },
  ],
});
