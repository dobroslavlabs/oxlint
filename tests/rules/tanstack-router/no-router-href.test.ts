import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noRouterHref } from "../../../src/rules/tanstack-router/no-router-href";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const tsx = { filename: "file.tsx" as const };
const ts = { filename: "file.ts" as const };
const rr = `import { Link, Navigate, redirect, linkOptions, navigate } from '@tanstack/react-router'\n`;
const solid = `import { Link } from '@tanstack/solid-router'\n`;
const start = `import { Link } from '@tanstack/solid-start'\n`;

tester.run("no-router-href", noRouterHref, {
  valid: [
    {
      name: "typed to instead of href",
      ...tsx,
      code: `${rr}const A = () => <Link to="/posts">x</Link>`,
    },
    {
      name: "https external",
      ...tsx,
      code: `${rr}const A = () => <Link href="https://example.com">x</Link>`,
    },
    {
      name: "http external",
      ...tsx,
      code: `${rr}const A = () => <Link href="http://example.com">x</Link>`,
    },
    {
      name: "mailto",
      ...tsx,
      code: `${rr}const A = () => <Link href="mailto:a@b.com">x</Link>`,
    },
    {
      name: "tel",
      ...tsx,
      code: `${rr}const A = () => <Link href="tel:+123">x</Link>`,
    },
    {
      name: "protocol-relative //",
      ...tsx,
      code: `${rr}const A = () => <Link href="//cdn.example.com/x">x</Link>`,
    },
    {
      name: "static template https",
      ...tsx,
      code: `${rr}const A = () => <Link href={\`https://example.com/x\`}>x</Link>`,
    },
    {
      name: "navigate external href",
      ...ts,
      code: `${rr}navigate({ href: "https://example.com" })`,
    },
    {
      name: "redirect external href",
      ...ts,
      code: `${rr}redirect({ href: "https://example.com" })`,
    },
    {
      name: "no import — gate off",
      ...tsx,
      code: `const A = () => <Link href="/posts">x</Link>`,
    },
    {
      name: "allow option",
      ...tsx,
      code: `${rr}const A = () => <Link href="/posts">x</Link>`,
      options: [{ allow: ["file.tsx"] }],
    },
    {
      name: "test file skipped",
      filename: "links.spec.tsx",
      code: `${rr}const A = () => <Link href="/posts">x</Link>`,
    },
  ],
  invalid: [
    {
      name: "absolute path href on Link",
      ...tsx,
      code: `${rr}const A = () => <Link href="/posts">x</Link>`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "identifier href",
      ...tsx,
      code: `${rr}const A = ({ h }: { h: string }) => <Link href={h}>x</Link>`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "navigate internal href",
      ...ts,
      code: `${rr}navigate({ href: "/posts" })`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "navigate variable href",
      ...ts,
      code: `${rr}navigate({ href: path })`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "Navigate component href",
      ...tsx,
      code: `${rr}const A = () => <Navigate href="/home" />`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "redirect internal href",
      ...ts,
      code: `${rr}redirect({ href: "/login" })`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "linkOptions internal href",
      ...ts,
      code: `${rr}linkOptions({ href: "/dashboard" })`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "relative path href",
      ...tsx,
      code: `${rr}const A = () => <Link href="posts">x</Link>`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "hash-only href",
      ...tsx,
      code: `${rr}const A = () => <Link href="#section">x</Link>`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "query-looking href without protocol",
      ...tsx,
      code: `${rr}const A = () => <Link href="?q=1">x</Link>`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "interpolated https still dynamic → banned",
      ...tsx,
      code: `${rr}const A = ({ host }: { host: string }) => <Link href={\`https://\${host}\`}>x</Link>`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "https via identifier",
      ...tsx,
      code: `${rr}const url = "https://example.com"; const A = () => <Link href={url}>x</Link>`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "solid-router internal href",
      ...tsx,
      code: `${solid}const A = () => <Link href="/x">x</Link>`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "solid-start internal href",
      ...tsx,
      code: `${start}const A = () => <Link href="/x">x</Link>`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "router.navigate href",
      ...ts,
      code: `${rr}router.navigate({ href: "/posts" })`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "ftp is not allowed external",
      ...tsx,
      code: `${rr}const A = () => <Link href="ftp://files.example.com">x</Link>`,
      errors: [{ messageId: "routerHref" }],
    },
    {
      name: "data: URL banned (not an allowed external scheme)",
      ...tsx,
      code: `${rr}const A = () => <Link href="data:text/plain,hi">x</Link>`,
      errors: [{ messageId: "routerHref" }],
    },
  ],
});
