// Functional monitoring, not just a process-alive ping. No keys or user data.
const SERVICES = [
  { name: 'mobile', origin: 'https://scanalyze-staging-api.onrender.com' },
  { name: 'web', origin: 'https://scanalyzewebapp.canalyze-pp.workers.dev' },
];
const BARCODE = '8859015707532';
class ProbeFailure extends Error {
  constructor(stage, status, message, retryable = true) {
    super(message); this.stage = stage; this.status = status; this.retryable = retryable;
  }
}
async function requestJson(url, stage, fetcher, timeoutMs) {
  let response;
  try {
    response = await fetcher(url, { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: 'application/json' } });
  } catch { throw new ProbeFailure(stage, null, 'Network or timeout failure'); }
  if (!response.ok) throw new ProbeFailure(stage, response.status, 'Service returned an unsuccessful HTTP status', response.status >= 500 || response.status === 429);
  try { return await response.json(); }
  catch { throw new ProbeFailure(stage, response.status, 'Service did not return valid JSON', false); }
}
function isNutrients(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length > 0 &&
    Object.values(value).every(n => n === null || (typeof n === 'number' && Number.isFinite(n) && n >= 0));
}
async function checkService(service, { fetcher = fetch, timeoutMs = 65000, attempts = 2,
  wait = ms => new Promise(resolve => setTimeout(resolve, ms)), now = () => Date.now() } = {}) {
  const started = now();
  let last;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const alive = await requestJson(`${service.origin}/health`, 'liveness', fetcher, timeoutMs);
      if (alive?.ok !== true) throw new ProbeFailure('liveness', 200, 'Process health response is not healthy', false);
      // This route reads products from the DB before resolving/caching OFF serving data.
      // It caught the 2026-11-16 outage while /health still returned {ok:true}.
      const food = await requestJson(`${service.origin}/api/meal-log/serving-options/${BARCODE}`, 'catalog', fetcher, timeoutMs);
      if (!food || typeof food.version !== 'string' || !food.version || !isNutrients(food.nutrients) || !isNutrients(food.per100Nutrients)) {
        throw new ProbeFailure('catalog', 200, 'Serving response is missing its reviewed nutrition contract', false);
      }
      return { service: service.name, ok: true, attempt, durationMs: now() - started, checks: { process: 'up', catalog: 'up' } };
    } catch (error) {
      last = error instanceof ProbeFailure ? error : new ProbeFailure('monitor', null, 'Monitor failed', false);
      if (!last.retryable || attempt === attempts) break;
      await wait(1500);
    }
  }
  return { service: service.name, ok: false, stage: last?.stage, status: last?.status,
    error: last?.message, durationMs: now() - started };
}
async function main() {
  const results = await Promise.all(SERVICES.map(service => checkService(service)));
  console.log(JSON.stringify({ checkedAt: new Date().toISOString(), results }, null, 2));
  if (results.some(result => !result.ok)) process.exitCode = 1;
}
module.exports = { SERVICES, checkService };
if (require.main === module) void main();
