import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { requireJsDoc } from "../../../src/rules/core/require-jsdoc";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

const missing = { messageId: "missingJsDoc" as const };
const noDescription = { messageId: "missingDescription" as const };

tester.run("require-jsdoc", requireJsDoc, {
  valid: [
    // Simple — under all default thresholds
    {
      code: `function add(a, b) {
  return a + b;
}`,
    },
    {
      code: `const add = (a, b) => a + b;`,
    },
    {
      code: `const add = (a, b) => {
  return a + b;
};`,
    },
    // Complex but documented
    {
      code: `/**
 * Adds numbers with a fallback.
 */
function add(a, b, c) {
  if (c === undefined) {
    return a + b;
  }
  return a + b + c;
}`,
    },
    {
      code: `/**
 * Loads a user by id.
 */
export const loadUser = async (id, opts, cache) => {
  const key = String(id);
  const hit = cache.get(key);
  if (hit) {
    return hit;
  }
  return opts.fetch(key);
};`,
    },
    {
      code: `class Store {
  /**
   * Writes a value with optional ttl.
   */
  set(key, value, ttl) {
    if (ttl) {
      this.exp.set(key, Date.now() + ttl);
    }
    this.data.set(key, value);
  }
}`,
    },
    // Inline callbacks / object methods ignored
    {
      code: `foo.map((a, b, c) => {
  if (a) return b;
  if (b) return c;
  return a;
});`,
    },
    {
      code: `const api = {
  fetch(a, b, c) {
    if (a) return b;
    if (b) return c;
    return a;
  },
};`,
    },
    // Tags-only is invalid — covered below; empty body declare skipped
    {
      code: `declare function external(a: string, b: string, c: string): void;`,
      filename: "file.ts",
    },
    // Custom thresholds — raise so 3 params is fine
    {
      code: `function add(a, b, c) {
  return a + b + c;
}`,
      options: [{ minParams: 4 }],
    },
  ],
  invalid: [
    // 3+ params
    {
      code: `function add(a, b, c) {
  return a + b + c;
}`,
      errors: [missing],
    },
    // Enough statements
    {
      code: `function run() {
  const a = 1;
  const b = 2;
  const c = 3;
  return a + b + c;
}`,
      errors: [missing],
    },
    // Enough complexity (if + if → complexity 3)
    {
      code: `function pick(x) {
  if (x > 0) {
    return 1;
  }
  if (x < 0) {
    return -1;
  }
  return 0;
}`,
      errors: [missing],
    },
    // Arrow binding
    {
      code: `const load = async (id, opts, cache) => {
  return cache.get(id) ?? opts.fetch(id);
};`,
      errors: [missing],
    },
    // Export + missing JSDoc
    {
      code: `export function load(a, b, c) {
  return a + b + c;
}`,
      errors: [missing],
    },
    // JSDoc without description
    {
      code: `/**
 * @param a first
 * @param b second
 * @param c third
 */
function add(a, b, c) {
  return a + b + c;
}`,
      errors: [noDescription],
    },
    // Class method
    {
      code: `class Store {
  set(key, value, ttl) {
    this.data.set(key, value);
  }
}`,
      errors: [missing],
    },
    // Class field arrow
    {
      code: `class Store {
  set = (key, value, ttl) => {
    this.data.set(key, value);
  };
}`,
      filename: "file.ts",
      errors: [missing],
    },
    // Documented on export wrapper still counts as valid — ensure we report when missing
    {
      code: `export const load = (a, b, c) => a + b + c;`,
      errors: [missing],
    },
  ],
});
