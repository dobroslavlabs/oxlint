import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { requireRouteSchema } from "../../../src/rules/elysia/require-route-schema";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };
const elysiaImport = `import { Elysia, t } from 'elysia'\n`;

tester.run("require-route-schema", requireRouteSchema, {
  valid: [
    { ...ts, code: `${elysiaImport}app.get('/', () => 'ok')` },
    {
      ...ts,
      code: `${elysiaImport}app.post('/', ({ body }) => body, { body: t.Object({}) })`,
    },
    {
      ...ts,
      code: `${elysiaImport}app.put('/:id', ({ params }) => params, { params: t.Object({ id: t.String() }) })`,
    },
    // Enclosing .guard() supplies schema
    {
      ...ts,
      code: `${elysiaImport}app.guard({ body: t.Object({}) }, (app) => app.post('/', ({ body }) => body))`,
    },
    // Hook object via identifier
    {
      ...ts,
      code: `${elysiaImport}const hook = { body: t.Object({}) }\napp.post('/', ({ body }) => body, hook)`,
    },
    // Spread may inject schema
    {
      ...ts,
      code: `${elysiaImport}app.post('/', ({ body }) => body, { ...shared })`,
    },
    // No elysia import — gated off
    { ...ts, code: `app.post('/', ({ body }) => body)` },
  ],
  invalid: [
    {
      ...ts,
      code: `${elysiaImport}app.post('/', ({ body }) => body)`,
      errors: [{ messageId: "missingSchema", data: { method: "post" } }],
    },
    {
      ...ts,
      code: `${elysiaImport}app.patch('/', () => 'ok', { beforeHandle: () => {} })`,
      errors: [{ messageId: "missingSchema", data: { method: "patch" } }],
    },
  ],
});
