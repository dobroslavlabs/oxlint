import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { preferBunWrite } from "../../../src/rules/bun/prefer-bun-write";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("prefer-bun-write", preferBunWrite, {
  valid: [
    { ...ts, code: `await Bun.write('a.txt', 'hi')` },
    {
      ...ts,
      code: `import { appendFile } from 'node:fs/promises'\nawait appendFile('a.txt', 'x')`,
    },
    {
      ...ts,
      code: `import { mkdir } from 'node:fs/promises'\nawait mkdir('dir')`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `import { writeFile } from 'node:fs/promises'\nawait writeFile('a.txt', 'hi')`,
      errors: [{ messageId: "preferBunWrite", data: { method: "writeFile" } }],
    },
    {
      ...ts,
      code: `import fs from 'fs'\nfs.writeFileSync('a.txt', 'hi')`,
      errors: [
        { messageId: "preferBunWrite", data: { method: "writeFileSync" } },
      ],
    },
    {
      ...ts,
      code: `require('fs').writeFileSync('a.txt', 'hi')`,
      errors: [
        { messageId: "preferBunWrite", data: { method: "writeFileSync" } },
      ],
    },
  ],
});
