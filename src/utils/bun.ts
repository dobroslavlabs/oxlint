import type { ESTree } from "@oxlint/plugins";

import {
  getCallName,
  getStaticPropertyName,
  isFunctionLike,
  unwrapExpression,
} from "./ast";

/** Normalize `node:fs` / `fs/promises` → bare module family. */
export const normalizeNodeBuiltin = (source: string): string => {
  if (source.startsWith("node:")) {
    return source.slice("node:".length);
  }
  return source;
};

export const isFsModule = (source: string): boolean => {
  const normalized = normalizeNodeBuiltin(source);
  return normalized === "fs" || normalized === "fs/promises";
};

export const isChildProcessModule = (source: string): boolean =>
  normalizeNodeBuiltin(source) === "child_process";

/** File-content read APIs replaced by `Bun.file`. */
export const FS_READ_METHODS = new Set(["readFile", "readFileSync"]);

/** File-content write APIs replaced by `Bun.write` (not append / dirs). */
export const FS_WRITE_METHODS = new Set(["writeFile", "writeFileSync"]);

/** child_process APIs replaced by `Bun.spawn` / `Bun.spawnSync`. */
export const CHILD_PROCESS_METHODS = new Set([
  "spawn",
  "spawnSync",
  "execFile",
  "execFileSync",
  "fork",
]);

/** Shell-oriented child_process APIs → prefer Bun `$` shell. */
export const CHILD_PROCESS_SHELL_METHODS = new Set(["exec", "execSync"]);

export const DEFAULT_SQLITE_PACKAGES = [
  "better-sqlite3",
  "sqlite3",
  "node:sqlite",
] as const;

export const DEFAULT_SHELL_PACKAGES = ["execa"] as const;

export interface ImportedBinding {
  /** Normalized module id (`fs`, `child_process`, `better-sqlite3`, …). */
  module: string;
  /** Local binding name. */
  name: string;
  /** Imported export name (`default`, `readFile`, `Database`, `*`). */
  imported: string;
}

interface ResolvedNamespacedCall {
  method: string;
  module: string;
}

interface NamespacedCallOptions {
  modules: (module: string) => boolean;
  methods: ReadonlySet<string>;
}

/** Collect local bindings from ImportDeclarations. */
export const collectImportBindings = (
  program: ESTree.Program
): ImportedBinding[] => {
  const bindings: ImportedBinding[] = [];

  for (const statement of program.body) {
    if (statement.type !== "ImportDeclaration") {
      continue;
    }
    const source = statement.source.value;
    if (typeof source !== "string") {
      continue;
    }
    // Keep `bun:*` / package names intact; only strip `node:` for builtins.
    const module = source.startsWith("bun:")
      ? source
      : normalizeNodeBuiltin(source);

    for (const specifier of statement.specifiers) {
      if (specifier.type === "ImportDefaultSpecifier") {
        bindings.push({
          imported: "default",
          module,
          name: specifier.local.name,
        });
        continue;
      }
      if (specifier.type === "ImportNamespaceSpecifier") {
        bindings.push({
          imported: "*",
          module,
          name: specifier.local.name,
        });
        continue;
      }
      if (specifier.type === "ImportSpecifier") {
        let imported: string | null = null;
        if (specifier.imported.type === "Identifier") {
          imported = specifier.imported.name;
        } else {
          const { value } = specifier.imported as { value?: unknown };
          imported = typeof value === "string" ? value : null;
        }
        if (!imported) {
          continue;
        }
        bindings.push({
          imported,
          module,
          name: specifier.local.name,
        });
      }
    }
  }

  return bindings;
};

export const bindingByLocalName = (
  bindings: readonly ImportedBinding[],
  localName: string
): ImportedBinding | null =>
  bindings.find((binding) => binding.name === localName) ?? null;

/** `require("fs")` / `require("node:fs")` → normalized module id. */
export const getRequireModuleId = (
  node: ESTree.CallExpression
): string | null => {
  const callee = unwrapExpression(node.callee);
  if (callee?.type !== "Identifier" || callee.name !== "require") {
    return null;
  }
  const [first] = node.arguments;
  if (!first || first.type !== "Literal" || typeof first.value !== "string") {
    return null;
  }
  const source = first.value;
  return source.startsWith("bun:") ? source : normalizeNodeBuiltin(source);
};

/** Resolve a namespaced call from an import binding. */
const resolveFromBinding = (
  binding: ImportedBinding | null,
  method: string,
  options: NamespacedCallOptions,
  mode: "imported" | "namespace" | "promises"
): ResolvedNamespacedCall | null => {
  if (!binding || !options.modules(binding.module)) {
    return null;
  }
  if (mode === "imported" && options.methods.has(binding.imported)) {
    return { method: binding.imported, module: binding.module };
  }
  if (
    mode === "namespace" &&
    (binding.imported === "*" ||
      binding.imported === "default" ||
      binding.imported === "promises" ||
      binding.module === "fs/promises")
  ) {
    return { method, module: binding.module };
  }
  if (
    mode === "promises" &&
    (binding.imported === "*" ||
      binding.imported === "default" ||
      binding.module === "fs")
  ) {
    return { method, module: binding.module };
  }
  return null;
};

