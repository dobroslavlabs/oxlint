import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { preferStatusHelper } from "../../../src/rules/elysia/prefer-status-helper";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };
const elysiaImport = `import { Elysia, status } from 'elysia'\n`;

tester.run("prefer-status-helper", preferStatusHelper, {
  valid: [
    {
      ...ts,
      code: `${elysiaImport}app.get('/', () => status(418, 'teapot'))`,
    },
    {
      ...ts,
      code: `${elysiaImport}function outside({ set }: { set: { status: number } }) { set.status = 400 }`,
    },
    // Lifecycle hook still prefers status(); this one already uses it
    {
      ...ts,
      code: `${elysiaImport}app.onBeforeHandle(() => status(401))`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `${elysiaImport}app.get('/', ({ set }) => { set.status = 418; return 'x' })`,
      errors: [{ messageId: "preferStatus" }],
    },
    // Named handler
    {
      ...ts,
      code: `${elysiaImport}const handler = ({ set }: { set: { status: number } }) => { set.status = 400; return 'x' }\napp.get('/', handler)`,
      errors: [{ messageId: "preferStatus" }],
    },
    // beforeHandle hook
    {
      ...ts,
      code: `${elysiaImport}app.get('/', () => 'ok', { beforeHandle: ({ set }) => { set.status = 401 } })`,
      errors: [{ messageId: "preferStatus" }],
    },
  ],
});
