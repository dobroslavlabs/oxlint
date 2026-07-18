import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { preferBunSqliteStrict } from "../../../src/rules/bun/prefer-bun-sqlite-strict";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("prefer-bun-sqlite-strict", preferBunSqliteStrict, {
  valid: [
    {
      ...ts,
      code: `import { Database } from 'bun:sqlite'\nnew Database(':memory:', { strict: true })`,
    },
    {
      ...ts,
      code: `import { Database } from 'bun:sqlite'\nnew Database(':memory:', { strict: true as const })`,
    },
    {
      ...ts,
      code: `import { Database } from 'bun:sqlite'\nnew Database(':memory:', { ...opts })`,
    },
    {
      ...ts,
      code: `import { Database } from 'bun:sqlite'\nnew Database(':memory:', ...args)`,
    },
    {
      ...ts,
      code: `class Database {}\nnew Database()`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `import { Database } from 'bun:sqlite'\nnew Database(':memory:')`,
      errors: [{ messageId: "preferStrict" }],
    },
    {
      ...ts,
      code: `import { Database } from 'bun:sqlite'\nnew Database('db.sqlite', { readonly: true })`,
      errors: [{ messageId: "preferStrict" }],
    },
  ],
});
