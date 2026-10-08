/** Abort the actual request rather than leaving a timed-out login running. */
export async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const startedAt = Date.now();
  const controller = new AbortController();
  const upstream = init?.signal;
  const abort = () => controller.abort();
  if (upstream?.aborted) abort();
  else upstream?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, 20000);
  try {
    const response = await fetch(input, { ...init, signal: controller.signal });
    console.info(`[Scanalyze auth] HTTP ${response.status}, ${Date.now() - startedAt}ms`);
    return response;
  } finally {
    clearTimeout(timer);
    upstream?.removeEventListener("abort", abort);
  }
}
