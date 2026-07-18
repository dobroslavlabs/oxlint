import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { componentFileNameMatch } from "../../../src/rules/react/component-file-name-match";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("component-file-name-match", componentFileNameMatch, {
  valid: [
    {
      code: `export function UserCard() { return null; }`,
      filename: "user-card.tsx",
    },
    {
      code: `export const UserCard = () => null;`,
      filename: "user-card.tsx",
    },
    {
      code: `export function UserCard() { return null; }\nexport function UserCardSkeleton() { return null; }`,
      filename: "user-card.tsx",
    },
    {
      code: `export function UserCard() { return null; }\nexport function UserCardProvider() { return null; }`,
      filename: "user-card.tsx",
    },
    {
      code: `export default function UserCard() { return null; }`,
      filename: "user-card.tsx",
    },
  ],
  invalid: [
    {
      code: `export function ProfileCard() { return null; }`,
      filename: "user-card.tsx",
      errors: [{ messageId: "mismatch", data: { expected: "UserCard" } }],
    },
  ],
});
