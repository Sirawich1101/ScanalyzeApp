const { test } = require('node:test');
const assert = require('node:assert/strict');
const { checkService } = require('./service-health.cjs');
const service = { name: 'test', origin: 'https://example.test' };
const options = { servingQuantity: 55, unit: 'g', version: 'reviewed-version',
  nutrients: { proteins_100g: 14, fat_100g: 0, fiber_100g: null },
  per100Nutrients: { proteins_100g: 25.45, fat_100g: 0, fiber_100g: null } };
const json = body => Response.json(body);
test('checks a real database-backed read, not just a successful health ping', async () => {
  const calls = [];
  const result = await checkService(service, { fetcher: async (url, init) => {
    calls.push(url); assert.ok(init.signal); assert.equal(init.headers.Authorization, undefined);
    return json(url.endsWith('/health') ? { ok: true } : options);
  } });
  assert.equal(result.ok, true); assert.equal(calls.length, 2);
  assert.ok(calls[1].includes('/api/meal-log/serving-options/'));
});
test('healthy process plus paused database fails and bounded retry does not hide it', async () => {
  let calls = 0, waits = 0;
  const result = await checkService(service, { fetcher: async url => {
    calls++; return url.endsWith('/health') ? json({ ok: true }) : json({ error: 'serving_unavailable' });
  }, wait: async () => { waits++; } });
  assert.equal(result.ok, false); assert.equal(result.stage, 'catalog');
  assert.equal(calls, 2); assert.equal(waits, 0); // a malformed 200 is not a transient success
  const unavailable = await checkService(service, { fetcher: async url => url.endsWith('/health')
    ? json({ ok: true }) : new Response('unavailable', { status: 503 }), wait: async () => { waits++; } });
  assert.equal(unavailable.ok, false); assert.equal(unavailable.status, 503); assert.equal(waits, 1);
});
test('a transient cold-start/network failure can recover on a second attempt', async () => {
  let calls = 0;
  const result = await checkService(service, { fetcher: async url => {
    if (++calls === 1) throw Error('DNS error containing information not safe to log');
    return json(url.endsWith('/health') ? { ok: true } : options);
  }, wait: async () => {} });
  assert.equal(result.ok, true); assert.equal(result.attempt, 2); assert.equal(calls, 3);
});
test('a timeout aborts a stalled read and cannot hang monitoring indefinitely', async () => {
  const start = Date.now();
  const result = await checkService(service, { attempts: 1, timeoutMs: 20,
    fetcher: (_url, init) => new Promise((_resolve, reject) => {
      // A real fetch also owns a socket; the timer keeps this fake request alive.
      const hold = setTimeout(() => reject(Error('test request exceeded bound')), 1000);
      init.signal.addEventListener('abort', () => { clearTimeout(hold); reject(Error('aborted')); }, { once: true });
    }) });
  assert.equal(result.ok, false); assert.ok(Date.now() - start < 900);
});
test('rejects HTML success pages, empty responses and invalid nutrient values', async () => {
  for (const body of [null, {}, { ...options, version: null }, { ...options, nutrients: {} },
    { ...options, per100Nutrients: { proteins_100g: 'unknown' } },
    { ...options, per100Nutrients: { proteins_100g: -1 } }]) {
    const result = await checkService(service, { fetcher: async url => json(url.endsWith('/health') ? { ok: true } : body) });
    assert.equal(result.ok, false);
  }
  const html = await checkService(service, { fetcher: async () => new Response('<html>Unavailable</html>') });
  assert.equal(html.ok, false);
});
test('does not retry credentials/permission errors or disclose response content', async () => {
  let calls = 0;
  const result = await checkService(service, { fetcher: async () => {
    calls++; return new Response('private credential information', { status: 401 });
  } });
  assert.equal(result.ok, false); assert.equal(calls, 1); assert.equal(result.status, 401);
  assert.ok(!JSON.stringify(result).includes('credential information'));
});
