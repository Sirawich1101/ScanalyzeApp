const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function moduleUnderTest(name, mocks, globals = {}) {
  const source = fs.readFileSync(path.join(__dirname, '../lib', name + '.ts'), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, require: name => {
    if (!(name in mocks)) throw Error('Missing test mock: ' + name);
    return mocks[name];
  }, setTimeout, clearTimeout, console: { info() {} }, URL, Date, process, ...globals });
  return exports;
}
const plain = value => JSON.parse(JSON.stringify(value));
function deferred() { let resolve; let reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; }
function storage() {
  const disk = new Map();
  return { disk, getItem: async key => disk.get(key) ?? null, setItem: async (key, value) => { disk.set(key, value); },
    removeItem: async key => { disk.delete(key); }, getAllKeys: async () => [...disk.keys()], multiRemove: async keys => keys.forEach(key => disk.delete(key)) };
}
function cacheFixture() {
  const store = storage();
  let account = { id: 'A', email: 'a@example.test' };
  let now = Date.parse('2026-10-05T10:00:00Z');
  const listeners = new Set();
  class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } }
  const local = { getLocalAccount: () => account, subscribeLocalAccount: fn => { listeners.add(fn); return () => listeners.delete(fn); }, useLocalAccount: () => account };
  const cache = moduleUnderTest('readCache', { '@react-native-async-storage/async-storage': store, './localAccount': local }, { Date: Clock });
  return { cache, store, local, advance: ms => { now += ms; }, switchTo: id => { account = id ? { id, email: `${id}@example.test` } : null; listeners.forEach(fn => fn()); }, now: () => now };
}

test('local session uses the existing Supabase key, including expired session UI hints', async () => {
  const store = storage();
  const local = moduleUnderTest('localAccount', { '@react-native-async-storage/async-storage': store, react: {} },
    { process: { env: { EXPO_PUBLIC_SUPABASE_URL: 'https://project.supabase.co' } } });
  assert.equal(local.sessionStorageKey, 'sb-project-auth-token');
  await store.setItem(local.sessionStorageKey, JSON.stringify({ refresh_token: 'local-only', expires_at: 1, user: { id: 'A', email: 'a@example.test' } }));
  assert.deepEqual(plain(await local.readLocalAccount()), { id: 'A', email: 'a@example.test' });
  await local.sessionStorage.removeItem(local.sessionStorageKey);
  assert.equal(local.getLocalAccount(), null);
});
test('a logout wins over a delayed initial session read', async () => {
  const store = storage();
  const delayed = deferred();
  store.getItem = () => delayed.promise;
  const local = moduleUnderTest('localAccount', { '@react-native-async-storage/async-storage': store, react: {} });
  const reading = local.readLocalAccount();
  await local.sessionStorage.removeItem(local.sessionStorageKey);
  delayed.resolve(JSON.stringify({ refresh_token: 'old', user: { id: 'A' } }));
  assert.equal(await reading, null);
});
test('corrupt local session falls back safely', async () => {
  const store = storage();
  const local = moduleUnderTest('localAccount', { '@react-native-async-storage/async-storage': store, react: {} });
  await store.setItem(local.sessionStorageKey, '{bad');
  assert.equal(await local.readLocalAccount(), null);
});
test('three concurrent profile consumers share one request', async () => {
  const { cache } = cacheFixture(); const pending = deferred(); let count = 0;
  const load = () => { count++; return pending.promise; };
  const reads = [cache.fetchCachedRead('profile', load), cache.fetchCachedRead('profile', load), cache.fetchCachedRead('profile', load)];
  assert.equal(count, 1); pending.resolve({ displayName: 'A' });
  await Promise.all(reads);
  assert.equal(cache.peekCachedRead('profile').value.displayName, 'A');
});
test('brief focus changes reuse a fresh response; stale responses revalidate', async () => {
  const { cache, advance } = cacheFixture(); let count = 0;
  const load = async () => ++count;
  await cache.fetchCachedRead('profile', load);
  await cache.fetchCachedRead('profile', load);
  assert.equal(count, 1);
  advance(30_001); await cache.fetchCachedRead('profile', load); assert.equal(count, 2);
});
test('offline reads retain saved display data without turning null nutrients into zero', async () => {
  const { cache, advance } = cacheFixture();
  const resource = cache.mealLogResource();
  await cache.fetchCachedRead(resource, async () => ({ summary: { cal: null, protein: null } }));
  advance(31_000);
  await assert.rejects(cache.fetchCachedRead(resource, async () => { throw Error('offline'); }));
  assert.equal((await cache.readCachedRead(resource)).value.summary.cal, null);
});
test('logout/account switch hides data and purges previous account disk cache', async () => {
  const { cache, switchTo, store } = cacheFixture();
  await cache.fetchCachedRead('profile', async () => ({ displayName: 'Alice' }));
  switchTo('B'); assert.equal(cache.peekCachedRead('profile'), null);
  assert.equal(await cache.readCachedRead('profile'), null);
  await cache.fetchCachedRead('profile', async () => ({ displayName: 'Bob' }));
  assert.equal(cache.peekCachedRead('profile').value.displayName, 'Bob');
  assert.ok([...store.disk.keys()].every(key => !key.includes('.A.')));
});
test('old in-flight account data cannot populate a new account cache', async () => {
  const { cache, switchTo } = cacheFixture(); const pending = deferred();
  const read = cache.fetchCachedRead('profile', () => pending.promise);
  switchTo('B'); pending.resolve({ displayName: 'Alice' }); await read;
  assert.equal(cache.peekCachedRead('profile'), null);
});
test('successful mutations invalidate pending reads as well as disk snapshots', async () => {
  const { cache } = cacheFixture(); const pending = deferred();
  const read = cache.fetchCachedRead('scan-history', () => pending.promise);
  await cache.invalidateReadCache('scan-history'); pending.resolve({ scans: ['old'] }); await read;
  assert.equal(await cache.readCachedRead('scan-history'), null);
});
test('meal cache uses Bangkok dates and never shows yesterday as today', async () => {
  const { cache, advance } = cacheFixture();
  const today = cache.mealLogResource();
  await cache.fetchCachedRead(today, async () => ({ summary: { cal: 500 } }));
  advance(24 * 60 * 60 * 1000);
  assert.notEqual(cache.mealLogResource(), today);
  assert.equal(await cache.readCachedRead(cache.mealLogResource()), null);
  assert.equal(cache.mealLogResource('2026-10-01'), 'meal-log.2026-10-01');
});
test('damaged, expired, future-dated and wrong-owner disk entries are ignored', async () => {
  for (const raw of ['{bad', JSON.stringify({ ownerId: 'B', savedAt: Date.now(), value: {} }),
    JSON.stringify({ ownerId: 'A', savedAt: 1, value: {} }), JSON.stringify({ ownerId: 'A', savedAt: 9999999999999, value: {} })]) {
    const { cache, store } = cacheFixture(); store.disk.set('scanalyze.read-cache.v1.A.profile', raw);
    assert.equal(await cache.readCachedRead('profile'), null);
  }
});
test('anonymous reads are not persisted as personal caches', async () => {
  const { cache, switchTo, store } = cacheFixture(); switchTo(null);
  await cache.fetchCachedRead('profile', async () => null);
  assert.equal(store.disk.size, 0);
});

