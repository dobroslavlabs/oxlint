import type { ESTree } from "@oxlint/plugins";

import {
  getCallName,
  getStaticPropertyName,
  isFunctionLike,
  unwrapExpression,
} from "./ast";

/** HTTP verb methods on an Elysia instance. */
export const ELYSIA_ROUTE_METHODS = new Set([
  "get",
  "post",
  "put",
  "patch",
  "delete",
  "options",
  "head",
  "all",
  "route",
]);

/** Methods that typically carry a request body / mutation payload. */
export const DEFAULT_SCHEMA_REQUIRED_METHODS = [
  "post",
  "put",
  "patch",
] as const;

/** Hook object keys that count as request validation schemas. */
export const ROUTE_SCHEMA_KEYS = new Set([
  "body",
  "query",
  "params",
  "headers",
  "cookie",
]);

/** Lifecycle callback keys on a route / guard hook object. */
export const ROUTE_LIFECYCLE_HOOK_KEYS = new Set([
  "beforeHandle",
  "afterHandle",
  "onError",
  "error",
  "parse",
  "transform",
  "mapResponse",
  "afterResponse",
]);

/** Instance lifecycle registration methods. */
export const ELYSIA_LIFECYCLE_METHODS = new Set([
  "onBeforeHandle",
  "onAfterHandle",
  "onError",
  "onRequest",
  "onParse",
  "onTransform",
  "onAfterResponse",
  "derive",
  "resolve",
  "mapResponse",
]);

export const isElysiaRouteMethod = (
  method: string | null | undefined
): boolean => Boolean(method && ELYSIA_ROUTE_METHODS.has(method));

/** True when the file imports from `elysia` (gates all Elysia rules). */
export const programImportsElysia = (
  program: ESTree.Program | null | undefined
): boolean => {
  if (!program) {
    return false;
  }
  for (const statement of program.body) {
    if (statement.type !== "ImportDeclaration") {
      continue;
    }
    const source = statement.source.value;
    if (
      typeof source === "string" &&
      (source === "elysia" || source.startsWith("elysia/"))
    ) {
      return true;
    }
  }
  return false;
};

const callLeafName = (node: ESTree.CallExpression): string | null => {
  const callName = getCallName(node);
  return callName?.split(".").at(-1) ?? null;
};

/**
 * Resolve the route method from a call like `app.post(...)` /
 * `app.route("POST", ...)`.
 */
export const getElysiaRouteMethod = (
  node: ESTree.CallExpression
): string | null => {
  const leaf = callLeafName(node);
  if (!leaf) {
    return null;
  }

  if (leaf === "route") {
    const [methodArg] = node.arguments;
    if (
      methodArg &&
      methodArg.type !== "SpreadElement" &&
      methodArg.type === "Literal" &&
      typeof methodArg.value === "string"
    ) {
      return methodArg.value.toLowerCase();
    }
    return "route";
  }

  return isElysiaRouteMethod(leaf) ? leaf : null;
};

/** True when an object literal defines the given property key. */
export const objectHasOwnProperty = (
  node: ESTree.ObjectExpression,
  propertyName: string
): boolean => {
  for (const property of node.properties) {
    if (property.type === "SpreadElement") {
      continue;
    }
    if (getStaticPropertyName(property.key) === propertyName) {
      return true;
    }
  }
  return false;
};

/** True when an object literal contains a spread element. */
export const objectHasSpread = (node: ESTree.ObjectExpression): boolean =>
  node.properties.some((property) => property.type === "SpreadElement");

/** Find a variable declarator init for `name` in a declaration list. */
const findBindingInitInDeclarations = (
  declarations: readonly ESTree.VariableDeclarator[],
  name: string
): ESTree.Expression | null => {
  for (const declarator of declarations) {
    if (
      declarator.id.type === "Identifier" &&
      declarator.id.name === name &&
      declarator.init
    ) {
      return unwrapExpression(declarator.init);
    }
  }
  return null;
};

/**
 * Resolve a same-file identifier to its nearest VariableDeclarator init.
 */