/** Resolve `require("mod").method(...)` against module options. */
const resolveRequireMemberCall = (
  object: ESTree.CallExpression,
  method: string,
  options: NamespacedCallOptions
): ResolvedNamespacedCall | null => {
  const moduleId = getRequireModuleId(object);
  if (moduleId && options.modules(moduleId)) {
    return { method, module: moduleId };
  }
  return null;
};

/** Resolve a bare imported identifier callee. */
const resolveIdentifierCallee = (
  callee: ESTree.Node & { type: "Identifier"; name: string },
  bindings: readonly ImportedBinding[],
  options: NamespacedCallOptions
): ResolvedNamespacedCall | null =>
  resolveFromBinding(
    bindingByLocalName(bindings, callee.name),
    callee.name,
    options,
    "imported"
  );

/** Resolve `obj.method(...)` member-expression callees. */
const resolveMemberCallee = (
  callee: ESTree.MemberExpression,
  bindings: readonly ImportedBinding[],
  options: NamespacedCallOptions
): ResolvedNamespacedCall | null => {
  const method = getStaticPropertyName(callee.property);
  if (!method || !options.methods.has(method)) {
    return null;
  }

  const object = unwrapExpression(callee.object as ESTree.Expression);
  if (!object) {
    return null;
  }

  if (object.type === "CallExpression") {
    return resolveRequireMemberCall(object, method, options);
  }

  if (object.type === "MemberExpression") {
    const middle = getStaticPropertyName(object.property);
    const root = unwrapExpression(object.object as ESTree.Expression);
    if (middle !== "promises" || !root) {
      return null;
    }
    if (root.type === "CallExpression") {
      return resolveRequireMemberCall(root, method, options);
    }
    if (root.type === "Identifier") {
      return resolveFromBinding(
        bindingByLocalName(bindings, root.name),
        method,
        options,
        "promises"
      );
    }
    return null;
  }

  if (object.type === "Identifier") {
    return resolveFromBinding(
      bindingByLocalName(bindings, object.name),
      method,
      options,
      "namespace"
    );
  }

  return null;
};

/**
 * Resolve `fs.readFile` / `readFile` / `require("fs").readFile` /
 * `fs.promises.readFile` style calls against import bindings.
 */
export const resolveNamespacedCall = (
  node: ESTree.CallExpression,
  bindings: readonly ImportedBinding[],
  options: NamespacedCallOptions
): ResolvedNamespacedCall | null => {
  const callee = unwrapExpression(node.callee);
  if (!callee) {
    return null;
  }

  if (callee.type === "Identifier") {
    return resolveIdentifierCallee(callee, bindings, options);
  }

  if (callee.type === "MemberExpression") {
    return resolveMemberCallee(callee, bindings, options);
  }

  return null;
};

/** `http.createServer` / `createServer` from http/https/http2. */
export const isHttpCreateServerCall = (
  node: ESTree.CallExpression,
  bindings: readonly ImportedBinding[]
): boolean => {
  const resolved = resolveNamespacedCall(node, bindings, {
    methods: new Set(["createServer", "createSecureServer"]),
    modules: (module) =>
      module === "http" || module === "https" || module === "http2",
  });
  return resolved !== null;
};

/** True when `new Database(...)` options object includes `strict: true`. */
export const databaseOptionsHasStrictTrue = (
  node: ESTree.NewExpression
): boolean => {
  const [, optionsArg] = node.arguments;
  if (!optionsArg) {
    return false;
  }
  // `new Database(path, ...opts)` — unknown; don't nag.
  if (optionsArg.type === "SpreadElement") {
    return true;
  }
  const expression = unwrapExpression(optionsArg as ESTree.Expression);
  if (expression?.type !== "ObjectExpression") {
    // Numeric flag form — not strict mode.
    return false;
  }
  for (const property of expression.properties) {
    if (property.type === "SpreadElement") {
      // Unknown spread — conservatively treat as configured.
      return true;
    }
    if (getStaticPropertyName(property.key) !== "strict") {
      continue;
    }
    const value = unwrapExpression(property.value as ESTree.Expression);
    if (value?.type === "Literal" && value.value === true) {
      return true;
    }
  }
  return false;
};

/** `new X(...)` where X is a `Database` binding from `bun:sqlite`. */
export const isBunSqliteDatabaseNew = (
  node: ESTree.NewExpression,
  bindings: readonly ImportedBinding[]
): boolean => {
  const callee = unwrapExpression(node.callee as ESTree.Expression);
  if (callee?.type !== "Identifier") {
    return false;
  }
  const binding = bindingByLocalName(bindings, callee.name);
  return (
    binding?.module === "bun:sqlite" &&
    (binding.imported === "Database" || binding.imported === "default")
  );
};

/** True when node is nested inside an `async` function. */
export const isInsideAsyncFunction = (node: ESTree.Node): boolean => {
  let current: ESTree.Node | null | undefined = node.parent;
  while (current) {
    if (isFunctionLike(current) && current.async) {
      return true;
    }
    current = current.parent;
  }
  return false;
};

