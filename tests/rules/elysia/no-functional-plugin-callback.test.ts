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
    // Named plugin instance — not a functional callback
    {
      ...ts,
      code: `${elysiaImport}export const route = new Elysia({ name: 'R' }).use(otherNamedPlugin)`,
    },
    // Effect Service.use inside an Elysia file must not be flagged
    {
      ...ts,
      code: `${elysiaImport}import { Effect } from 'effect'
class FooService { static use(f: any) { return f({}) } }
export const route = new Elysia({ name: 'R' }).get('/', () =>
  Effect.runPromise(FooService.use((service) => service))
)`,
    },
    {
      ...ts,
      code: `${elysiaImport}function run() {
  return SomeService.use((service) => service.doThing())
}`,
    },
    {
      ...ts,
      code: `${elysiaImport}function* run() {
  yield* AuthUserReadService.use((service) => {
    return service.getUser(userId)
  })
}`,
    },
    {
      ...ts,
      code: `${elysiaImport}Context.Service.use((service) => service.leave())`,
    },
    // Unknown receiver — not proven Elysia-shaped
    {
      ...ts,
      code: `${elysiaImport}app.use((app) => app.get('/', () => 'ok'))`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `${elysiaImport}export const plugin = new Elysia().use((app) => app.get('/', () => 'ok'))`,
      errors: [{ messageId: "functionalPlugin" }],
    },
    {
      ...ts,
      code: `${elysiaImport}const app = new Elysia()
app.use((app) => app.post('/x', () => 'ok'))`,
      errors: [{ messageId: "functionalPlugin" }],
    },
    {
      ...ts,
      code: `${elysiaImport}const app = new Elysia().get('/', () => 'ok')
app.use(function (app) { return app })`,
      errors: [{ messageId: "functionalPlugin" }],
    },
    {
      ...ts,
      code: `${elysiaImport}new Elysia({ name: 'p' }).use((plugin) => plugin.get('/', () => 'ok'))`,
      errors: [{ messageId: "functionalPlugin" }],
    },
  ],
});