export const resolveIdentifierInit = (
  node: ESTree.Node | null | undefined
): ESTree.Expression | null => {
  const expression = unwrapExpression(node as ESTree.Expression);
  if (expression?.type !== "Identifier") {
    return expression;
  }

  const { name } = expression;
  let current: ESTree.Node | null | undefined = expression.parent;

  while (current) {
    if (current.type === "BlockStatement" || current.type === "Program") {
      const body = current.type === "Program" ? current.body : current.body;
      for (const statement of body) {
        if (statement.type !== "VariableDeclaration") {
          continue;
        }
        const found = findBindingInitInDeclarations(
          statement.declarations,
          name
        );
        if (found) {
          return found;
        }
      }
      if (current.type === "Program") {
        return null;
      }
    }

    if (
      current.type === "FunctionDeclaration" ||
      current.type === "FunctionExpression" ||
      current.type === "ArrowFunctionExpression"
    ) {
      // Function params shadow outer bindings — stop resolving through them
      // when the identifier is not the function itself.
      for (const param of current.params) {
        if (param.type === "Identifier" && param.name === name) {
          return null;
        }
      }
    }

    current = current.parent;
  }
  return null;
};

/** Binding name when `fn` is a named declaration or const init. */
const getFunctionBindingName = (fn: ESTree.Node): string | null => {
  if (fn.type === "FunctionDeclaration" && fn.id?.type === "Identifier") {
    return fn.id.name;
  }
  const { parent } = fn;
  if (
    parent?.type === "VariableDeclarator" &&
    parent.id.type === "Identifier" &&
    parent.init === fn
  ) {
    return parent.id.name;
  }
  return null;
};

/** True when a route/lifecycle call references a named handler binding. */
const callUsesNamedHandler = (
  call: ESTree.CallExpression,
  name: string,
  target: ESTree.Node
): boolean => {
  const leaf = callLeafName(call);
  if (!leaf) {
    return false;
  }

  if (isElysiaRouteMethod(leaf)) {
    const argument = call.arguments[leaf === "route" ? 2 : 1];
    if (!argument || argument.type === "SpreadElement") {
      return false;
    }
    const expression = unwrapExpression(argument as ESTree.Expression);
    return (
      expression === target ||
      (expression?.type === "Identifier" && expression.name === name) ||
      resolveIdentifierInit(argument as ESTree.Expression) === target
    );
  }

  if (ELYSIA_LIFECYCLE_METHODS.has(leaf)) {
    return call.arguments.some((argument) => {
      if (!argument || argument.type === "SpreadElement") {
        return false;
      }
      const expression = unwrapExpression(argument as ESTree.Expression);
      return (
        expression === target ||
        (expression?.type === "Identifier" && expression.name === name) ||
        resolveIdentifierInit(argument as ESTree.Expression) === target
      );
    });
  }

  return false;
};

/** True when a named function is referenced as an Elysia route/lifecycle handler. */
export const isFunctionReferencedAsElysiaHandler = (
  fn: ESTree.Node
): boolean => {
  const name = getFunctionBindingName(fn);
  if (!name) {
    return false;
  }

  let program: ESTree.Program | null = null;
  let current: ESTree.Node | null | undefined = fn;
  while (current) {
    if (current.type === "Program") {
      program = current;
      break;
    }
    current = current.parent;
  }
  if (!program) {
    return false;
  }

  /** Depth-first search for handler references to `name`. */
  const visit = (node: ESTree.Node): boolean => {
    if (
      node.type === "CallExpression" &&
      callUsesNamedHandler(node, name, fn)
    ) {
      return true;
    }
    for (const value of Object.values(node)) {
      if (!value || value === node.parent) {
        continue;
      }
      if (Array.isArray(value)) {
        for (const item of value) {
          if (
            item &&
            typeof item === "object" &&
            "type" in item &&
            visit(item as ESTree.Node)
          ) {
            return true;
          }
        }
        continue;
      }
      if (
        typeof value === "object" &&
        value !== null &&
        "type" in value &&
        visit(value as ESTree.Node)
      ) {
        return true;
      }
    }
    return false;
  };

  return visit(program);
};

