import { definePlugin } from "@oxlint/plugins";

import { noBunSleepSyncInAsync } from "./rules/bun/no-bun-sleep-sync-in-async";
import { noNodeHttpServer } from "./rules/bun/no-node-http-server";
import { preferBunFileRead } from "./rules/bun/prefer-bun-file-read";
import { preferBunShell } from "./rules/bun/prefer-bun-shell";
import { preferBunSpawn } from "./rules/bun/prefer-bun-spawn";
import { preferBunSqlite } from "./rules/bun/prefer-bun-sqlite";
import { preferBunSqliteStrict } from "./rules/bun/prefer-bun-sqlite-strict";
import { preferBunWrite } from "./rules/bun/prefer-bun-write";
import { preferImportMetaPaths } from "./rules/bun/prefer-import-meta-paths";
import { preferResponseJson } from "./rules/bun/prefer-response-json";
import { noDirectProcessEnv } from "./rules/core/no-direct-process-env";
import { noDomTargetTypeAssertion } from "./rules/core/no-dom-target-type-assertion";
import { noDoubleTypeAssertion } from "./rules/core/no-double-type-assertion";
import { noForbiddenImports } from "./rules/core/no-forbidden-imports";
import { noIndexBarrels } from "./rules/core/no-index-barrels";
import { noIndexImports } from "./rules/core/no-index-imports";
import { noPureReExportFiles } from "./rules/core/no-pure-re-export-files";
import { noResponseJsonTypeAssertion } from "./rules/core/no-response-json-type-assertion";
import { requireJsDoc } from "./rules/core/require-jsdoc";
import { noEffectRunSyncAtModuleScope } from "./rules/effect/no-effect-run-sync-at-module-scope";
import { noEffectWrapperHelpers } from "./rules/effect/no-effect-wrapper-helpers";
import { noGenericErrorInFail } from "./rules/effect/no-generic-error-in-fail";
import { noMultipleEffectProvide } from "./rules/effect/no-multiple-effect-provide";
import { noOutdatedEffectApi } from "./rules/effect/no-outdated-effect-api";
import { noRunEffectInsideEffect } from "./rules/effect/no-run-effect-inside-effect";
import { noRunPromiseInDomain } from "./rules/effect/no-run-promise-in-domain";
import { noRunPromiseInEffectTests } from "./rules/effect/no-run-promise-in-effect-tests";
import { noSingletonServiceExport } from "./rules/effect/no-singleton-service-export";
import { noTaggedErrorInstanceof } from "./rules/effect/no-tagged-error-instanceof";
import { noTryCatchInEffectGen } from "./rules/effect/no-try-catch-in-effect-gen";
import { preferEffectFn } from "./rules/effect/prefer-effect-fn";
import { preferReturnYieldStar } from "./rules/effect/prefer-return-yield-star";
import { requireTaggedErrorClass } from "./rules/effect/require-tagged-error-class";
import { requireTaggedErrorMessage } from "./rules/effect/require-tagged-error-message";
import { noContextParam } from "./rules/elysia/no-context-param";
import { noControllerContextClass } from "./rules/elysia/no-controller-context-class";
import { noCookieUndefinedCheck } from "./rules/elysia/no-cookie-undefined-check";
import { noFunctionalPluginCallback } from "./rules/elysia/no-functional-plugin-callback";
import { preferStatusHelper } from "./rules/elysia/prefer-status-helper";
import { preferThrowStatus } from "./rules/elysia/prefer-throw-status";
import { requirePluginName } from "./rules/elysia/require-plugin-name";
import { requireResponseSchema } from "./rules/elysia/require-response-schema";
import { requireRouteSchema } from "./rules/elysia/require-route-schema";
import { componentFileNameMatch } from "./rules/react/component-file-name-match";
import { hookFileNameMatch } from "./rules/react/hook-file-name-match";
import { noJsxIifeInComponents } from "./rules/react/no-jsx-iife-in-components";
import { noJsxLocalConstantsInComponents } from "./rules/react/no-jsx-local-constants-in-components";
import { noJsxModuleConstants } from "./rules/react/no-jsx-module-constants";
import { noJsxVariableReassignmentInComponents } from "./rules/react/no-jsx-variable-reassignment-in-components";
import { noMultiComponentFiles } from "./rules/react/no-multi-component-files";
import { noMultiHookFiles } from "./rules/react/no-multi-hook-files";
import { noNativeHtml } from "./rules/react/no-native-html";
import { noReactNamespace } from "./rules/react/no-react-namespace";
import { noRenderHelperFunctionsInComponents } from "./rules/react/no-render-helper-functions-in-components";
import { noDynamicRouterTo } from "./rules/tanstack-router/no-dynamic-router-to";
import { noImperativeLocationNavigation } from "./rules/tanstack-router/no-imperative-location-navigation";
import { noRelativeRouterToWithoutFrom } from "./rules/tanstack-router/no-relative-router-to-without-from";
import { noRouterHref } from "./rules/tanstack-router/no-router-href";
import { noRouterTypeAssertion } from "./rules/tanstack-router/no-router-type-assertion";
import { requireRouterHookFrom } from "./rules/tanstack-router/require-router-hook-from";
import { zodModernFormatValidators } from "./rules/zod/zod-modern-format-validators";
import { zodSchemaNaming } from "./rules/zod/zod-schema-naming";

