/** Normalize path separators for consistent matching. */
export const slash = (value: string): string => value.replaceAll("\\", "/");

/** Basename without the final extension (`use-foo.ts` → `use-foo`). */
export const basenameWithoutExtension = (filename: string): string => {
  const base = slash(filename).split("/").at(-1) ?? "";
  return base.replace(/\.[^.]+$/u, "");
};

/** Test / story / fixture files — skipped by most convention rules. */
export const isTestFile = (filename: string): boolean => {
  const path = slash(filename);
  return (
    /(?<prefix>^|\/)(?<dir>__tests__|test|tests|fixtures)(?<suffix>\/|$)/u.test(
      path
    ) || /\.(?<kind>test|spec|stories)\.[cm]?[jt]sx?$/u.test(path)
  );
};

/** Whether `filename` matches any `allow` entry (path substring or basename). */
export const matchesAllow = (
  filename: string,
  allow: readonly string[] | undefined
): boolean => {
  if (!allow?.length) {
    return false;
  }
  const path = slash(filename);
  const base = path.split("/").at(-1) ?? "";
  return allow.some((entry) => {
    const normalized = slash(entry);
    if (path.includes(normalized)) {
      return true;
    }
    // Bare / trailing filenames (`main.ts`, `/server.ts`) also match basename.
    const segments = normalized.split("/");
    for (let index = segments.length - 1; index >= 0; index -= 1) {
      const segment = segments[index];
      if (segment) {
        return Boolean(segment.includes(".") && base === segment);
      }
    }
    return false;
  });
};

/** `use-analytics-search` → `UseAnalyticsSearch`. */
export const kebabToPascal = (kebab: string): string =>
  kebab
    .split("-")
    .filter((part) => part.length > 0)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

export const isPascalCaseName = (value: string): boolean =>
  /^[A-Z][A-Za-z0-9]*$/u.test(value);

export const isSchemaName = (value: string): boolean =>
  /^[A-Z][A-Za-z0-9]*Schema$/u.test(value);

export const isIndexBasename = (filename: string): boolean =>
  /^index\.[cm]?[jt]sx?$/u.test(slash(filename).split("/").at(-1) ?? "");

export const isComponentName = (name: string | null | undefined): boolean =>
  Boolean(name && isPascalCaseName(name));

/** Local helpers like `FooImpl` / providers are not primary components. */
export const COMPONENT_HELPER_SUFFIX_PATTERN = /(?:Impl|Provider|Context)$/u;

/** Primary exported component names (excludes Impl/Provider/Context helpers). */
export const isPrimaryComponentName = (
  name: string | null | undefined
): boolean =>
  isComponentName(name) && !COMPONENT_HELPER_SUFFIX_PATTERN.test(name ?? "");

export const isHookName = (name: string | null | undefined): boolean =>
  Boolean(name && /^use[A-Z]/u.test(name));

const HOOK_FILE_PATTERN = /^use-[a-z0-9-]+$/u;

/** Whether the file basename is a `use-*.{ts,tsx,js,jsx}` hook module. */
export const isHookFile = (filename: string): boolean => {
  if (isTestFile(filename)) {
    return false;
  }
  const basename = basenameWithoutExtension(filename);
  const path = slash(filename);
  return (
    HOOK_FILE_PATTERN.test(basename) &&
    (path.endsWith(".ts") ||
      path.endsWith(".tsx") ||
      path.endsWith(".js") ||
      path.endsWith(".jsx"))
  );
};

/** `use-user-profile` → `useUserProfile`. */
export const hookNameFromBasename = (basename: string): string | null => {
  const pascalName = kebabToPascal(basename);
  if (!pascalName.startsWith("Use")) {
    return null;
  }
  return `use${pascalName.slice(3)}`;
};
