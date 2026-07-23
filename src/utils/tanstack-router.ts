import type { ESTree } from "@oxlint/plugins";

import { getCallName, getStaticPropertyName, unwrapExpression } from "./ast";

type Expression = ESTree.Expression;

/** Packages that re-export / provide TanStack Router APIs. */
export const TANSTACK_ROUTER_MODULES = [
  "@tanstack/react-router",
  "@tanstack/solid-router",
  "@tanstack/react-start",
  "@tanstack/solid-start",
] as const;

const TANSTACK_ROUTER_MODULE_SET = new Set<string>(TANSTACK_ROUTER_MODULES);

/** JSX components with typed `to` / `href` / `from`. */
export const ROUTER_NAV_JSX_NAMES = new Set(["Link", "Navigate"]);

/** Call callees (leaf or Identifier) that take NavigateOptions / ToOptions. */
export const ROUTER_NAV_CALL_METHODS = new Set([
  "navigate",
  "redirect",
  "linkOptions",
  "buildLocation",
  "preloadRoute",
]);

/** Bare hooks that need `from` / `strict: false` for narrowing. */
export const ROUTER_HOOK_NAMES = new Set([
  "useNavigate",
  "useParams",
  "useSearch",
  "useLoaderData",
  "useRouteContext",
]);

/** True when the file imports a TanStack Router package (gates all rules). */
export const programImportsTanstackRouter = (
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
    if (typeof source === "string" && TANSTACK_ROUTER_MODULE_SET.has(source)) {
      return true;
    }
  }
  return false;
};

/** Static string route path: string Literal or template with no expressions. */
export const isStaticRoutePath = (
  node: ESTree.Node | null | undefined
): boolean => {
  const expression = unwrapExpression(node as Expression | undefined);
  if (!expression) {
    return false;
  }
  if (expression.type === "Literal" && typeof expression.value === "string") {
    return true;
  }
  return (
    expression.type === "TemplateLiteral" && expression.expressions.length === 0
  );
};

/** Opposite of {@link isStaticRoutePath} (after unwrap). */
export const isDynamicRoutePath = (
  node: ESTree.Node | null | undefined
): boolean => {
  if (!node) {
    return false;
  }
  return !isStaticRoutePath(node);
};

/** Resolve a static string value from a literal / static template. */
export const getStaticRoutePathValue = (
  node: ESTree.Node | null | undefined
): string | null => {
  const expression = unwrapExpression(node as Expression | undefined);
  if (!expression) {
    return null;
  }
  if (expression.type === "Literal" && typeof expression.value === "string") {
    return expression.value;
  }
  if (
    expression.type === "TemplateLiteral" &&
    expression.expressions.length === 0
  ) {
    return expression.quasis.map((quasi) => quasi.value.cooked ?? "").join("");
  }
  return null;
};

/**
 * Relative `to` values that need `from` for correct resolution / typing.
 * Absolute paths start with `/`. Empty string is treated as relative.
 */
export const isRelativeRoutePath = (value: string): boolean =>
  value === "." || value === ".." || !value.startsWith("/");

/** External `href` escape hatch (protocol or protocol-relative). */
export const isExternalHref = (value: string): boolean =>
  /^(?:https?:|mailto:|tel:|\/\/)/iu.test(value);

/** True for `as` / angle / non-null assertion wrappers (before unwrap). */
export const isTypeAssertionNode = (
  node: ESTree.Node | null | undefined
): boolean =>
  node?.type === "TSAsExpression" ||
  node?.type === "TSTypeAssertion" ||
  node?.type === "TSNonNullExpression";

/** Whether any ancestor wrapper up to the leaf is a type assertion. */
export const hasTypeAssertionWrapper = (
  node: ESTree.Node | null | undefined
): boolean => {
  let current: ESTree.Node | null | undefined = node;
  while (
    current &&
    (current.type === "TSAsExpression" ||
      current.type === "TSTypeAssertion" ||
      current.type === "TSNonNullExpression" ||
      current.type === "TSSatisfiesExpression" ||
      current.type === "ChainExpression" ||
      (current as { type: string }).type === "TSInstantiationExpression")
  ) {
    if (isTypeAssertionNode(current)) {
      return true;
    }
    current =
      "expression" in current ? (current.expression as ESTree.Node) : undefined;
  }
  return false;
};

/** Own property value from an ObjectExpression (skips spreads). */
export const getObjectPropValue = (
  node: ESTree.Node | null | undefined,
  propertyName: string
): ESTree.Expression | null => {
  const expression = unwrapExpression(node as Expression | undefined);
  if (expression?.type !== "ObjectExpression") {
    return null;
  }
  for (const property of expression.properties) {
    if (property.type === "SpreadElement") {
      continue;
    }
    if (getStaticPropertyName(property.key) === propertyName) {
      return property.value as ESTree.Expression;
    }
  }
  return null;
};

/** True when the object has an own (non-spread) property with the given name. */
export const objectHasOwnProperty = (
  node: ESTree.Node | null | undefined,
  propertyName: string
): boolean => getObjectPropValue(node, propertyName) !== null;

/** JSX attribute value expression / literal for a named prop. */
export const getJsxAttrValue = (
  opening: ESTree.JSXOpeningElement,
  attributeName: string
): ESTree.Node | null => {
  for (const attribute of opening.attributes) {
    if (attribute.type !== "JSXAttribute") {
      continue;
    }
    if (attribute.name.type !== "JSXIdentifier") {
      continue;
    }
    if (attribute.name.name !== attributeName) {
      continue;
    }
    const { value } = attribute;
    if (!value) {
      return null;
    }
    if (value.type === "JSXExpressionContainer") {
      return value.expression.type === "JSXEmptyExpression"
        ? null
        : value.expression;
    }
    return value;
  }
  return null;
};

