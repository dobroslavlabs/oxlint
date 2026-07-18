import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noCookieUndefinedCheck } from "../../../src/rules/elysia/no-cookie-undefined-check";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };
const elysiaImport = `import { Elysia } from 'elysia'\n`;

tester.run("no-cookie-undefined-check", noCookieUndefinedCheck, {
  valid: [
    { ...ts, code: `${elysiaImport}if (!cookie.session.value) {}` },
    { ...ts, code: `${elysiaImport}if (cookie.session.value == null) {}` },
    { ...ts, code: `${elysiaImport}session.value = 'x'` },
    // No elysia import
    { ...ts, code: `if (!cookie.session) {}` },
  ],
  invalid: [
    {
      ...ts,
      code: `${elysiaImport}if (!cookie.session) {}`,
      errors: [{ messageId: "cookieCheck" }],
    },
    {
      ...ts,
      code: `${elysiaImport}if (cookie.session == null) {}`,
      errors: [{ messageId: "cookieCheck" }],
    },
    {
      ...ts,
      code: `${elysiaImport}if (cookie.session) {}`,
      errors: [{ messageId: "cookieCheck" }],
    },
    {
      ...ts,
      code: `${elysiaImport}if (cookie?.session) {}`,
      errors: [{ messageId: "cookieCheck" }],
    },
    {
      ...ts,
      code: `${elysiaImport}cookie.session && doStuff()`,
      errors: [{ messageId: "cookieCheck" }],
    },
  ],
});
