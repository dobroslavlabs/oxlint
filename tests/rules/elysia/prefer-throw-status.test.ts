import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { preferThrowStatus } from "../../../src/rules/elysia/prefer-throw-status";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };
const elysiaImport = `import { Elysia, t, status } from 'elysia'\n`;

tester.run("prefer-throw-status", preferThrowStatus, {
  valid: [
    {
      ...ts,
      code: `${elysiaImport}app.get('/', () => { throw status(400, 'bad') })`,
    },
    {
      ...ts,
      code: `${elysiaImport}function outside() { throw new Error('x') }`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `${elysiaImport}app.get('/', () => { throw new Error('x') })`,
      errors: [{ messageId: "throwError" }],
    },
    {
      ...ts,
      code: `${elysiaImport}app.post('/', () => { throw 'nope' }, { body: t.Any() })`,
      errors: [{ messageId: "throwLiteral" }],
    },
  ],
});
