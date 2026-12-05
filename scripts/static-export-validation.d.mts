export interface RouteScriptReferences {
  initial: string[];
  nomodule: string[];
}

export interface RouteMeasurement {
  file: string;
  rawBytes: number;
  gzipBytes: number;
  brotliBytes: number;
  initialScriptCount: number;
  nomoduleScriptCount: number;
}

export interface ResourceMeasurement {
  file: string;
  rawBytes: number;
  gzipBytes: number;
  brotliBytes: number;
  routes: string[];
  nomoduleRoutes: string[];
}

export interface ValidationResult {
  failures: string[];
  performanceViolations: RouteMeasurement[];
  releaseBudgetViolations: RouteMeasurement[];
  htmlFiles: string[];
  checkedReferences: number;
  maximumHtml: { bytes: number; file: string };
  maximumJavaScript: {
    rawBytes: number;
    gzipBytes: number;
    brotliBytes: number;
    file: string;
  };
  routes: RouteMeasurement[];
  resources: ResourceMeasurement[];
  redirectCount: number;
}

export const HTML_BUDGET_BYTES: number;
export const ROUTE_JAVASCRIPT_BUDGET_BYTES: number;
export const APPROVED_RELEASE_GZIP_BUDGET_BYTES: number;
export const APPROVED_RELEASE_BROTLI_BUDGET_BYTES: number;
export const REQUIRED_EXPORT_FILES: string[];

export function walkFiles(directory: string): string[];
export function localTarget(
  outDirectory: string,
  pagePath: string,
  reference: string,
): string | undefined;
export function collectRouteScripts(source: string): RouteScriptReferences;
export function measureRouteScripts(
  outDirectory: string,
  routeSources: Array<{ file: string; path: string; source: string }>,
): {
  routes: RouteMeasurement[];
  resources: ResourceMeasurement[];
  failures: string[];
};
export function routeJavaScriptViolatesBudget(
  measurement: Pick<RouteMeasurement, "gzipBytes" | "brotliBytes">,
  budget?: number,
): boolean;
export function routeJavaScriptViolatesReleaseCeiling(
  measurement: Pick<RouteMeasurement, "gzipBytes" | "brotliBytes">,
  budgets?: { gzipBudgetBytes?: number; brotliBudgetBytes?: number },
): boolean;
export function validateStaticExport(options: {
  outDirectory: string;
  requiredFiles?: string[];
  htmlBudgetBytes?: number;
  routeJavaScriptBudgetBytes?: number;
  releaseGzipBudgetBytes?: number;
  releaseBrotliBudgetBytes?: number;
}): ValidationResult;