/** Hook / schema object for a route call (trailing object, possibly via ident). */
export const getElysiaRouteHookObject = (
  node: ESTree.CallExpression
): ESTree.ObjectExpression | null => {
  const leaf = callLeafName(node);
  if (!leaf || !isElysiaRouteMethod(leaf)) {
    return null;
  }

  const minArgs = leaf === "route" ? 4 : 3;
  if (node.arguments.length < minArgs) {
    return null;
  }

  const last = node.arguments.at(-1);
  if (!last || last.type === "SpreadElement") {
    return null;
  }

  const resolved =
    resolveIdentifierInit(last as ESTree.Expression) ??
    unwrapExpression(last as ESTree.Expression);
  return resolved?.type === "ObjectExpression" ? resolved : null;
};

/** True when a route hook object declares any schema key. */
export const routeHookHasSchema = (
  hook: ESTree.ObjectExpression | null
): boolean => {
  if (!hook) {
    return false;
  }
  // Spreads may inject schema keys we can't see — treat as satisfied.
  if (objectHasSpread(hook)) {
    return true;
  }
  for (const key of ROUTE_SCHEMA_KEYS) {
    if (objectHasOwnProperty(hook, key)) {
      return true;
    }
  }
  return false;
};

/**
 * Nearest enclosing `.guard({…}, …)` / `.group(path, {…}, …)` schema object.
 */
export const getEnclosingElysiaGuardHook = (
  node: ESTree.Node
): ESTree.ObjectExpression | null => {
  let current: ESTree.Node | null | undefined = node.parent;

  while (current) {
    if (current.type === "CallExpression") {
      const leaf = callLeafName(current);
      if (leaf === "guard") {
        const [first] = current.arguments;
        if (first && first.type !== "SpreadElement") {
          const resolved =
            resolveIdentifierInit(first as ESTree.Expression) ??
            unwrapExpression(first as ESTree.Expression);
          if (resolved?.type === "ObjectExpression") {
            return resolved;
          }
        }
      }
      if (leaf === "group" && current.arguments.length >= 3) {
        const [, second] = current.arguments;
        if (second && second.type !== "SpreadElement") {
          const resolved =
            resolveIdentifierInit(second as ESTree.Expression) ??
            unwrapExpression(second as ESTree.Expression);
          if (resolved?.type === "ObjectExpression") {
            return resolved;
          }
        }
      }
    }
    current = current.parent;
  }

  return null;
};

/** `new Elysia(...)` call. */
export const isNewElysiaExpression = (
  node: ESTree.Node | null | undefined
): node is ESTree.NewExpression => {
  if (node?.type !== "NewExpression") {
    return false;
  }
  const callee = unwrapExpression(node.callee as ESTree.Expression);
  return callee?.type === "Identifier" && callee.name === "Elysia";
};

/**
 * True when expression is (or same-file-resolves to) a `new Elysia(...)` chain.
 * Walks method-call chains (`new Elysia().get().use`) and identifier bindings.
 */
export const isElysiaInstanceExpression = (
  node: ESTree.Node | null | undefined,
  seen: Set<ESTree.Node> = new Set<ESTree.Node>()
): boolean => {
  const expression = unwrapExpression(node as ESTree.Expression);
  if (!expression || seen.has(expression)) {
    return false;
  }
  seen.add(expression);

  if (isNewElysiaExpression(expression)) {
    return true;
  }

  // Method chain: expr.method(...) → check expr
  if (expression.type === "CallExpression") {
    const callee = unwrapExpression(expression.callee);
    if (callee?.type === "MemberExpression") {
      return isElysiaInstanceExpression(
        callee.object as ESTree.Expression,
        seen
      );
    }
    return false;
  }

  if (expression.type === "Identifier") {
    const init = resolveIdentifierInit(expression);
    if (init && init !== expression) {
      return isElysiaInstanceExpression(init, seen);
    }
    return false;
  }

  return false;
};

/**
 * Effect-style `SomethingService.use` / `Context.Service.use` receivers.
 * Defense in depth — never treat these as Elysia `.use` plugin callbacks.
 */
export const isEffectServiceUseReceiver = (
  node: ESTree.Node | null | undefined
): boolean => {
  const expression = unwrapExpression(node as ESTree.Expression);
  if (!expression) {
    return false;
  }

  if (expression.type === "Identifier") {
    return expression.name.endsWith("Service");
  }

  if (expression.type === "MemberExpression") {
    const property = getStaticPropertyName(expression.property);
    return property === "Service" || Boolean(property?.endsWith("Service"));
  }

  return false;
};

