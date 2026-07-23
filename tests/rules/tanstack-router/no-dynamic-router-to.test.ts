import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noDynamicRouterTo } from "../../../src/rules/tanstack-router/no-dynamic-router-to";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const tsx = { filename: "file.tsx" as const };
const ts = { filename: "file.ts" as const };
const rr = `import { Link, Navigate, useNavigate, redirect, linkOptions } from '@tanstack/react-router'\n`;
const solid = `import { Link, redirect, linkOptions } from '@tanstack/solid-router'\n`;
const start = `import { Link, redirect } from '@tanstack/react-start'\n`;

tester.run("no-dynamic-router-to", noDynamicRouterTo, {
  valid: [
    {
      name: "literal to + params",
      ...tsx,
      code: `${rr}const A = () => <Link to="/posts/$postId" params={{ postId: "1" }}>x</Link>`,
    },
    {
      name: "static template to (no expressions)",
      ...tsx,
      code: `${rr}const A = () => <Link to={\`/posts/$postId\`} params={{ postId: "1" }}>x</Link>`,
    },
    {
      name: "Navigate literal",
      ...tsx,
      code: `${rr}const A = () => <Navigate to="/home" />`,
    },
    {
      name: "navigate with literal to",
      ...ts,
      code: `${rr}const navigate = useNavigate({ from: "/posts" }); navigate({ to: "/posts/$postId", params: { postId: "1" } })`,
    },
    {
      name: "redirect literal",
      ...ts,
      code: `${rr}redirect({ to: "/login" })`,
    },
    {
      name: "linkOptions then pass-through identifier (escape hatch)",
      ...ts,
      code: `${rr}const opts = linkOptions({ to: "/dashboard" }); navigate(opts)`,
    },
    {
      name: "Link spread linkOptions",
      ...tsx,
      code: `${rr}const opts = linkOptions({ to: "/dashboard" }); const A = () => <Link {...opts}>x</Link>`,
    },
    {
      name: "search-only navigate (no to key)",
      ...ts,
      code: `${rr}navigate({ search: (prev) => prev })`,
    },
    {
      name: "no tanstack import — gate off",
      ...ts,
      code: `const path = "/x"; navigate({ to: path })`,
    },
    {
      name: "allow path option",
      ...tsx,
      code: `${rr}const A = ({ p }: { p: string }) => <Link to={p}>x</Link>`,
      options: [{ allow: ["file.tsx"] }],
    },
    {
      name: "solid-router literal",
      ...tsx,
      code: `${solid}const A = () => <Link to="/posts">x</Link>`,
    },
    {
      name: "react-start literal",
      ...tsx,
      code: `${start}const A = () => <Link to="/posts">x</Link>`,
    },
    {
      name: "buildLocation / preloadRoute literals",
      ...ts,
      code: `${rr}router.buildLocation({ to: "/posts" }); router.preloadRoute({ to: "/posts/$id", params: { id: "1" } })`,
    },
    {
      name: "linkOptions array all literals",
      ...ts,
      code: `${rr}linkOptions([{ to: "/a" }, { to: "/b/$id", params: { id: "1" } }])`,
    },
    {
      name: "to with satisfies still static after unwrap",
      ...tsx,
      code: `${rr}const A = () => <Link to={"/posts" satisfies string}>x</Link>`,
    },
    {
      name: "empty string to is still a static literal",
      ...tsx,
      code: `${rr}const A = () => <Link to="">x</Link>`,
    },
    {
      name: "relative literal to (other rule owns from)",
      ...tsx,
      code: `${rr}const A = () => <Link from="/posts" to="..">x</Link>`,
    },
    {
      name: "options object with spread then literal to",
      ...ts,
      code: `${rr}const base = { search: {} }; navigate({ ...base, to: "/posts" })`,
    },
    {
      name: "test filename skipped",
      filename: "nav.test.tsx",
      code: `${rr}const A = ({ p }: { p: string }) => <Link to={p}>x</Link>`,
    },
    {
      name: "allow substring path",
      filename: "src/legacy/nav.tsx",
      code: `${rr}const A = ({ p }: { p: string }) => <Link to={p}>x</Link>`,
      options: [{ allow: ["/legacy/"] }],
    },
  ],
  invalid: [
    {
      name: "interpolated template on Link",
      ...tsx,
      code: `${rr}const A = ({ id }: { id: string }) => <Link to={\`/posts/\${id}\`}>x</Link>`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "identifier to on Link",
      ...tsx,
      code: `${rr}const A = ({ path }: { path: string }) => <Link to={path}>x</Link>`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "const identifier to on navigate",
      ...ts,
      code: `${rr}const path = "/posts"; navigate({ to: path })`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "string concatenation",
      ...ts,
      code: `${rr}const id = "1"; navigate({ to: "/posts/" + id })`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "redirect interpolated template",
      ...ts,
      code: `${rr}redirect({ to: \`/login/\${x}\` })`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "linkOptions identifier to",
      ...ts,
      code: `${rr}linkOptions({ to: somePath })`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "router.navigate identifier",
      ...ts,
      code: `${rr}router.navigate({ to: path })`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "linkOptions array mixed — only bad entry",
      ...ts,
      code: `${rr}linkOptions([{ to: "/ok" }, { to: path }])`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "Navigate with identifier",
      ...tsx,
      code: `${rr}const A = ({ t }: { t: string }) => <Navigate to={t} />`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "ternary to",
      ...tsx,
      code: `${rr}const A = ({ a }: { a: boolean }) => <Link to={a ? "/a" : "/b"}>x</Link>`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "member expression to",
      ...tsx,
      code: `${rr}const routes = { home: "/home" }; const A = () => <Link to={routes.home}>x</Link>`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "call expression to",
      ...tsx,
      code: `${rr}const A = () => <Link to={getPath()}>x</Link>`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "buildLocation dynamic",
      ...ts,
      code: `${rr}router.buildLocation({ to: path })`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "preloadRoute dynamic",
      ...ts,
      code: `${rr}router.preloadRoute({ to: \`/x/\${id}\` })`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "solid-router interpolated",
      ...tsx,
      code: `${solid}const A = ({ id }: { id: string }) => <Link to={\`/p/\${id}\`}>x</Link>`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "react-start identifier",
      ...tsx,
      code: `${start}const A = ({ p }: { p: string }) => <Link to={p}>x</Link>`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "multiple dynamic tos in one file",
      ...tsx,
      code: `${rr}const A = ({ a, b }: { a: string; b: string }) => (<><Link to={a}/><Navigate to={b}/></>)`,
      errors: [{ messageId: "dynamicTo" }, { messageId: "dynamicTo" }],
    },
    {
      name: "spread then dynamic to still flagged",
      ...ts,
      code: `${rr}navigate({ ...base, to: path })`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "to asserted as string (still dynamic)",
      ...ts,
      code: `${rr}navigate({ to: path as string })`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "template with expression amid static parts",
      ...tsx,
      code: `${rr}const A = ({ id }: { id: string }) => <Link to={\`/posts/\${id}/edit\`}>x</Link>`,
      errors: [{ messageId: "dynamicTo" }],
    },
    {
      name: "linkOptions array two dynamics",
      ...ts,
      code: `${rr}linkOptions([{ to: a }, { to: b }])`,
      errors: [{ messageId: "dynamicTo" }, { messageId: "dynamicTo" }],
    },
    {
      name: "nullish coalescing to",
      ...tsx,
      code: `${rr}const A = ({ p }: { p?: string }) => <Link to={p ?? "/fallback"}>x</Link>`,
      errors: [{ messageId: "dynamicTo" }],
    },
  ],
});
