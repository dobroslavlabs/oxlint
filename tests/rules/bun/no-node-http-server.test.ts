import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noNodeHttpServer } from "../../../src/rules/bun/no-node-http-server";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-node-http-server", noNodeHttpServer, {
  valid: [
    {
      ...ts,
      code: `Bun.serve({ fetch() { return new Response('ok') } })`,
    },
    {
      ...ts,
      code: `import http from 'node:http'\nhttp.request('http://example.com')`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `import http from 'node:http'\nhttp.createServer((req, res) => res.end('ok')).listen(3000)`,
      errors: [{ messageId: "nodeHttpServer" }],
    },
    {
      ...ts,
      code: `import { createServer } from 'https'\ncreateServer()`,
      errors: [{ messageId: "nodeHttpServer" }],
    },
    {
      ...ts,
      code: `require('http').createServer()`,
      errors: [{ messageId: "nodeHttpServer" }],
    },
  ],
});