/**
 * Custom Oxlint JS plugin (`dobroslavlabs/*` rules).
 *
 * Prefer presets (`@dobroslavlabs/oxlint/react`, `/core`, `/effect`, `/elysia`,
 * `/bun`, `/zod`, `/tanstack-router`, `/recommended`) so rules are enabled with
 * the right file scopes. Import this entry only when you want to register the
 * plugin yourself and pick rules manually.
 */
export default definePlugin({
  meta: {
    name: "dobroslavlabs",
  },
  rules: {
    "component-file-name-match": componentFileNameMatch,
    "hook-file-name-match": hookFileNameMatch,
    "no-bun-sleep-sync-in-async": noBunSleepSyncInAsync,
    "no-context-param": noContextParam,
    "no-controller-context-class": noControllerContextClass,
    "no-cookie-undefined-check": noCookieUndefinedCheck,
    "no-direct-process-env": noDirectProcessEnv,
    "no-dom-target-type-assertion": noDomTargetTypeAssertion,
    "no-double-type-assertion": noDoubleTypeAssertion,
    "no-dynamic-router-to": noDynamicRouterTo,
    "no-effect-run-sync-at-module-scope": noEffectRunSyncAtModuleScope,
    "no-effect-wrapper-helpers": noEffectWrapperHelpers,
    "no-forbidden-imports": noForbiddenImports,
    "no-functional-plugin-callback": noFunctionalPluginCallback,
    "no-generic-error-in-fail": noGenericErrorInFail,
    "no-imperative-location-navigation": noImperativeLocationNavigation,
    "no-index-barrels": noIndexBarrels,
    "no-index-imports": noIndexImports,
    "no-jsx-iife-in-components": noJsxIifeInComponents,
    "no-jsx-local-constants-in-components": noJsxLocalConstantsInComponents,
    "no-jsx-module-constants": noJsxModuleConstants,
    "no-jsx-variable-reassignment-in-components":
      noJsxVariableReassignmentInComponents,
    "no-multi-component-files": noMultiComponentFiles,
    "no-multi-hook-files": noMultiHookFiles,
    "no-multiple-effect-provide": noMultipleEffectProvide,
    "no-native-html": noNativeHtml,
    "no-node-http-server": noNodeHttpServer,
    "no-outdated-effect-api": noOutdatedEffectApi,
    "no-pure-re-export-files": noPureReExportFiles,
    "no-react-namespace": noReactNamespace,
    "no-relative-router-to-without-from": noRelativeRouterToWithoutFrom,
    "no-render-helper-functions-in-components":
      noRenderHelperFunctionsInComponents,
    "no-response-json-type-assertion": noResponseJsonTypeAssertion,
    "no-router-href": noRouterHref,
    "no-router-type-assertion": noRouterTypeAssertion,
    "no-run-effect-inside-effect": noRunEffectInsideEffect,
    "no-run-promise-in-domain": noRunPromiseInDomain,
    "no-run-promise-in-effect-tests": noRunPromiseInEffectTests,
    "no-singleton-service-export": noSingletonServiceExport,
    "no-tagged-error-instanceof": noTaggedErrorInstanceof,
    "no-try-catch-in-effect-gen": noTryCatchInEffectGen,
    "prefer-bun-file-read": preferBunFileRead,
    "prefer-bun-shell": preferBunShell,
    "prefer-bun-spawn": preferBunSpawn,
    "prefer-bun-sqlite": preferBunSqlite,
    "prefer-bun-sqlite-strict": preferBunSqliteStrict,
    "prefer-bun-write": preferBunWrite,
    "prefer-effect-fn": preferEffectFn,
    "prefer-import-meta-paths": preferImportMetaPaths,
    "prefer-response-json": preferResponseJson,
    "prefer-return-yield-star": preferReturnYieldStar,
    "prefer-status-helper": preferStatusHelper,
    "prefer-throw-status": preferThrowStatus,
    "require-jsdoc": requireJsDoc,
    "require-plugin-name": requirePluginName,
    "require-response-schema": requireResponseSchema,
    "require-route-schema": requireRouteSchema,
    "require-router-hook-from": requireRouterHookFrom,
    "require-tagged-error-class": requireTaggedErrorClass,
    "require-tagged-error-message": requireTaggedErrorMessage,
    "zod-modern-format-validators": zodModernFormatValidators,
    "zod-schema-naming": zodSchemaNaming,
  },
});

