const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const path = require('node:path');
function load(name, mocks) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../lib', name + '.ts'), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(code, { exports, console: { warn() {} }, require: name => {
    if (!(name in mocks)) throw Error('Unexpected dependency: ' + name);
    return mocks[name];
  } });
  return exports;
}
test('portion preferences are local, account-scoped and never trigger token refresh', async () => {
  let owner = 'A'; const disk = new Map();
  const api = load('portionPreference', { './localAccount': { getLocalAccount: () => ({ id: owner }) },
    '@react-native-async-storage/async-storage': { getItem: async k => disk.get(k), setItem: async (k, v) => { disk.set(k, v); } } });
  await api.savePortionPreference('serving'); assert.equal(await api.readPortionPreference(), 'serving');
  owner = 'B'; assert.equal(await api.readPortionPreference(), 'package');
});
for (const failure of ['none', 'returned', 'thrown']) {
  test(`logout clears persisted session even with ${failure} remote failure`, async () => {
    const removed = [];
    const api = load('signOutDevice', { './supabase': { getSupabase: () => ({ auth: { signOut: async ({ scope }) => {
      assert.equal(scope, 'local');
      if (failure === 'thrown') throw Error('offline');
      return { error: failure === 'returned' ? Error('offline') : null };
    } } }) }, './localAccount': { sessionStorageKey: 'session', sessionStorage: { removeItem: async k => { removed.push(k); } } } });
    await api.signOutDevice(); assert.deepEqual(removed, ['session', 'session-code-verifier']);
  });
}
test('logout does not claim success if disk cannot remove the token', async () => {
  const api = load('signOutDevice', { './supabase': { getSupabase: () => ({ auth: { signOut: async () => ({ error: null }) } }) },
    './localAccount': { sessionStorageKey: 'session', sessionStorage: { removeItem: async () => { throw Error('disk unavailable'); } } } });
  await assert.rejects(api.signOutDevice(), /disk unavailable/);
});
