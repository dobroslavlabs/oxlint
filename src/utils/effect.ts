import type { ESTree } from "@oxlint/plugins";

import {
  getCallName,
  getStaticPropertyName,
  isFunctionLike,
  unwrapExpression,
} from "./ast";

/** Effect / runtime runner methods that execute an Effect. */
export const EFFECT_RUNNER_METHODS = new Set([
  "runPromise",
  "runPromiseExit",
  "runPromiseWith",
  "runSync",
  "runFork",
]);

/** Promise-style runners (domain / test boundaries). */
export const EFFECT_RUN_PROMISE_METHODS = new Set([
  "runPromise",
  "runPromiseExit",
  "runPromiseWith",
]);

/** Leaf method name from a dotted call name. */
const methodFromCallName = (callName: string | null): string | null => {
  if (!callName) {
    return null;
  }
  return callName.split(".").at(-1) ?? null;
};

export const isEffectRunnerCall = (callName: string | null): boolean => {
  const method = methodFromCallName(callName);
  return method !== null && EFFECT_RUNNER_METHODS.has(method);
};

export const isEffectRunPromiseCall = (callName: string | null): boolean => {
  const method = methodFromCallName(callName);
  return method !== null && EFFECT_RUN_PROMISE_METHODS.has(method);
};

export const isEffectRunSyncCall = (callName: string | null): boolean =>
  methodFromCallName(callName) === "runSync";

/** Default path fragments treated as Effect run / Effect.fn boundaries. */
export const DEFAULT_EFFECT_BOUNDARY_ALLOW = [
  "/routes/",
  "/runtime/",
  "/cli/",
  "/handlers/",
  "/bin/",
  "/main.ts",
  "/server.ts",
] as const;

/** `Effect.gen(...)` or `Effect.fn(...)` / `Effect.fnUntraced(...)` call. */
export const isEffectGenOrFnCall = (
  node: ESTree.Node | null | undefined
): boolean => {
  if (node?.type !== "CallExpression") {
    return false;
  }
  const name = getCallName(node);
  return (
    name === "Effect.gen" ||
    name === "Effect.fn" ||
    name === "Effect.fnUntraced"
  );
};

/**
 * True when `fn` is a direct argument of `Effect.gen` / `Effect.fn(...)(...)`.
 */
export const isEffectGenOrFnCallback = (fn: ESTree.Node): boolean => {
  const { parent } = fn;
  if (parent?.type !== "CallExpression") {
    return false;
  }

  if (isEffectGenOrFnCall(parent) && parent.arguments.includes(fn as never)) {
    return true;
  }

  // Effect.fn("Name")(function* () { ... })
  if (
    parent.callee.type === "CallExpression" &&
    isEffectGenOrFnCall(parent.callee) &&
    parent.arguments.includes(fn as never)
  ) {
    return true;
  }

  return false;
};

/**
 * True when `node` is nested inside an `Effect.gen` / `Effect.fn` callback.
 */
export const isInsideEffectGenOrFn = (node: ESTree.Node): boolean => {
  let current: ESTree.Node | null | undefined = node.parent;

  while (current) {
    if (isFunctionLike(current) && isEffectGenOrFnCallback(current)) {
      return true;
    }
    current = current.parent;
  }

  return false;
};

/**
 * Body block of the nearest enclosing `Effect.gen` / `Effect.fn` callback,
 * or `null` if none / expression-bodied.
 */
export const getEnclosingEffectGenOrFnBody = (
  node: ESTree.Node
): ESTree.BlockStatement | null => {
  let current: ESTree.Node | null | undefined = node.parent;

  while (current) {
    if (isFunctionLike(current) && isEffectGenOrFnCallback(current)) {
      const { body } = current;
      return body?.type === "BlockStatement" ? body : null;
    }
    current = current.parent;
  }

  return null;
};

/** String literal argument helper. */
export const getStringLiteralValue = (
  node: ESTree.Node | null | undefined
): string | null => {
  if (!node) {
    return null;
  }
  const expression = unwrapExpression(node as ESTree.Expression);
  if (expression?.type === "Literal" && typeof expression.value === "string") {
    return expression.value;
  }
  return null;
};

/** ObjectExpression has own property with the given static name. */
export const objectHasProperty = (
  node: ESTree.Node | null | undefined,
  propertyName: string
): boolean => {
  const expression = unwrapExpression(node as ESTree.Expression);
  if (expression?.type !== "ObjectExpression") {
    return false;
  }
  for (const property of expression.properties) {
    if (property.type === "SpreadElement") {
      continue;
    }
    if (getStaticPropertyName(property.key) === propertyName) {
      return true;
    }
  }
  return false;
};

/** Count `Effect.provide(...)` call expressions among pipe arguments. */
export const countEffectProvideCalls = (
  nodes: readonly ESTree.Node[]
): number => {
  let count = 0;
  for (const node of nodes) {
    if (node.type === "SpreadElement") {
      continue;
    }
    const expression = unwrapExpression(node as ESTree.Expression);
    if (
      expression?.type === "CallExpression" &&
      getCallName(expression) === "Effect.provide"
    ) {
      count += 1;
    }
  }
  return count;
};

/**
 * Collect arguments across a chained `.pipe(...).pipe(...)` call, walking left.
 * Returns `null` when `node` is not a pipe call.
 */
export const collectChainedPipeArguments = (
  node: ESTree.CallExpression
): ESTree.Node[] | null => {
  const callee = unwrapExpression(node.callee);

  // Bare `pipe(program, …)`
  if (callee?.type === "Identifier" && callee.name === "pipe") {
    return [...node.arguments];
  }

  if (
    callee?.type !== "MemberExpression" ||
    callee.computed ||
    getStaticPropertyName(callee.property) !== "pipe"
  ) {
    return null;
  }

  const args: ESTree.Node[] = [...node.arguments];
  let current = unwrapExpression(callee.object as ESTree.Expression);

  while (current?.type === "CallExpression") {
    const currentCallee = unwrapExpression(current.callee);
    if (
      currentCallee?.type === "MemberExpression" &&
      !currentCallee.computed &&
      getStaticPropertyName(currentCallee.property) === "pipe"
    ) {
      args.unshift(...current.arguments);
      current = unwrapExpression(currentCallee.object as ESTree.Expression);
      continue;
    }
    break;
  }

  return args;
};

/** True when this `.pipe()` call is not nested inside another `.pipe()`. */
export const isOutermostPipeCall = (node: ESTree.CallExpression): boolean => {
  const { parent } = node;
  if (parent?.type !== "MemberExpression" || parent.object !== node) {
    return true;
  }
  if (getStaticPropertyName(parent.property) !== "pipe") {
    return true;
  }
  return (
    parent.parent?.type !== "CallExpression" || parent.parent.callee !== parent
  );
};
