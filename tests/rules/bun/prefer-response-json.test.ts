import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { preferResponseJson } from "../../../src/rules/bun/prefer-response-json";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("prefer-response-json", preferResponseJson, {
  valid: [
    { ...ts, code: `return Response.json({ ok: true })` },
    { ...ts, code: `res.end('plain')` },
    { ...ts, code: `JSON.stringify({ ok: true })` },
    // Stream / FileSink writes must not be flagged
    { ...ts, code: `stream.write(JSON.stringify({ ok: true }))` },
  ],
  invalid: [
    {
      ...ts,
      code: `res.end(JSON.stringify({ ok: true }))`,
      errors: [{ messageId: "preferResponseJson" }],
    },
    {
      ...ts,
      code: `res.send(JSON.stringify(data))`,
      errors: [{ messageId: "preferResponseJson" }],
    },
    {
      ...ts,
      code: `new Response(JSON.stringify({ ok: true }))`,
      errors: [{ messageId: "preferResponseJsonNew" }],
    },
  ],
});
