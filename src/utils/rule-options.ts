/**
 * Read the first rule-option object from Oxlint's `context.options`
 * (`readonly JsonValue[]`) without a double assertion.
 */
export const readRuleOptionObject = <T extends object>(
  options: readonly unknown[]
): T | undefined => {
  const [first] = options;
  if (first === null || typeof first !== "object" || Array.isArray(first)) {
    return undefined;
  }
  return first as T;
};