/**
 * `Bun.sleepSync(...)` or imported `sleepSync(...)` from `bun`.
 */
export const isBunSleepSyncCall = (
  node: ESTree.CallExpression,
  bindings: readonly ImportedBinding[] = []
): boolean => {
  const name = getCallName(node);
  if (name === "Bun.sleepSync") {
    return true;
  }
  if (name === "sleepSync") {
    const callee = unwrapExpression(node.callee);
    if (callee?.type !== "Identifier") {
      return false;
    }
    const binding = bindingByLocalName(bindings, callee.name);
    return binding?.module === "bun" && binding.imported === "sleepSync";
  }
  return false;
};

/**
 * `res.end(JSON.stringify(...))` / `res.send(JSON.stringify(...))`.
 * Intentionally excludes `.write` — too many stream/FileSink FPs.
 */
export const isJsonStringifyResponseCall = (
  node: ESTree.CallExpression
): boolean => {
  const callee = unwrapExpression(node.callee);
  if (callee?.type !== "MemberExpression") {
    return false;
  }
  const method = getStaticPropertyName(callee.property);
  if (method !== "end" && method !== "send") {
    return false;
  }
  const [first] = node.arguments;
  if (!first || first.type === "SpreadElement") {
    return false;
  }
  const argument = unwrapExpression(first as ESTree.Expression);
  if (argument?.type !== "CallExpression") {
    return false;
  }
  return getCallName(argument) === "JSON.stringify";
};

/**
 * `new Response(JSON.stringify(x), …)` → prefer `Response.json(x)`.
 */
export const isResponseJsonStringify = (
  node: ESTree.NewExpression
): boolean => {
  const callee = unwrapExpression(node.callee as ESTree.Expression);
  if (callee?.type !== "Identifier" || callee.name !== "Response") {
    return false;
  }
  const [first] = node.arguments;
  if (!first || first.type === "SpreadElement") {
    return false;
  }
  const argument = unwrapExpression(first as ESTree.Expression);
  if (argument?.type !== "CallExpression") {
    return false;
  }
  return getCallName(argument) === "JSON.stringify";
};

/** True when an Identifier is declared as a binding name. */
const isIdentifierBindingDefinition = (
  node: ESTree.Node & { type: "Identifier" },
  parent: ESTree.Node
): boolean =>
  (parent.type === "VariableDeclarator" && parent.id === node) ||
  (parent.type === "FunctionDeclaration" && parent.id === node);

/** True when an Identifier is a function or catch parameter. */
const isIdentifierParameterDefinition = (
  node: ESTree.Node & { type: "Identifier" },
  parent: ESTree.Node
): boolean =>
  ((parent.type === "FunctionDeclaration" ||
    parent.type === "FunctionExpression" ||
    parent.type === "ArrowFunctionExpression") &&
    parent.params.includes(node)) ||
  (parent.type === "AssignmentPattern" && parent.left === node) ||
  (parent.type === "CatchClause" && parent.param === node);

/** True when an Identifier appears in a destructuring pattern. */
const isIdentifierPatternDefinition = (
  node: ESTree.Node & { type: "Identifier" },
  parent: ESTree.Node
): boolean =>
  (parent.type === "RestElement" && parent.argument === node) ||
  (parent.type === "ArrayPattern" &&
    parent.elements.some((element) => element === node)) ||
  (parent.type === "Property" &&
    parent.value === node &&
    parent.parent.type === "ObjectPattern");

/** True when an Identifier is a non-shorthand object key or member property. */
const isIdentifierPropertyDefinition = (
  node: ESTree.Node & { type: "Identifier" },
  parent: ESTree.Node
): boolean =>
  (parent.type === "Property" &&
    parent.key === node &&
    !parent.computed &&
    !parent.shorthand) ||
  (parent.type === "Property" &&
    parent.shorthand &&
    parent.key === node &&
    parent.value !== node) ||
  (parent.type === "MemberExpression" &&
    parent.property === node &&
    !parent.computed);

/** True when the parent is an import specifier binding site. */
const isIdentifierImportDefinition = (parent: ESTree.Node): boolean =>
  parent.type === "ImportSpecifier" ||
  parent.type === "ImportDefaultSpecifier" ||
  parent.type === "ImportNamespaceSpecifier";

/**
 * True when an Identifier is a binding/definition site (not a value reference).
 */
export const isIdentifierDefinition = (node: ESTree.Node): boolean => {
  if (node.type !== "Identifier") {
    return false;
  }
  const { parent } = node;

  if (isIdentifierBindingDefinition(node, parent)) {
    return true;
  }
  if (isIdentifierParameterDefinition(node, parent)) {
    return true;
  }
  if (isIdentifierPatternDefinition(node, parent)) {
    return true;
  }
  if (isIdentifierPropertyDefinition(node, parent)) {
    return true;
  }
  if (isIdentifierImportDefinition(parent)) {
    return true;
  }
  return false;
};
