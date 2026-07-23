import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { requireRouterHookFrom } from "../../../src/rules/tanstack-router/require-router-hook-from";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };
const rr = `import { useNavigate, useParams, useSearch, useLoaderData, useRouteContext } from '@tanstack/react-router'\n`;
const solid = `import { useNavigate, useParams, useSearch } from '@tanstack/solid-router'\n`;
const start = `import { useNavigate, useSearch } from '@tanstack/react-start'\n`;

tester.run("require-router-hook-from", requireRouterHookFrom, {
  valid: [
    {
      name: "useNavigate with from literal",
      ...ts,
      code: `${rr}const navigate = useNavigate({ from: "/posts" })`,
    },
    {
      name: "useSearch with Route.fullPath",
      ...ts,
      code: `${rr}const search = useSearch({ from: Route.fullPath })`,
    },
    {
      name: "strict false for shared components",
      ...ts,
      code: `${rr}const search = useSearch({ strict: false })`,
    },
    {
      name: "Route.useParams member call",
      ...ts,
      code: `${rr}const params = Route.useParams()`,
    },
    {
      name: "routeApi.useLoaderData member call",
      ...ts,
      code: `${rr}const data = routeApi.useLoaderData()`,
    },
    {
      name: "getRouteApi(...).useSearch()",
      ...ts,
      code: `${rr}const api = getRouteApi("/posts"); const search = api.useSearch()`,
    },
    {
      name: "no import — gate off",
      ...ts,
      code: `const search = useSearch()`,
    },
    {
      name: "from + other options",
      ...ts,
      code: `${rr}const search = useSearch({ from: "/posts", select: (s) => s.page })`,
    },
    {
      name: "strict false + select",
      ...ts,
      code: `${rr}const page = useSearch({ strict: false, select: (s) => s.page })`,
    },
    {
      name: "allow option",
      ...ts,
      code: `${rr}const navigate = useNavigate()`,
      options: [{ allow: ["file.ts"] }],
    },
    {
      name: "test file skipped",
      filename: "hooks.test.ts",
      code: `${rr}const navigate = useNavigate()`,
    },
    {
      name: "solid-router with from",
      ...ts,
      code: `${solid}const navigate = useNavigate({ from: "/" })`,
    },
    {
      name: "react-start with strict false",
      ...ts,
      code: `${start}const search = useSearch({ strict: false })`,
    },
  ],
  invalid: [
    {
      name: "bare useNavigate",
      ...ts,
      code: `${rr}const navigate = useNavigate()`,
      errors: [{ messageId: "missingFrom" }],
    },
    {
      name: "bare useParams",
      ...ts,
      code: `${rr}const params = useParams()`,
      errors: [{ messageId: "missingFrom" }],
    },
    {
      name: "empty options object",
      ...ts,
      code: `${rr}const search = useSearch({})`,
      errors: [{ messageId: "missingFrom" }],
    },
    {
      name: "bare useLoaderData",
      ...ts,
      code: `${rr}const data = useLoaderData()`,
      errors: [{ messageId: "missingFrom" }],
    },
    {
      name: "bare useRouteContext",
      ...ts,
      code: `${rr}const ctx = useRouteContext()`,
      errors: [{ messageId: "missingFrom" }],
    },
    {
      name: "strict: true does not count",
      ...ts,
      code: `${rr}const search = useSearch({ strict: true })`,
      errors: [{ messageId: "missingFrom" }],
    },
    {
      name: "select without from or strict false",
      ...ts,
      code: `${rr}const page = useSearch({ select: (s) => s.page })`,
      errors: [{ messageId: "missingFrom" }],
    },
    {
      name: "structuralSharing only",
      ...ts,
      code: `${rr}const search = useSearch({ structuralSharing: true })`,
      errors: [{ messageId: "missingFrom" }],
    },
    {
      name: "solid-router bare",
      ...ts,
      code: `${solid}const params = useParams()`,
      errors: [{ messageId: "missingFrom" }],
    },
    {
      name: "react-start bare",
      ...ts,
      code: `${start}const navigate = useNavigate()`,
      errors: [{ messageId: "missingFrom" }],
    },
    {
      name: "multiple bare hooks",
      ...ts,
      code: `${rr}const a = useParams(); const b = useSearch(); const c = useNavigate()`,
      errors: [
        { messageId: "missingFrom" },
        { messageId: "missingFrom" },
        { messageId: "missingFrom" },
      ],
    },
    {
      name: "strict false as identifier not literal false",
      ...ts,
      code: `${rr}const loose = false; const search = useSearch({ strict: loose })`,
      errors: [{ messageId: "missingFrom" }],
    },
  ],
});
