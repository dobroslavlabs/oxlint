import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { requireResponseSchema } from "../../../src/rules/elysia/require-response-schema";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };
const elysiaImport = `import { Elysia, t, status } from 'elysia'\n`;

tester.run("require-response-schema", requireResponseSchema, {
  valid: [
    {
      ...ts,
      code: `${elysiaImport}app.get('/', () => 'ok')`,
    },
    {
      ...ts,
      code: `${elysiaImport}app.get('/', () => status(200, 'ok'), { response: t.String() })`,
    },
    // Express-style res.status — not Elysia status()
    {
      ...ts,
      code: `${elysiaImport}app.get('/', (req, res) => res.status(400).send('x'))`,
    },
    // Named handler with response schema
    {
      ...ts,
      code: `${elysiaImport}const handler = () => status(418, 'teapot')\napp.get('/', handler, { response: t.String() })`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `${elysiaImport}app.get('/', () => status(418, 'teapot'))`,
      errors: [{ messageId: "missingResponse", data: { method: "get" } }],
    },
    {
      ...ts,
      code: `${elysiaImport}app.post('/', () => status(400, 'bad'), { body: t.Object({}) })`,
      errors: [{ messageId: "missingResponse", data: { method: "post" } }],
    },
  ],
});
