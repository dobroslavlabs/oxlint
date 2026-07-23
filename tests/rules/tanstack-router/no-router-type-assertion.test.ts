import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noRouterTypeAssertion } from "../../../src/rules/tanstack-router/no-router-type-assertion";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const tsx = { filename: "file.tsx" as const };
const ts = { filename: "file.ts" as const };
const rr = `import { Link, useSearch, useParams, useNavigate, useLoaderData, useRouteContext, navigate, redirect } from '@tanstack/react-router'\n`;

tester.run("no-router-type-assertion", noRouterTypeAssertion, {
  valid: [
    {
      name: "clean Link",
      ...tsx,
      code: `${rr}const A = () => <Link to="/posts" from="/">x</Link>`,
    },
    {
      name: "clean useSearch with from",
      ...ts,
      code: `${rr}const search = useSearch({ from: "/posts" })`,
    },
    {
      name: "Route.useParams without cast",
      ...ts,
      code: `${rr}const params = Route.useParams()`,
    },
    {
      name: "no import — gate off",
      ...ts,
      code: `const search = useSearch() as { page: number }`,
    },
    {
      name: "satisfies on literal to is not a bypass cast",
      ...tsx,
      code: `${rr}const A = () => <Link to={"/posts" satisfies string}>x</Link>`,
    },
    {
      name: "non-router assertion elsewhere",
      ...ts,
      code: `${rr}const n = (x as number) + 1; navigate({ to: "/posts" })`,
    },
    {
      name: "allow option",
      ...ts,
      code: `${rr}const search = useSearch({ from: "/posts" }) as { page: number }`,
      options: [{ allow: ["file.ts"] }],
    },
  ],
  invalid: [
    {
      name: "to as any on Link",
      ...tsx,
      code: `${rr}const A = ({ p }: { p: string }) => <Link to={p as any}>x</Link>`,
      errors: [{ messageId: "assertedToFrom" }],
    },
    {
      name: "to as string on navigate",
      ...ts,
      code: `${rr}navigate({ to: path as string })`,
      errors: [{ messageId: "assertedToFrom" }],
    },
    {
      name: "from as any on Link",
      ...tsx,
      code: `${rr}const A = ({ f }: { f: string }) => <Link from={f as any} to="..">x</Link>`,
      errors: [{ messageId: "assertedToFrom" }],
    },
    {
      name: "from as string on navigate",
      ...ts,
      code: `${rr}navigate({ from: f as string, to: "/posts" })`,
      errors: [{ messageId: "assertedToFrom" }],
    },
    {
      name: "double assertion to",
      ...ts,
      code: `${rr}redirect({ to: path as unknown as string })`,
      errors: [{ messageId: "assertedToFrom" }],
    },
    {
      name: "non-null assertion on to",
      ...tsx,
      code: `${rr}const A = ({ p }: { p?: string }) => <Link to={p!}>x</Link>`,
      errors: [{ messageId: "assertedToFrom" }],
    },
    {
      name: "useSearch as cast",
      ...ts,
      code: `${rr}const search = useSearch({ from: "/posts" }) as { page: number }`,
      errors: [{ messageId: "assertedHook" }],
    },
    {
      name: "annotated useParams result",
      ...ts,
      code: `${rr}const params: { id: string } = useParams({ from: "/posts/$id" })`,
      errors: [{ messageId: "assertedHook" }],
    },
    {
      name: "generic type arg on useSearch",
      ...ts,
      code: `${rr}const data = useSearch<{ page: number }>({ from: "/posts" })`,
      errors: [{ messageId: "assertedHook" }],
    },
    {
      name: "useLoaderData as cast",
      ...ts,
      code: `${rr}const data = useLoaderData({ from: "/posts" }) as Post[]`,
      errors: [{ messageId: "assertedHook" }],
    },
    {
      name: "useNavigate as cast",
      ...ts,
      code: `${rr}const navigate = useNavigate({ from: "/" }) as any`,
      errors: [{ messageId: "assertedHook" }],
    },
    {
      name: "useRouteContext annotated",
      ...ts,
      code: `${rr}const ctx: AppContext = useRouteContext({ from: "/" })`,
      errors: [{ messageId: "assertedHook" }],
    },
    {
      name: "Route.useSearch() as cast still flagged",
      ...ts,
      code: `${rr}const search = Route.useSearch() as { page: number }`,
      errors: [{ messageId: "assertedHook" }],
    },
    {
      name: "generic on useParams",
      ...ts,
      code: `${rr}const p = useParams<{ id: string }>({ from: "/posts/$id" })`,
      errors: [{ messageId: "assertedHook" }],
    },
    {
      name: "non-null on hook result",
      ...ts,
      code: `${rr}const search = useSearch({ from: "/posts" })!`,
      errors: [{ messageId: "assertedHook" }],
    },
    {
      name: "both to and from asserted",
      ...tsx,
      code: `${rr}const A = ({ t, f }: { t: string; f: string }) => <Link to={t as any} from={f as any}>x</Link>`,
      errors: [
        { messageId: "assertedToFrom" },
        { messageId: "assertedToFrom" },
      ],
    },
    {
      name: "linkOptions to asserted",
      ...ts,
      code: `${rr}linkOptions({ to: path as "/posts" })`,
      errors: [{ messageId: "assertedToFrom" }],
    },
  ],
});
