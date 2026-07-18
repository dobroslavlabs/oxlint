import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { preferBunSqlite } from "../../../src/rules/bun/prefer-bun-sqlite";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("prefer-bun-sqlite", preferBunSqlite, {
  valid: [
    {
      ...ts,
      code: `import { Database } from 'bun:sqlite'\nnew Database(':memory:')`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `import Database from 'better-sqlite3'`,
      errors: [
        { messageId: "preferBunSqlite", data: { package: "better-sqlite3" } },
      ],
    },
    {
      ...ts,
      code: `const Database = require('sqlite3')`,
      errors: [{ messageId: "preferBunSqlite", data: { package: "sqlite3" } }],
    },
    {
      ...ts,
      code: `import { DatabaseSync } from 'node:sqlite'`,
      errors: [
        { messageId: "preferBunSqlite", data: { package: "node:sqlite" } },
      ],
    },
  ],
});