export {
  DEFAULT_ALLOW_ENV_KEYS,
  noDirectProcessEnv,
} from "./rules/core/no-direct-process-env";
export { noDomTargetTypeAssertion } from "./rules/core/no-dom-target-type-assertion";
export { noDoubleTypeAssertion } from "./rules/core/no-double-type-assertion";
export { noForbiddenImports } from "./rules/core/no-forbidden-imports";
export { noIndexBarrels } from "./rules/core/no-index-barrels";
export { noIndexImports } from "./rules/core/no-index-imports";
export { noPureReExportFiles } from "./rules/core/no-pure-re-export-files";
export { noResponseJsonTypeAssertion } from "./rules/core/no-response-json-type-assertion";
export {
  DEFAULT_MIN_COMPLEXITY,
  DEFAULT_MIN_PARAMS,
  DEFAULT_MIN_STATEMENTS,
  requireJsDoc,
} from "./rules/core/require-jsdoc";
export { zodModernFormatValidators } from "./rules/zod/zod-modern-format-validators";
export { zodSchemaNaming } from "./rules/zod/zod-schema-naming";
export { noEffectRunSyncAtModuleScope } from "./rules/effect/no-effect-run-sync-at-module-scope";
export {
  DEFAULT_FORBIDDEN_WRAPPER_NAMES,
  DEFAULT_WRAPPER_FILE_PATTERNS,
  noEffectWrapperHelpers,
} from "./rules/effect/no-effect-wrapper-helpers";
export {
  DEFAULT_FAIL_METHODS,
  noGenericErrorInFail,
} from "./rules/effect/no-generic-error-in-fail";
export { noMultipleEffectProvide } from "./rules/effect/no-multiple-effect-provide";
export {
  DEFAULT_OUTDATED_EFFECT_APIS,
  noOutdatedEffectApi,
} from "./rules/effect/no-outdated-effect-api";
export { noRunEffectInsideEffect } from "./rules/effect/no-run-effect-inside-effect";
export {
  DEFAULT_RUN_PROMISE_BOUNDARY_ALLOW,
  noRunPromiseInDomain,
} from "./rules/effect/no-run-promise-in-domain";
export { noRunPromiseInEffectTests } from "./rules/effect/no-run-promise-in-effect-tests";
export { noSingletonServiceExport } from "./rules/effect/no-singleton-service-export";
export { noTaggedErrorInstanceof } from "./rules/effect/no-tagged-error-instanceof";
export { noTryCatchInEffectGen } from "./rules/effect/no-try-catch-in-effect-gen";
export { preferEffectFn } from "./rules/effect/prefer-effect-fn";
export { preferReturnYieldStar } from "./rules/effect/prefer-return-yield-star";
export { requireTaggedErrorClass } from "./rules/effect/require-tagged-error-class";
export { requireTaggedErrorMessage } from "./rules/effect/require-tagged-error-message";
export { noBunSleepSyncInAsync } from "./rules/bun/no-bun-sleep-sync-in-async";
export { noNodeHttpServer } from "./rules/bun/no-node-http-server";
export { preferBunFileRead } from "./rules/bun/prefer-bun-file-read";
export { preferBunShell } from "./rules/bun/prefer-bun-shell";
export { preferBunSpawn } from "./rules/bun/prefer-bun-spawn";
export { preferBunSqlite } from "./rules/bun/prefer-bun-sqlite";
export { preferBunSqliteStrict } from "./rules/bun/prefer-bun-sqlite-strict";
export { preferBunWrite } from "./rules/bun/prefer-bun-write";
export { preferImportMetaPaths } from "./rules/bun/prefer-import-meta-paths";
export { preferResponseJson } from "./rules/bun/prefer-response-json";
export { DEFAULT_SQLITE_PACKAGES } from "./utils/bun";
export { noContextParam } from "./rules/elysia/no-context-param";
export { noControllerContextClass } from "./rules/elysia/no-controller-context-class";
export { noCookieUndefinedCheck } from "./rules/elysia/no-cookie-undefined-check";
export { noFunctionalPluginCallback } from "./rules/elysia/no-functional-plugin-callback";
export { preferStatusHelper } from "./rules/elysia/prefer-status-helper";
export { preferThrowStatus } from "./rules/elysia/prefer-throw-status";
export { requirePluginName } from "./rules/elysia/require-plugin-name";
export { requireResponseSchema } from "./rules/elysia/require-response-schema";
export {
  DEFAULT_SCHEMA_REQUIRED_METHODS,
  requireRouteSchema,
} from "./rules/elysia/require-route-schema";
export { componentFileNameMatch } from "./rules/react/component-file-name-match";
export { hookFileNameMatch } from "./rules/react/hook-file-name-match";
export { noJsxIifeInComponents } from "./rules/react/no-jsx-iife-in-components";
export { noJsxLocalConstantsInComponents } from "./rules/react/no-jsx-local-constants-in-components";
export { noJsxModuleConstants } from "./rules/react/no-jsx-module-constants";
export { noJsxVariableReassignmentInComponents } from "./rules/react/no-jsx-variable-reassignment-in-components";
export { noMultiComponentFiles } from "./rules/react/no-multi-component-files";
export { noMultiHookFiles } from "./rules/react/no-multi-hook-files";
export {
  HIGH_CONFIDENCE_TAGS,
  noNativeHtml,
  SUGGESTED_COMPONENTS,
  suggestComponent,
} from "./rules/react/no-native-html";
export { noReactNamespace } from "./rules/react/no-react-namespace";
export { noRenderHelperFunctionsInComponents } from "./rules/react/no-render-helper-functions-in-components";
export { noDynamicRouterTo } from "./rules/tanstack-router/no-dynamic-router-to";
export { noImperativeLocationNavigation } from "./rules/tanstack-router/no-imperative-location-navigation";
export { noRelativeRouterToWithoutFrom } from "./rules/tanstack-router/no-relative-router-to-without-from";
export { noRouterHref } from "./rules/tanstack-router/no-router-href";
export { noRouterTypeAssertion } from "./rules/tanstack-router/no-router-type-assertion";
export { requireRouterHookFrom } from "./rules/tanstack-router/require-router-hook-from";
export { TANSTACK_ROUTER_MODULES } from "./utils/tanstack-router";
