import { defineRule } from "@oxlint/plugins";
import type { Comment, ESTree } from "@oxlint/plugins";

/** Defaults: a function is "complex" when any threshold is met. */
export const DEFAULT_MIN_STATEMENTS = 4;
export const DEFAULT_MIN_PARAMS = 3;
export const DEFAULT_MIN_COMPLEXITY = 3;

export type RequireJsDocOptions = [
  {
    /** Top-level body statements that trigger the rule. Default: 4. */
    minStatements?: number;
    /** Parameter count that triggers the rule. Default: 3. */
    minParams?: number;
    /** Cyclomatic complexity that triggers the rule. Default: 3. */
    minComplexity?: number;
  }?,
];

type FunctionLike = ESTree.Function | ESTree.ArrowFunctionExpression;
type VisitorKeys = Readonly<Record<string, readonly string[]>>;

interface Thresholds {
  minStatements: number;
  minParams: number;
  minComplexity: number;
}

const NESTED_FUNCTION_TYPES = new Set<string>([
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
  "TSDeclareFunction",
  "TSEmptyBodyFunctionExpression",
]);

const COMPLEXITY_TYPES = new Set([
  "IfStatement",
  "ForStatement",
  "ForInStatement",
  "ForOfStatement",
  "WhileStatement",
  "DoWhileStatement",
  "CatchClause",
  "ConditionalExpression",
]);

/** Whether a block comment is a JSDoc block (value starts with an asterisk). */
export const isJsDocComment = (comment: Comment): boolean =>
  comment.type === "Block" && comment.value.startsWith("*");

/**
 * Extract free-form description text from a JSDoc comment (strips leading
 * asterisks and @tag lines). Empty when the comment is tags-only or blank.
 */
export const jsDocDescription = (comment: Comment): string => {
  const lines = comment.value
    .split("\n")
    .map((line) => line.replace(/^\s*\*?\s?/u, "").trimEnd());

  return lines
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("@"))
    .join("\n")
    .trim();
};

/** Type guard for values that look like Oxlint ESTree nodes. */
const isAstNode = (value: unknown): value is ESTree.Node => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  if (!("type" in value) || !("range" in value)) {
    return false;
  }
  return typeof value.type === "string";
};

const isFunctionNode = (node: ESTree.Node): node is FunctionLike =>
  NESTED_FUNCTION_TYPES.has(node.type);

/** Only declaration-like bindings; skip inline callbacks and object methods. */
const shouldCheck = (fn: FunctionLike): boolean => {
  if (
    fn.type === "TSDeclareFunction" ||
    fn.type === "TSEmptyBodyFunctionExpression"
  ) {
    return false;
  }
  if (
    (fn.type !== "ArrowFunctionExpression" && fn.declare === true) ||
    fn.body === null
  ) {
    return false;
  }

  const { parent } = fn;

  if (fn.type === "FunctionDeclaration") {
    return true;
  }

  if (parent.type === "VariableDeclarator") {
    return parent.init === fn && parent.id.type === "Identifier";
  }

  if (parent.type === "MethodDefinition") {
    return parent.value === fn;
  }

  if (parent.type === "PropertyDefinition") {
    return parent.value === fn;
  }

  if (parent.type === "ExportDefaultDeclaration") {
    return parent.declaration === fn;
  }

  return false;
};

/** Node that should carry the JSDoc (export / variable / method wrapper). */
const documentationTarget = (fn: FunctionLike): ESTree.Node => {
  const { parent } = fn;

  if (parent.type === "VariableDeclarator") {
    const declaration = parent.parent;
    const declarationParent = declaration.parent;
    if (
      declarationParent?.type === "ExportNamedDeclaration" &&
      declarationParent.declaration === declaration
    ) {
      return declarationParent;
    }
    return declaration;
  }

  if (
    parent.type === "ExportNamedDeclaration" ||
    parent.type === "ExportDefaultDeclaration" ||
    parent.type === "MethodDefinition" ||
    parent.type === "PropertyDefinition"
  ) {
    return parent;
  }

  return fn;
};

/**
 * Depth-first walk via `sourceCode.visitorKeys`. Returning true from `visit`
 * skips children (used to ignore nested functions).
 */
const walk = (
  node: ESTree.Node,
  visitorKeys: VisitorKeys,
  visit: (node: ESTree.Node) => boolean
): void => {
  if (visit(node)) {
    return;
  }

  const keys = visitorKeys[node.type] ?? [];
  for (const key of keys) {
    const child: unknown = Reflect.get(node, key);
    if (Array.isArray(child)) {
      for (const item of child) {
        if (isAstNode(item)) {
          walk(item, visitorKeys, visit);
        }
      }
      continue;
    }
    if (isAstNode(child)) {
      walk(child, visitorKeys, visit);
    }
  }
};

