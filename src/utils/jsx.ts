import type { ESTree } from "@oxlint/plugins";

import { isFunctionLike, unwrapExpression } from "./ast";

type Expression = ESTree.Expression;
type VisitorKeys = Readonly<Record<string, readonly string[]>>;

/** Type guard for plain ESTree nodes in untyped child walks. */
const isAstNode = (value: unknown): value is ESTree.Node => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  if (!("type" in value) || !("range" in value)) {
    return false;
  }
  return typeof value.type === "string";
};

export const isJsxNode = (
  node: ESTree.Node | null | undefined
): node is ESTree.JSXElement | ESTree.JSXFragment =>
  node?.type === "JSXElement" || node?.type === "JSXFragment";

/** Whether an expression tree contains JSX (skips nested functions). */
export const expressionContainsJsx = (
  node: Expression | null | undefined,
  visitorKeys: VisitorKeys
): boolean => {
  const expression = unwrapExpression(node);
  if (!expression) {
    return false;
  }
  if (isJsxNode(expression)) {
    return true;
  }
  if (isFunctionLike(expression)) {
    return false;
  }

  const keys = visitorKeys[expression.type] ?? [];
  for (const key of keys) {
    if (key === "parent") {
      continue;
    }
    const child: unknown = Reflect.get(expression, key);
    if (Array.isArray(child)) {
      if (
        child.some(
          (item) =>
            isAstNode(item) &&
            expressionContainsJsx(item as Expression, visitorKeys)
        )
      ) {
        return true;
      }
      continue;
    }
    if (
      isAstNode(child) &&
      expressionContainsJsx(child as Expression, visitorKeys)
    ) {
      return true;
    }
  }
  return false;
};

/** True when an expression directly evaluates to JSX. */
const expressionDirectlyReturnsJsx = (
  node: Expression | null | undefined
): boolean => {
  const expression = unwrapExpression(node);
  if (!expression) {
    return false;
  }
  if (isJsxNode(expression)) {
    return true;
  }
  if (expression.type === "ConditionalExpression") {
    return (
      expressionDirectlyReturnsJsx(expression.consequent) ||
      expressionDirectlyReturnsJsx(expression.alternate)
    );
  }
  if (expression.type === "LogicalExpression") {
    return (
      expressionDirectlyReturnsJsx(expression.left) ||
      expressionDirectlyReturnsJsx(expression.right)
    );
  }
  if (expression.type === "SequenceExpression") {
    return expressionDirectlyReturnsJsx(expression.expressions.at(-1));
  }
  if (expression.type === "ArrayExpression") {
    return expression.elements.some((element) =>
      expressionDirectlyReturnsJsx(element as Expression | null)
    );
  }
  return false;
};

/** Whether a function-like node returns JSX from its body. */
export const functionReturnsJsx = (
  node: ESTree.Function | ESTree.ArrowFunctionExpression,
  visitorKeys: VisitorKeys
): boolean => {
  const { body } = node;
  if (!body) {
    return false;
  }
  if (body.type !== "BlockStatement") {
    return expressionDirectlyReturnsJsx(body);
  }

  /** Walk a subtree for return statements that yield JSX. */
  const visit = (current: ESTree.Node): boolean => {
    if (current.type === "ReturnStatement") {
      return expressionDirectlyReturnsJsx(
        current.argument as Expression | null
      );
    }
    if (current !== body && isFunctionLike(current)) {
      return false;
    }

    const keys = visitorKeys[current.type] ?? [];
    for (const key of keys) {
      if (key === "parent") {
        continue;
      }
      const child: unknown = Reflect.get(current, key);
      if (Array.isArray(child)) {
        if (child.some((item) => isAstNode(item) && visit(item))) {
          return true;
        }
        continue;
      }
      if (isAstNode(child) && visit(child)) {
        return true;
      }
    }
    return false;
  };

  return visit(body);
};
