const jsStartedAt = Date.now();
const stages = new Map<string, number>();

/** Timings only: never record tokens, email, request bodies, or full URLs. */
export function markStartup(stage: "local-account" | "local-route" | "fonts" | "ui-visible") {
  if (stages.has(stage)) return;
  const elapsedMs = Date.now() - jsStartedAt;
  stages.set(stage, elapsedMs);
  console.info(`[Scanalyze startup] ${stage}: ${elapsedMs}ms since JS start`);
}

export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const startedAt = Date.now();
  // Fixed categories only; omit query parameters and product/account identifiers.
  const path = new URL(input).pathname;
  const category = path.startsWith("/api/meal-log") ? "meal-log"
    : path.startsWith("/api/scan-history") ? "scan-history"
    : path.startsWith("/api/me") ? "profile"
    : path.startsWith("/api/analyze-label") ? "label" : "product";
  try {
    const response = await fetch(input, init);
    console.info(`[Scanalyze API] ${category}: HTTP ${response.status}, ${Date.now() - startedAt}ms`);
    return response;
  } catch (error) {
    console.info(`[Scanalyze API] ${category}: failed, ${Date.now() - startedAt}ms`);
    throw error;
  }
}
