import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { preferBunFileRead } from "../../../src/rules/bun/prefer-bun-file-read";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("prefer-bun-file-read", preferBunFileRead, {
  valid: [
    { ...ts, code: `const text = await Bun.file('a.txt').text()` },
    {
      ...ts,
      code: `import { readdir } from 'node:fs/promises'\nawait readdir('.')`,
    },
    {
      ...ts,
      code: `import { readFile } from 'node:fs/promises'\nawait readFile('a.txt')`,
      filename: "foo.test.ts",
    },
  ],
  invalid: [
    {
      ...ts,
      code: `import { readFile } from 'node:fs/promises'\nawait readFile('a.txt', 'utf8')`,
      errors: [{ messageId: "preferBunFile", data: { method: "readFile" } }],
    },
    {
      ...ts,
      code: `import fs from 'node:fs'\nfs.readFileSync('a.txt', 'utf8')`,
      errors: [
        { messageId: "preferBunFile", data: { method: "readFileSync" } },
      ],
    },
    {
      ...ts,
      code: `import * as fs from 'fs'\nawait fs.promises.readFile('a.txt')`,
      errors: [{ messageId: "preferBunFile", data: { method: "readFile" } }],
    },
    {
      ...ts,
      code: `require('fs').readFileSync('a.txt', 'utf8')`,
      errors: [
        { messageId: "preferBunFile", data: { method: "readFileSync" } },
      ],
    },
    {
      ...ts,
      code: `require('node:fs').promises.readFile('a.txt')`,
      errors: [{ messageId: "preferBunFile", data: { method: "readFile" } }],
    },
  ],
});