function launchFixture({ account = { id: 'A' }, cachedProfile = null, readAccount, preview = false } = {}) {
  let profileReads = 0;
  const startup = moduleUnderTest('startup', {
    './authDeepLink': { isAuthCallbackUrl: url => url.includes('reset-password') || url.includes('confirm-email'), authCallbackPathname: url => url.includes('reset-password') ? '/reset-password' : '/confirm-email' },
    './localAccount': { readLocalAccount: readAccount ?? (async () => account) },
    './readCache': { readCachedRead: async () => { profileReads++; return cachedProfile; } },
    './profile': { resolveOnboardingDestination: value => value?.allergensConfirmedAt ? '/home' : '/health-goal' },
    './startupMetrics': { markStartup() {} },
  }, { process: { env: { EXPO_PUBLIC_PRODUCT_GUIDANCE_ENABLED: 'true', EXPO_PUBLIC_GUIDANCE_DEMO_ENABLED: preview ? 'true' : undefined } } });
  return { startup, profileReads: () => profileReads };
}
test('public guidance demo deep link is preserved only when explicitly enabled', async () => {
  const url = 'http://localhost:8082/guidance-preview';
  assert.equal((await launchFixture({ account: null, preview: true }).startup.resolveLocalLaunch(async () => url)).pathname, '/guidance-preview');
  assert.equal((await launchFixture({ account: null }).startup.resolveLocalLaunch(async () => url)).pathname, '/');
  assert.equal((await launchFixture({ account: null, preview: true }).startup.resolveLocalLaunch(async () => 'scanalyze://guidance-preview')).pathname, '/guidance-preview');
});
test('cold launch works without any backend/session refresh', async () => {
  const { startup } = launchFixture(); const started = Date.now();
  assert.equal((await startup.resolveLocalLaunch(async () => null)).pathname, '/home');
  assert.ok(Date.now() - started < 100);
});
test('confirmation/recovery URL takes priority over an existing login', async () => {
  const { startup, profileReads } = launchFixture();
  const url = 'scanalyze://reset-password?code=test-only';
  assert.deepEqual(plain(await startup.resolveLocalLaunch(async () => url)), { pathname: '/reset-password', params: { url } });
  assert.equal(profileReads(), 0);
});
test('signed-out launch goes to Welcome without reading personal caches', async () => {
  const { startup, profileReads } = launchFixture({ account: null });
  assert.equal((await startup.resolveLocalLaunch(async () => null)).pathname, '/'); assert.equal(profileReads(), 0);
});
test('known incomplete onboarding resumes from its local server snapshot', async () => {
  const { startup } = launchFixture({ cachedProfile: { value: null } });
  assert.equal((await startup.resolveLocalLaunch(async () => null)).pathname, '/health-goal');
});
test('a stalled disk read has a bounded launch fallback', async () => {
  const { startup } = launchFixture({ readAccount: () => new Promise(() => {}) });
  const started = Date.now();
  assert.equal((await startup.resolveLocalLaunch(async () => null)).pathname, '/');
  assert.ok(Date.now() - started < 2200);
});
test('root does not wait for backend/auth and fonts have a fail-safe deadline', () => {
  const root = fs.readFileSync(path.join(__dirname, '../app/_layout.tsx'), 'utf8');
  assert.ok(!root.includes('getSession(')); assert.ok(!root.includes('resolveCurrentDestination'));
  assert.match(root, /setFontDeadlineReached\(true\), 2500/);
  assert.match(root, /<Stack /);
});

