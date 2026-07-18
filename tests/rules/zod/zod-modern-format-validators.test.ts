import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { zodModernFormatValidators } from "../../../src/rules/zod/zod-modern-format-validators";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("zod-modern-format-validators", zodModernFormatValidators, {
  valid: [
    { code: `const s = z.email();` },
    { code: `const s = z.string().min(1);` },
    { code: `const s = other.string().email();` },
    {
      code: `const s = z.string().email();`,
      filename: "schema.test.ts",
    },
  ],
  invalid: [
    {
      code: `const s = z.string().email();`,
      errors: [{ messageId: "preferTopLevel", data: { method: "email" } }],
    },
    {
      code: `const s = z.string().url();`,
      errors: [{ messageId: "preferTopLevel", data: { method: "url" } }],
    },
    {
      code: `const s = z.string().uuid();`,
      errors: [{ messageId: "preferTopLevel", data: { method: "uuid" } }],
    },
  ],
});
