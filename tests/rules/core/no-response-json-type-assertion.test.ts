import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noResponseJsonTypeAssertion } from "../../../src/rules/core/no-response-json-type-assertion";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-response-json-type-assertion", noResponseJsonTypeAssertion, {
  valid: [
    { ...ts, code: `const data = await response.json();` },
    { ...ts, code: `const data = schema.parse(await response.json());` },
    { ...ts, code: `const data = (await response.text()) as string;` },
  ],
  invalid: [
    {
      ...ts,
      code: `const data = (await response.json()) as User;`,
      errors: [{ messageId: "asserted" }],
    },
    {
      ...ts,
      code: `const data = (await res.json()) as User;`,
      errors: [{ messageId: "asserted" }],
    },
  ],
});