function hookFixture(fixture, loader) {
  const slots = []; let cursor = 0; let focus;
  const react = {
    useState: initial => {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], next => { slots[index] = typeof next === 'function' ? next(slots[index]) : next; }];
    },
    useRef: initial => { const index = cursor++; if (!(index in slots)) slots[index] = { current: initial }; return slots[index]; },
    useCallback: callback => callback,
  };
  const hook = moduleUnderTest('useCachedResource', {
    react, 'expo-router': { useFocusEffect: callback => { focus = callback; } },
    'react-native': { AppState: { addEventListener: () => ({ remove() {} }) } },
    './localAccount': fixture.local, './readCache': fixture.cache,
  });
  return { render: () => { cursor = 0; return hook.useCachedResource('profile', loader); }, focus: () => focus() };
}
const flush = () => new Promise(resolve => setImmediate(resolve));
test('Home can render saved data while a sleeping backend is still pending', async () => {
  const fixture = cacheFixture(); await fixture.cache.fetchCachedRead('profile', async () => ({ displayName: 'Alice' }));
  const pending = deferred(); const hook = hookFixture(fixture, () => pending.promise);
  hook.render(); const blur = hook.focus(); await flush();
  const view = hook.render();
  assert.equal(view.status, 'ready'); assert.equal(view.refreshing, true); assert.equal(view.data.displayName, 'Alice'); assert.ok(view.savedAt);
  blur(); pending.resolve({ displayName: 'Should not update after blur' }); await flush();
  assert.equal(hook.render().data.displayName, 'Alice');
});
test('offline error preserves labeled saved data and offers Retry', async () => {
  const fixture = cacheFixture(); await fixture.cache.fetchCachedRead('profile', async () => ({ displayName: 'Alice' }));
  const hook = hookFixture(fixture, async () => { throw Object.assign(Error('offline'), { code: 'network_error' }); });
  hook.render(); hook.focus(); await flush(); const view = hook.render();
  assert.equal(view.status, 'ready'); assert.equal(view.data.displayName, 'Alice');
  assert.equal(view.refreshing, false); assert.equal(view.errorInfo.code, 'network_error'); assert.equal(typeof view.reload, 'function');
});
test('confirmed 401 does not fall back to personal cached data', async () => {
  const fixture = cacheFixture(); await fixture.cache.fetchCachedRead('profile', async () => ({ displayName: 'Alice' }));
  const hook = hookFixture(fixture, async () => { throw Object.assign(Error('expired'), { code: 'unauthorized' }); });
  hook.render(); hook.focus(); await flush(); const view = hook.render();
  assert.equal(view.status, 'error'); assert.equal(view.data, undefined); assert.equal(view.errorInfo.code, 'unauthorized');
  assert.equal(fixture.cache.peekCachedRead('profile'), null);
});
test('changing account hides the previous hook data before focus effects execute', async () => {
  const fixture = cacheFixture(); await fixture.cache.fetchCachedRead('profile', async () => ({ displayName: 'Alice' }));
  const hook = hookFixture(fixture, async () => ({ displayName: 'Bob' }));
  assert.equal(hook.render().data.displayName, 'Alice'); fixture.switchTo('B');
  assert.equal(hook.render().data, undefined); assert.equal(hook.render().status, 'loading');
});
