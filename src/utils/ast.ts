import type { ESTree } from "@oxlint/plugins";

type Expression = ESTree.Expression;

/** Strip TS assertion / non-null / instantiation / optional-chain wrappers. */
export const unwrapExpression = (
  node: Expression | null | undefined
): Expression | null => {
  if (!node) {
    return null;
  }
  if (
    node.type === "TSAsExpression" ||
    node.type === "TSSatisfiesExpression" ||
    node.type === "TSNonNullExpression" ||
    node.type === "TSTypeAssertion"
  ) {
    return unwrapExpression(node.expression);
  }
  // `Foo<T>` before call — present in TS ASTs; may be absent from narrow ESTree typings.
  if ((node as { type: string }).type === "TSInstantiationExpression") {
    return unwrapExpression((node as { expression: Expression }).expression);
  }
  // `a?.b` — ChainExpression wraps the optional member/call.
  if (node.type === "ChainExpression") {
    return unwrapExpression(node.expression as Expression);
  }
  return node;
};

/** Static property name from an Identifier, PrivateIdentifier, or string Literal. */
export const getStaticPropertyName = (
  node: ESTree.Node | null | undefined
): string | null => {
  if (!node) {
    return null;
  }
  if (node.type === "Identifier" || node.type === "PrivateIdentifier") {
    return node.name;
  }
  if (node.type === "Literal" && typeof node.value === "string") {
    return node.value;
  }
  return null;
};

/** Root Identifier name from a member-expression chain. */
export const getMemberRootName = (
  node: Expression | null | undefined
): string | null => {
  let current = unwrapExpression(node);
  while (current?.type === "MemberExpression") {
    current = unwrapExpression(current.object as Expression);
  }
  return current?.type === "Identifier" ? current.name : null;
};

/**
 * `foo`, or `foo.bar` for a direct two-level member.
 * Deeper chains (`a.b.c`) return only the leaf property so `Effect.x.gen`
 * does not collapse to `Effect.gen`.
 */
export const getCallName = (
  node: ESTree.CallExpression | null | undefined
): string | null => {
  const callee = unwrapExpression(node?.callee as Expression | undefined);
  if (!callee) {
    return null;
  }
  if (callee.type === "Identifier") {
    return callee.name;
  }
  if (callee.type === "MemberExpression") {
    const propertyName = getStaticPropertyName(callee.property);
    if (!propertyName) {
      return null;
    }
    const object = unwrapExpression(callee.object as Expression);
    if (object?.type === "Identifier") {
      return `${object.name}.${propertyName}`;
    }
    return propertyName;
  }
  return null;
};

/** True when `node` is a direct `Root.prop` member (not a deeper chain). */
export const isDirectMemberAccess = (
  node: ESTree.MemberExpression
): boolean => {
  if (node.computed) {
    return false;
  }
  const object = unwrapExpression(node.object as Expression);
  return object?.type === "Identifier";
};

/** True for function declarations, expressions, and arrow functions. */
export const isFunctionLike = (
  node: ESTree.Node | null | undefined
): node is ESTree.Function | ESTree.ArrowFunctionExpression =>
  node?.type === "ArrowFunctionExpression" ||
  node?.type === "FunctionExpression" ||
  node?.type === "FunctionDeclaration";

/** Nearest enclosing named function for a node, if any. */
export const getEnclosingFunctionName = (
  node: ESTree.Node | null | undefined
): string | null => {
  let current: ESTree.Node | null | undefined = node?.parent;

  while (current) {
    if (current.type === "FunctionDeclaration") {
      return current.id?.name ?? null;
    }

    if (
      (current.type === "ArrowFunctionExpression" ||
        current.type === "FunctionExpression") &&
      current.parent.type === "VariableDeclarator" &&
      current.parent.id.type === "Identifier"
    ) {
      return current.parent.id.name;
    }

    current = current.parent;
  }

  return null;
};

/** True when the node is not nested inside any function. */
export const isAtModuleScope = (node: ESTree.Node): boolean => {
  let current: ESTree.Node | null | undefined = node.parent;

  while (current) {
    if (
      current.type === "ArrowFunctionExpression" ||
      current.type === "FunctionExpression" ||
      current.type === "FunctionDeclaration"
    ) {
      return false;
    }
    current = current.parent;
  }

  return true;
};

/** True when the node is not nested inside another function. */
export const isModuleLevelDeclaration = (node: ESTree.Node): boolean =>
  getEnclosingFunctionName(node) === null;
