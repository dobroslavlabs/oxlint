import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { preferBunSpawn } from "../../../src/rules/bun/prefer-bun-spawn";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("prefer-bun-spawn", preferBunSpawn, {
  valid: [
    { ...ts, code: `Bun.spawn(['echo', 'hi'])` },
    { ...ts, code: `Bun.spawnSync(['echo', 'hi'])` },
    // Shell strings belong to prefer-bun-shell
    {
      ...ts,
      code: `import { exec } from 'node:child_process'\nexec('ls')`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `import { spawn } from 'node:child_process'\nspawn('echo', ['hi'])`,
      errors: [
        {
          messageId: "preferBunSpawn",
          data: { method: "spawn", prefer: "Bun.spawn" },
        },
      ],
    },
    {
      ...ts,
      code: `import cp from 'child_process'\ncp.spawnSync('echo', ['hi'])`,
      errors: [
        {
          messageId: "preferBunSpawn",
          data: { method: "spawnSync", prefer: "Bun.spawnSync" },
        },
      ],
    },
    {
      ...ts,
      code: `import { fork } from 'child_process'\nfork('./worker.js')`,
      errors: [
        {
          messageId: "preferBunSpawn",
          data: { method: "fork", prefer: "Bun.spawn" },
        },
      ],
    },
    {
      ...ts,
      code: `require('child_process').spawnSync('echo', ['hi'])`,
      errors: [
        {
          messageId: "preferBunSpawn",
          data: { method: "spawnSync", prefer: "Bun.spawnSync" },
        },
      ],
    },
  ],
});
