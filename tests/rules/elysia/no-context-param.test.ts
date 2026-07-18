import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noContextParam } from "../../../src/rules/elysia/no-context-param";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };
const elysiaImport = `import { Elysia, type Context } from 'elysia'\n`;

tester.run("no-context-param", noContextParam, {
  valid: [
    { ...ts, code: `${elysiaImport}app.get('/', ({ body }) => body)` },
    {
      ...ts,
      code: `${elysiaImport}function handle({ body }: { body: string }) { return body }`,
    },
    {
      ...ts,
      code: `${elysiaImport}class C { static root(context: Context) { return context } }`,
    },
    // No elysia import — rule is gated off
    { ...ts, code: `function root(context: Context) { return context }` },
  ],
  invalid: [
    {
      ...ts,
      code: `${elysiaImport}function root(context: Context) { return context }`,
      errors: [{ messageId: "contextParam" }],
    },
    {
      ...ts,
      code: `${elysiaImport}const root = (context: Context) => context`,
      errors: [{ messageId: "contextParam" }],
    },
    {
      ...ts,
      code: `${elysiaImport}const root = (context: Context | undefined) => context`,
      errors: [{ messageId: "contextParam" }],
    },
    {
      ...ts,
      code: `${elysiaImport}const c = { root(context: Context) { return context } }`,
      errors: [{ messageId: "contextParam" }],
    },
  ],
});
