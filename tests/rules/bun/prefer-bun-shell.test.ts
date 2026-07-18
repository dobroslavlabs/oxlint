import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { preferBunShell } from "../../../src/rules/bun/prefer-bun-shell";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("prefer-bun-shell", preferBunShell, {
  valid: [
    { ...ts, code: `import { $ } from 'bun'\nawait $\`ls\`` },
    {
      ...ts,
      code: `import { spawn } from 'node:child_process'\nspawn('echo', ['hi'])`,
    },
    {
      ...ts,
      code: `import { execFile } from 'node:child_process'\nexecFile('ls', ['-la'])`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `import { execa } from 'execa'`,
      errors: [{ messageId: "preferShellPackage", data: { package: "execa" } }],
    },
    {
      ...ts,
      code: `import { exec } from 'node:child_process'\nexec('ls -la')`,
      errors: [{ messageId: "preferShellExec", data: { method: "exec" } }],
    },
    {
      ...ts,
      code: `import { execSync } from 'child_process'\nexecSync(\`echo hi\`)`,
      errors: [{ messageId: "preferShellExec", data: { method: "execSync" } }],
    },
  ],
});