/** Object expression of a `.use(...)` member call, if any. */
export const getUseCallReceiver = (
  node: ESTree.CallExpression
): ESTree.Expression | null => {
  const callee = unwrapExpression(node.callee);
  if (callee?.type !== "MemberExpression") {
    return null;
  }
  if (getStaticPropertyName(callee.property) !== "use") {
    return null;
  }
  return unwrapExpression(callee.object as ESTree.Expression);
};

/** True when `new Elysia({ name: "…" })` is present. */
export const elysiaOptionsHasName = (node: ESTree.NewExpression): boolean => {
  const [first] = node.arguments;
  if (!first || first.type === "SpreadElement") {
    // Spread options — conservatively treat as named.
    return Boolean(first && first.type === "SpreadElement");
  }
  const expression = unwrapExpression(first as ESTree.Expression);
  if (expression?.type !== "ObjectExpression") {
    return false;
  }
  if (objectHasSpread(expression)) {
    return true;
  }
  return objectHasOwnProperty(expression, "name");
};

/** True when a chained call includes `.listen(...)`. */
export const chainIncludesListen = (node: ESTree.Node): boolean => {
  let current: ESTree.Node | null | undefined = node;

  while (current) {
    if (current.type === "CallExpression") {
      const callee = unwrapExpression(current.callee);
      if (
        callee?.type === "MemberExpression" &&
        getStaticPropertyName(callee.property) === "listen"
      ) {
        return true;
      }
    }

    const nodeParent: ESTree.Node | null | undefined = current.parent;
    if (
      nodeParent?.type === "MemberExpression" &&
      nodeParent.object === current &&
      nodeParent.parent?.type === "CallExpression" &&
      nodeParent.parent.callee === nodeParent
    ) {
      current = nodeParent.parent;
      continue;
    }

    break;
  }

  return false;
};

/** Extract a type reference name from a TS annotation node. */
const typeReferenceName = (annotation: ESTree.Node): string | null => {
  if (annotation.type === "TSTypeReference") {
    const { typeName } = annotation as { typeName?: ESTree.Node };
    if (typeName?.type === "Identifier") {
      return typeName.name;
    }
    if (typeName?.type === "TSQualifiedName") {
      const { right } = typeName as { right?: { name?: string } };
      return right?.name ?? null;
    }
  }
  if (annotation.type === "TSImportType") {
    const { qualifier } = annotation as { qualifier?: ESTree.Node };
    if (qualifier?.type === "Identifier") {
      return qualifier.name;
    }
  }
  return null;
};

/** Type name from a parameter's TS type annotation (`Context`, unions, etc.). */
export const getParamTypeName = (param: ESTree.Node): string | null => {
  const annotation = (
    param as { typeAnnotation?: { typeAnnotation?: ESTree.Node } | null }
  ).typeAnnotation?.typeAnnotation;
  if (!annotation) {
    return null;
  }

  /** Recursively search unions/intersections for a type reference name. */
  const search = (node: ESTree.Node): string | null => {
    const direct = typeReferenceName(node);
    if (direct) {
      return direct;
    }
    if (node.type === "TSUnionType" || node.type === "TSIntersectionType") {
      const types = (node as { types?: ESTree.Node[] }).types ?? [];
      for (const part of types) {
        const found = search(part);
        if (found) {
          return found;
        }
      }
    }
    if (node.type === "TSParenthesizedType") {
      const inner = (node as { typeAnnotation?: ESTree.Node }).typeAnnotation;
      return inner ? search(inner) : null;
    }
    return null;
  };

  return search(annotation);
};

export const isContextTypeName = (name: string | null | undefined): boolean =>
  name === "Context";

/** Route handler expression (usually 2nd arg, or 3rd for `.route`). */
export const getElysiaRouteHandler = (
  node: ESTree.CallExpression
): ESTree.Node | null => {
  const leaf = callLeafName(node);
  if (!leaf || !isElysiaRouteMethod(leaf)) {
    return null;
  }

  const handlerIndex = leaf === "route" ? 2 : 1;
  const argument = node.arguments[handlerIndex];
  if (!argument || argument.type === "SpreadElement") {
    return null;
  }
  return (
    resolveIdentifierInit(argument as ESTree.Expression) ??
    unwrapExpression(argument as ESTree.Expression)
  );
};