/** True when JSX has a (non-spread) attribute with the given name. */
export const jsxHasAttr = (
  opening: ESTree.JSXOpeningElement,
  attributeName: string
): boolean => {
  for (const attribute of opening.attributes) {
    if (attribute.type !== "JSXAttribute") {
      continue;
    }
    if (
      attribute.name.type === "JSXIdentifier" &&
      attribute.name.name === attributeName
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

/** `navigate` / `redirect` / `linkOptions` / `router.navigate` / … */
export const isRouterNavCall = (node: ESTree.CallExpression): boolean => {
  const leaf = callLeafName(node);
  return leaf !== null && ROUTER_NAV_CALL_METHODS.has(leaf);
};

/** Bare `useNavigate()` etc. — not `Route.useParams()`. */
export const isBareRouterHookCall = (node: ESTree.CallExpression): boolean => {
  const callee = unwrapExpression(node.callee as Expression);
  return callee?.type === "Identifier" && ROUTER_HOOK_NAMES.has(callee.name);
};

/** Any router hook call including `Route.useParams()`. */
export const isRouterHookCall = (node: ESTree.CallExpression): boolean => {
  const leaf = callLeafName(node);
  return leaf !== null && ROUTER_HOOK_NAMES.has(leaf);
};

/** Options object has `from` or `strict: false`. */
export const hasFromOrStrictFalse = (
  optionsObject: ESTree.Node | null | undefined
): boolean => {
  if (objectHasOwnProperty(optionsObject, "from")) {
    return true;
  }
  const strictValue = getObjectPropValue(optionsObject, "strict");
  if (!strictValue) {
    return false;
  }
  const unwrapped = unwrapExpression(strictValue);
  return unwrapped?.type === "Literal" && unwrapped.value === false;
};

/**
 * Resolve a same-file identifier to its nearest VariableDeclarator init.
 * (Local copy of the Elysia helper — keeps this surface self-contained.)
 */
export const resolveIdentifierInit = (
  node: ESTree.Node | null | undefined
): ESTree.Expression | null => {
  const expression = unwrapExpression(node as Expression | undefined);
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
        for (const declarator of statement.declarations) {
          if (
            declarator.id.type === "Identifier" &&
            declarator.id.name === name &&
            declarator.init
          ) {
            return declarator.init as ESTree.Expression;
          }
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

/**
 * Whether a `navigate(...)` Identifier callee was created via
 * `useNavigate({ from: … })` or `Route.useNavigate()` (satisfies relative `from`).
 */
export const navigateBindingHasFrom = (
  callee: ESTree.Expression | null | undefined
): boolean => {
  const init = resolveIdentifierInit(callee);
  if (!init) {
    return false;
  }
  const call = unwrapExpression(init);
  if (call?.type !== "CallExpression") {
    return false;
  }
  const callCallee = unwrapExpression(call.callee as Expression);
  if (
    callCallee?.type === "MemberExpression" &&
    getStaticPropertyName(callCallee.property) === "useNavigate"
  ) {
    // Route.useNavigate() / routeApi.useNavigate() — from is baked in.
    return true;
  }
  if (callCallee?.type === "Identifier" && callCallee.name === "useNavigate") {
    const [options] = call.arguments;
    if (!options || options.type === "SpreadElement") {
      return false;
    }
    return objectHasOwnProperty(options, "from");
  }
  return false;
};

/** JSX component local name (`Link` / `Navigate`). */
export const getJsxComponentName = (
  opening: ESTree.JSXOpeningElement
): string | null => {
  const { name } = opening;
  if (name.type === "JSXIdentifier") {
    return name.name;
  }
  return null;
};

export const isRouterNavJsx = (opening: ESTree.JSXOpeningElement): boolean => {
  const name = getJsxComponentName(opening);
  return name !== null && ROUTER_NAV_JSX_NAMES.has(name);
};

/**
 * Collect option objects from a nav call argument (object, or array of objects
 * for `linkOptions([...])`).
 */
export const getNavOptionObjects = (
  argument: ESTree.Node | null | undefined
): ESTree.ObjectExpression[] => {
  const expression = unwrapExpression(argument as Expression | undefined);
  if (!expression) {
    return [];
  }
  if (expression.type === "ObjectExpression") {
    return [expression];
  }
  if (expression.type === "ArrayExpression") {
    const objects: ESTree.ObjectExpression[] = [];
    for (const element of expression.elements) {
      if (!element || element.type === "SpreadElement") {
        continue;
      }
      const unwrapped = unwrapExpression(element as Expression);
      if (unwrapped?.type === "ObjectExpression") {
        objects.push(unwrapped);
      }
    }
    return objects;
  }
  return [];
};

/** CallExpression type arguments / type parameters, if present on the AST. */
export const getCallTypeArguments = (
  node: ESTree.CallExpression
): readonly ESTree.Node[] | null => {
  const withArgs = node as ESTree.CallExpression & {
    typeArguments?: { params?: readonly ESTree.Node[] };
    typeParameters?: { params?: readonly ESTree.Node[] };
  };
  const params =
    withArgs.typeArguments?.params ?? withArgs.typeParameters?.params;
  return params && params.length > 0 ? params : null;
};
