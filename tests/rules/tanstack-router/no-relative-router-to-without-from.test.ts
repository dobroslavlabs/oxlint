import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noRelativeRouterToWithoutFrom } from "../../../src/rules/tanstack-router/no-relative-router-to-without-from";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const tsx = { filename: "file.tsx" as const };
const ts = { filename: "file.ts" as const };
const rr = `import { Link, useNavigate, Navigate, redirect, linkOptions } from '@tanstack/react-router'\n`;

tester.run(
  "no-relative-router-to-without-from",
  noRelativeRouterToWithoutFrom,
  {
    valid: [
      {
        name: "from literal + relative to",
        ...tsx,
        code: `${rr}const A = () => <Link from="/posts/$id" to="..">x</Link>`,
      },
      {
        name: "from Route.fullPath + dot",
        ...tsx,
        code: `${rr}const A = () => <Link from={Route.fullPath} to=".">x</Link>`,
      },
      {
        name: "absolute to needs no from",
        ...tsx,
        code: `${rr}const A = () => <Link to="/posts">x</Link>`,
      },
      {
        name: "useNavigate({ from }) binding satisfies navigate({ to: '..' })",
        ...ts,
        code: `${rr}const navigate = useNavigate({ from: "/posts" }); navigate({ to: ".." })`,
      },
      {
        name: "per-call from on navigate",
        ...ts,
        code: `${rr}navigate({ from: "/posts", to: ".." })`,
      },
      {
        name: "Route.useNavigate() bakes from",
        ...ts,
        code: `${rr}const navigate = Route.useNavigate(); navigate({ to: ".." })`,
      },
      {
        name: "routeApi.useNavigate()",
        ...ts,
        code: `${rr}const navigate = routeApi.useNavigate(); navigate({ to: "." })`,
      },
      {
        name: "no import — gate off",
        ...tsx,
        code: `const A = () => <Link to="..">x</Link>`,
      },
      {
        name: "dynamic relative to — owned by no-dynamic-router-to",
        ...tsx,
        code: `${rr}const A = ({ t }: { t: string }) => <Link to={t}>x</Link>`,
      },
      {
        name: "redirect absolute",
        ...ts,
        code: `${rr}redirect({ to: "/login" })`,
      },
      {
        name: "allow option",
        ...tsx,
        code: `${rr}const A = () => <Link to="..">x</Link>`,
        options: [{ allow: ["file.tsx"] }],
      },
      {
        name: "both from on hook and on call",
        ...ts,
        code: `${rr}const navigate = useNavigate({ from: "/a" }); navigate({ from: "/b", to: ".." })`,
      },
      {
        name: "renamed navigate helper is not a known nav callee (AST name gate)",
        ...ts,
        code: `${rr}const go = useNavigate(); go({ to: ".." })`,
      },
    ],
    invalid: [
      {
        name: "Link to=.. without from",
        ...tsx,
        code: `${rr}const A = () => <Link to="..">x</Link>`,
        errors: [{ messageId: "missingFrom" }],
      },
      {
        name: "Link to=. without from",
        ...tsx,
        code: `${rr}const A = () => <Link to=".">x</Link>`,
        errors: [{ messageId: "missingFrom" }],
      },
      {
        name: "non-slash-prefixed path is relative",
        ...tsx,
        code: `${rr}const A = () => <Navigate to="posts">x</Navigate>`,
        errors: [{ messageId: "missingFrom" }],
      },
      {
        name: "nested relative segment",
        ...tsx,
        code: `${rr}const A = () => <Link to="posts/$id">x</Link>`,
        errors: [{ messageId: "missingFrom" }],
      },
      {
        name: "empty string to is relative",
        ...tsx,
        code: `${rr}const A = () => <Link to="">x</Link>`,
        errors: [{ messageId: "missingFrom" }],
      },
      {
        name: "useNavigate() without from then relative navigate",
        ...ts,
        code: `${rr}const navigate = useNavigate(); navigate({ to: ".." })`,
        errors: [{ messageId: "missingFrom" }],
      },
      {
        name: "bare navigate relative",
        ...ts,
        code: `${rr}navigate({ to: ".." })`,
        errors: [{ messageId: "missingFrom" }],
      },
      {
        name: "useNavigate({ strict: false }) does not satisfy from",
        ...ts,
        code: `${rr}const navigate = useNavigate({ strict: false }); navigate({ to: ".." })`,
        errors: [{ messageId: "missingFrom" }],
      },
      {
        name: "redirect relative without from",
        ...ts,
        code: `${rr}redirect({ to: ".." })`,
        errors: [{ messageId: "missingFrom" }],
      },
      {
        name: "linkOptions relative without from",
        ...ts,
        code: `${rr}linkOptions({ to: "." })`,
        errors: [{ messageId: "missingFrom" }],
      },
      {
        name: "static template relative",
        ...tsx,
        code: `${rr}const A = () => <Link to={\`..\`}>x</Link>`,
        errors: [{ messageId: "missingFrom" }],
      },
      {
        name: "router.navigate relative",
        ...ts,
        code: `${rr}router.navigate({ to: ".." })`,
        errors: [{ messageId: "missingFrom" }],
      },
      {
        name: "multiple relative Links",
        ...tsx,
        code: `${rr}const A = () => (<><Link to=".."/><Link to="."/></>)`,
        errors: [{ messageId: "missingFrom" }, { messageId: "missingFrom" }],
      },
      {
        name: "linkOptions array relative entry",
        ...ts,
        code: `${rr}linkOptions([{ to: "/ok" }, { to: ".." }])`,
        errors: [{ messageId: "missingFrom" }],
      },
    ],
  }
);
