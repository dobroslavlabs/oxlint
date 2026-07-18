import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { zodSchemaNaming } from "../../../src/rules/zod/zod-schema-naming";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("zod-schema-naming", zodSchemaNaming, {
  valid: [
    { code: `export const UserSchema = z.object({ id: z.string() });` },
    { code: `const userSchema = z.object({ id: z.string() });` },
    { code: `export const count = 1;` },
    { code: `export const UserInput = UserSchema.pick({ id: true });` },
    {
      code: `export const Extended = UserSchema.extend({ name: z.string() });`,
    },
    { code: `export const makeUserSchema = () => z.object({});` },
  ],
  invalid: [
    {
      code: `export const userSchema = z.object({ id: z.string() });`,
      errors: [{ messageId: "naming" }],
    },
    {
      code: `export const user = z.object({}).strict();`,
      errors: [{ messageId: "naming" }],
    },
  ],
});