/** Count top-level statements in a function body (expression bodies count as 1). */
const countStatements = (
  body: ESTree.FunctionBody | ESTree.Expression
): number => {
  if (body.type !== "BlockStatement") {
    return 1;
  }
  return body.body.filter((statement) => statement.type !== "EmptyStatement")
    .length;
};

/**
 * Cyclomatic complexity of a function body, excluding nested functions
 * (base complexity is 1).
 */
const measureComplexity = (
  body: ESTree.FunctionBody | ESTree.Expression,
  visitorKeys: VisitorKeys
): number => {
  let complexity = 1;

  walk(body, visitorKeys, (node) => {
    if (isFunctionNode(node)) {
      return true;
    }

    if (COMPLEXITY_TYPES.has(node.type)) {
      complexity += 1;
      return false;
    }

    if (node.type === "LogicalExpression") {
      if (
        node.operator === "&&" ||
        node.operator === "||" ||
        node.operator === "??"
      ) {
        complexity += 1;
      }
      return false;
    }

    if (node.type === "SwitchCase" && node.test !== null) {
      complexity += 1;
    }
    return false;
  });

  return complexity;
};

/**
 * Whether a function meets any configured complexity threshold (statements,
 * params, or cyclomatic complexity).
 */
export const isComplexFunction = (
  fn: FunctionLike,
  thresholds: Thresholds,
  visitorKeys: VisitorKeys
): boolean => {
  if (fn.body === null) {
    return false;
  }

  const statements = countStatements(fn.body);
  const params = fn.params.length;
  const complexity = measureComplexity(fn.body, visitorKeys);

  return (
    statements >= thresholds.minStatements ||
    params >= thresholds.minParams ||
    complexity >= thresholds.minComplexity
  );
};

/** Return the nearest JSDoc block comment from a list, searching from the end. */
const lastJsDoc = (comments: Comment[]): Comment | undefined => {
  for (let index = comments.length - 1; index >= 0; index -= 1) {
    const comment = comments[index];
    if (comment !== undefined && isJsDocComment(comment)) {
      return comment;
    }
  }
  return undefined;
};

/**
 * Require a descriptive JSDoc comment on complex functions (declarations,
 * named const/let bindings, class methods / fields).
 *
 * Complexity is any of: statement count, parameter count, or cyclomatic
 * complexity meeting the configured thresholds. Inline callbacks and object
 * literal methods are ignored.
 */
export const requireJsDoc = defineRule({
  createOnce(context) {
    let thresholds: Thresholds = {
      minStatements: DEFAULT_MIN_STATEMENTS,
      minParams: DEFAULT_MIN_PARAMS,
      minComplexity: DEFAULT_MIN_COMPLEXITY,
    };

    /** Report when a complex function is missing a descriptive JSDoc comment. */
    const check = (node: FunctionLike) => {
      if (
        !shouldCheck(node) ||
        !isComplexFunction(node, thresholds, context.sourceCode.visitorKeys)
      ) {
        return;
      }

      const target = documentationTarget(node);
      const jsdoc = lastJsDoc(context.sourceCode.getCommentsBefore(target));

      if (!jsdoc) {
        context.report({ messageId: "missingJsDoc", node });
        return;
      }

      if (jsDocDescription(jsdoc).length === 0) {
        context.report({ messageId: "missingDescription", node });
      }
    };

    return {
      before() {
        const [option] = context.options as RequireJsDocOptions;
        thresholds = {
          minStatements: option?.minStatements ?? DEFAULT_MIN_STATEMENTS,
          minParams: option?.minParams ?? DEFAULT_MIN_PARAMS,
          minComplexity: option?.minComplexity ?? DEFAULT_MIN_COMPLEXITY,
        };
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
  meta: {
    docs: {
      description: "Require a descriptive JSDoc comment on complex functions",
    },
    messages: {
      missingJsDoc:
        "Complex function must have a JSDoc comment that explains what it does.",
      missingDescription:
        "JSDoc on a complex function must include a description of what it does.",
    },
    schema: [
      {
        type: "object",
        properties: {
          minStatements: { type: "integer", minimum: 1 },
          minParams: { type: "integer", minimum: 1 },
          minComplexity: { type: "integer", minimum: 1 },
        },
        additionalProperties: false,
      },
    ],
    type: "suggestion",
  },
});
