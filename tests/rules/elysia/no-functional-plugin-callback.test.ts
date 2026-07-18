import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noFunctionalPluginCallback } from "../../../src/rules/elysia/no-functional-plugin-callback";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };
const elysiaImport = `import { Elysia } from 'elysia'\n`;

tester.run("no-functional-plugin-callback", noFunctionalPluginCallback, {
  valid: [
    { ...ts, code: `${elysiaImport}app.use(authPlugin)` },
    { ...ts, code: `${elysiaImport}app.use(new Elysia({ name: 'x' }))` },
    // Express .use without elysia import — gated off
    { ...ts, code: `app.use((req, res, next) => next())` },
  ],
  invalid: [
    {
      ...ts,
      code: `${elysiaImport}app.use((app) => app.get('/', () => 'ok'))`,
      errors: [{ messageId: "functionalPlugin" }],
    },
    {
      ...ts,
      code: `${elysiaImport}app.use(function (app) { return app })`,
      errors: [{ messageId: "functionalPlugin" }],
    },
  ],
});
