import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noImperativeLocationNavigation } from "../../../src/rules/tanstack-router/no-imperative-location-navigation";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };
const rr = `import { useNavigate, Link } from '@tanstack/react-router'\n`;
const solid = `import { useNavigate } from '@tanstack/solid-router'\n`;
const start = `import { redirect } from '@tanstack/react-start'\n`;

tester.run(
  "no-imperative-location-navigation",
  noImperativeLocationNavigation,
  {
    valid: [
      {
        name: "typed navigate",
        ...ts,
        code: `${rr}const navigate = useNavigate({ from: "/" }); navigate({ to: "/posts" })`,
      },
      {
        name: "read location.href",
        ...ts,
        code: `${rr}const href = location.href`,
      },
      {
        name: "read window.location.pathname",
        ...ts,
        code: `${rr}const path = window.location.pathname`,
      },
      {
        name: "no import — gate off",
        ...ts,
        code: `window.location.href = "/posts"`,
      },
      {
        name: "unrelated .location assign",
        ...ts,
        code: `${rr}obj.location = "/x"`,
      },
      {
        name: "history.length read",
        ...ts,
        code: `${rr}const n = history.length`,
      },
      {
        name: "allow option",
        ...ts,
        code: `${rr}window.location.href = "/posts"`,
        options: [{ allow: ["file.ts"] }],
      },
      {
        name: "test file skipped",
        filename: "redirect.test.ts",
        code: `${rr}location.assign("/x")`,
      },
      {
        name: "custom history.push helper name on non-history object",
        ...ts,
        code: `${rr}stack.push("/x")`,
      },
    ],
    invalid: [
      {
        name: "window.location.href assign",
        ...ts,
        code: `${rr}window.location.href = "/posts"`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "location.href assign",
        ...ts,
        code: `${rr}location.href = "/posts"`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "window.location assign",
        ...ts,
        code: `${rr}window.location = "/posts" as never`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "globalThis.location.href",
        ...ts,
        code: `${rr}globalThis.location.href = "/posts"`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "globalThis.location assign",
        ...ts,
        code: `${rr}globalThis.location = "/x" as never`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "location.assign",
        ...ts,
        code: `${rr}location.assign("/posts")`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "window.location.replace",
        ...ts,
        code: `${rr}window.location.replace("/posts")`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "location.reload",
        ...ts,
        code: `${rr}location.reload()`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "document.location.href",
        ...ts,
        code: `${rr}document.location.href = "/posts"`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "history.pushState",
        ...ts,
        code: `${rr}history.pushState({}, "", "/posts")`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "history.replaceState",
        ...ts,
        code: `${rr}history.replaceState({}, "", "/posts")`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "window.history.pushState",
        ...ts,
        code: `${rr}window.history.pushState({}, "", "/posts")`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "router.history.push",
        ...ts,
        code: `${rr}router.history.push("/posts")`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "router.history.replace",
        ...ts,
        code: `${rr}router.history.replace("/posts")`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "solid-router gate",
        ...ts,
        code: `${solid}location.assign("/x")`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "react-start gate",
        ...ts,
        code: `${start}window.location.href = "/x"`,
        errors: [{ messageId: "imperative" }],
      },
      {
        name: "multiple violations",
        ...ts,
        code: `${rr}location.assign("/a"); history.pushState({}, "", "/b")`,
        errors: [{ messageId: "imperative" }, { messageId: "imperative" }],
      },
      {
        name: "optional chain location.assign",
        ...ts,
        code: `${rr}window.location?.assign("/posts")`,
        errors: [{ messageId: "imperative" }],
      },
    ],
  }
);
