import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noControllerContextClass } from "../../../src/rules/elysia/no-controller-context-class";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };
const elysiaImport = `import { Elysia, type Context } from 'elysia'\n`;

tester.run("no-controller-context-class", noControllerContextClass, {
  valid: [
    {
      ...ts,
      code: `${elysiaImport}class C { static doStuff(stuff: string) { return stuff } }`,
    },
    // Covered by no-context-param instead
    {
      ...ts,
      code: `${elysiaImport}function root(context: Context) { return context }`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `${elysiaImport}class Controller { static root(context: Context) { return context } }`,
      errors: [{ messageId: "contextClass" }],
    },
    {
      ...ts,
      code: `${elysiaImport}class Controller { root = (context: Context) => context }`,
      errors: [{ messageId: "contextClass" }],
    },
  ],
});