const isLifecycleMethodCall = (node: ESTree.CallExpression): boolean => {
  const leaf = callLeafName(node);
  return Boolean(leaf && ELYSIA_LIFECYCLE_METHODS.has(leaf));
};

/** True when a lifecycle callback argument references the handler node. */
const lifecycleArgumentMatchesHandler = (
  argument: ESTree.Node | ESTree.SpreadElement,
  handler: ESTree.Node
): boolean => {
  if (argument.type === "SpreadElement") {
    return false;
  }
  return (
    unwrapExpression(argument as ESTree.Expression) === handler ||
    resolveIdentifierInit(argument as ESTree.Expression) === handler
  );
};

/**
 * True when `node` is nested inside an Elysia route handler or lifecycle hook.
 */
export const isInsideElysiaHandlerContext = (node: ESTree.Node): boolean => {
  let current: ESTree.Node | null | undefined = node.parent;

  while (current) {
    if (!isFunctionLike(current)) {
      current = current.parent;
      continue;
    }

    const { parent } = current;
    const handlerNode = current;

    // app.get('/', fn) / app.get('/', handlerIdent resolved)
    if (parent?.type === "CallExpression") {
      const handler = getElysiaRouteHandler(parent);
      if (handler === handlerNode) {
        return true;
      }
      // .onBeforeHandle(fn) / .derive(fn)
      if (
        isLifecycleMethodCall(parent) &&
        parent.arguments.some((argument) =>
          lifecycleArgumentMatchesHandler(argument, handlerNode)
        )
      ) {
        return true;
      }
    }

    // Hook object: { beforeHandle: fn }
    if (
      parent?.type === "Property" &&
      !parent.computed &&
      ROUTE_LIFECYCLE_HOOK_KEYS.has(getStaticPropertyName(parent.key) ?? "") &&
      parent.value === handlerNode
    ) {
      return true;
    }

    // const handler = () => …; app.get('/', handler)
    if (isFunctionReferencedAsElysiaHandler(handlerNode)) {
      return true;
    }

    current = current.parent;
  }

  return false;
};

/** @deprecated Use {@link isInsideElysiaHandlerContext}. */
export const isInsideElysiaRouteHandler = isInsideElysiaHandlerContext;

/**
 * Cookie jar member that is not `.value`
 * (`cookie.session`, `cookie?.session`, `cookie['session']`).
 */
export const isCookieJarMember = (
  node: ESTree.Node | null | undefined
): boolean => {
  const expression = unwrapExpression(node as ESTree.Expression);
  if (expression?.type !== "MemberExpression") {
    return false;
  }

  let property: string | null = null;
  if (expression.computed) {
    if (
      expression.property.type === "Literal" &&
      typeof expression.property.value === "string"
    ) {
      property = expression.property.value;
    }
  } else {
    property = getStaticPropertyName(expression.property);
  }

  if (!property || property === "value") {
    return false;
  }

  const object = unwrapExpression(expression.object as ESTree.Expression);
  return object?.type === "Identifier" && object.name === "cookie";
};

/** True when expression is an Elysia `status(...)` call (not `res.status`). */
export const isElysiaStatusCall = (node: ESTree.CallExpression): boolean => {
  const name = getCallName(node);
  return name === "status";
};

/** Walk a subtree for Elysia `status(...)` calls. */
export const subtreeUsesElysiaStatus = (
  node: ESTree.Node | null | undefined
): boolean => {
  if (!node) {
    return false;
  }

  let found = false;

  /** Walk a subtree for Elysia `status(...)` calls. */
  const visit = (current: ESTree.Node) => {
    if (found) {
      return;
    }
    if (current.type === "CallExpression" && isElysiaStatusCall(current)) {
      found = true;
      return;
    }
    for (const value of Object.values(current)) {
      if (!value || value === current.parent) {
        continue;
      }
      if (Array.isArray(value)) {
        for (const item of value) {
          if (item && typeof item === "object" && "type" in item) {
            visit(item as ESTree.Node);
          }
        }
        continue;
      }
      if (typeof value === "object" && value !== null && "type" in value) {
        visit(value as ESTree.Node);
      }
    }
  };

  visit(node);
  return found;
};
