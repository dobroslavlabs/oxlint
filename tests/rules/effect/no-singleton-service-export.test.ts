import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noSingletonServiceExport } from "../../../src/rules/effect/no-singleton-service-export";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-singleton-service-export", noSingletonServiceExport, {
  valid: [
    {
      ...ts,
      code: `export class UserService extends Context.Service<UserService>()("UserService") {}`,
    },
    { ...ts, code: `const userService = new UserService()` },
    { ...ts, code: `export const userRepo = new UserRepo()` },
  ],
  invalid: [
    {
      ...ts,
      code: `export const userService = new UserService()`,
      errors: [{ messageId: "singleton", data: { name: "userService" } }],
    },
  ],
});
